// Memoria di ogni esercizio: ripetizione spaziata con intervalli dinamici (modello di stabilità e recuperabilità,
// ispirato a FSRS / Wozniak). Ogni esercizio ha la sua cronologia; l'intervallo dipende da com'è andata davvero
// (giusto/sbagliato, tentativi, aiuti, sicurezza dichiarata, tempo) e da quanto tempo era passato dall'ultima volta.
//
// Concetti:
// - S (stabilità, giorni): dopo S giorni la probabilità di ricordare scende al 90%. L'intervallo di ripasso è circa S.
// - R (recuperabilità): probabilità stimata di risolverlo adesso, R = (1 + t / (9·S))^-1.
// - D (difficoltà personale 1–10): sale quando lo sbagli o lo risolvi a fatica, scende quando è facile.
// - Voto: 1 = sbagliato o risolto con aiuti, 2 = a fatica, 3 = bene, 4 = facile.
// La velocità da sola non rende "facile" una risposta: serve anche la sicurezza dichiarata (vedi gradeAttempt).

export const DAY = 864e5;
const MIN = 6e4;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));

/** Tempo atteso per risolvere: 20 s di base, +15 s per ogni mossa in più del risolutore, +10 s se la prima mossa è tranquilla. */
export function expectedMs({ solverMoves = 1, quiet = false } = {}) {
  return 20000 + 15000 * Math.max(0, solverMoves - 1) + (quiet ? 10000 : 0);
}

/**
 * Voto di un tentativo.
 * @param {{ok:boolean, ms?:number, attempts?:number, hint?:boolean, conf?:'sure'|'unsure'|'guess'|null, expected?:number}} a
 * @returns {1|2|3|4}
 */
export function gradeAttempt(a) {
  if (!a.ok || a.hint) return 1;                         // sbagliato o soluzione/suggerimento usati
  if ((a.attempts || 1) > 1) return 2;                   // giusto solo al secondo tentativo
  if (a.conf === 'guess' || a.conf === 'unsure') return 2;   // giusto ma senza saperlo davvero: si ripassa presto
  const exp = a.expected || 20000, ms = a.ms ?? exp;
  if (ms > exp * 2.5) return 2;                          // molto lento: c'è arrivato, ma non è automatico
  if (ms < exp * 0.5 && a.conf === 'sure') return 4;     // veloce E sicuro: facile
  return 3;
}

/** Nuova scheda di memoria. meta: tema, competenze, posizione (per gli esercizi generati) ecc. */
export function newCard(id, meta = {}) {
  return { id, ...meta, S: 0, D: 5, reps: 0, lapses: 0, due: 0, last: 0, h: [] };
}

/** Probabilità stimata di ricordare la scheda adesso. */
export function retrievability(c, now) {
  if (!c.last || !c.S) return 0;
  const t = Math.max(0, (now - c.last) / DAY);
  return Math.pow(1 + t / (9 * c.S), -1);
}

const INIT_S = [0, 0.02, 1.5, 4, 8];          // stabilità dopo il primo incontro (giorni); 0.02 g ≈ mezz'ora
const GROW = [0, 0, 0.45, 1.4, 2.4];          // quanto cresce la stabilità per voto

/** Piccola variazione deterministica (±6%) per non far scadere tutti i ripassi lo stesso giorno. */
function fuzz(id) { let h = 0; for (const ch of String(id)) h = (h * 31 + ch.charCodeAt(0)) | 0; return 1 + ((Math.abs(h) % 1000) / 1000 - 0.5) * 0.12; }

/**
 * Registra un tentativo e calcola la prossima scadenza.
 * @param {object} c scheda attuale
 * @param {1|2|3|4} g voto
 * @param {number} now
 * @param {object} [rec] dettagli da salvare nella cronologia: ms, attempts, hint, conf
 * @returns {object} nuova scheda
 */
export function review(c, g, now, rec = {}) {
  const n = { ...c, h: [...(c.h || []), { t: now, g, ...rec }].slice(-12) };
  if (!c.reps) {
    n.S = INIT_S[g];
    n.D = clamp(5 + (3 - g) * 1.2, 1, 10);
    if (g === 1) n.lapses = 1;
  } else if (g === 1) {
    n.lapses = (c.lapses || 0) + 1;
    n.S = Math.max(0.02, c.S * 0.25);                                   // dimenticato: la stabilità crolla, non si azzera
    n.D = clamp(c.D + 1.2, 1, 10);
  } else {
    const R = retrievability(c, now);
    // effetto spaziatura: più il ricordo era sbiadito (R basso) e ce l'hai fatta, più cresce la stabilità
    const gain = GROW[g] * ((11 - c.D) / 9) * (1.3 - R) * 2 * Math.pow(Math.max(c.S, 0.1), -0.08);
    n.S = Math.max(c.S * (g === 2 ? 1.15 : 1.4), c.S * (1 + gain), INIT_S[g] * (g === 2 ? 0.7 : 1));
    n.D = clamp(c.D + (3 - g) * 0.5, 1, 10);
  }
  n.reps = (c.reps || 0) + 1;
  n.last = now;
  const days = g === 1 ? 0 : clamp(n.S * fuzz(c.id), 0.02, 365);
  n.due = g === 1 ? now + 10 * MIN : now + days * DAY;                 // sbagliato: si riprova fra 10 minuti nella stessa sessione
  n.prep = needsPrep(n);
  return n;
}

/** Sbagliato due volte di fila (o tre volte in tutto con stabilità bassa): prima servono esercizi preparatori. */
export function needsPrep(c) {
  const h = c.h || [];
  const lastTwo = h.slice(-2);
  return (lastTwo.length === 2 && lastTwo.every(x => x.g === 1)) || ((c.lapses || 0) >= 3 && c.S < 1);
}

/** Schede da ripassare adesso: prima quelle che stai dimenticando di più. */
export function dueCards(cards, now) {
  return Object.values(cards || {}).filter(c => c.due && c.due <= now).sort((a, b) => retrievability(a, now) - retrievability(b, now) || a.due - b.due);
}

/** Stato leggibile di una scheda. */
export function cardStatus(c) {
  if (!c.reps) return 'nuova';
  if (c.S >= 21) return 'consolidata';
  if (c.S >= 4) return 'in consolidamento';
  return 'in apprendimento';
}

/** Ritenzione misurata: quante volte un esercizio rivisto dopo almeno `minDays` giorni è stato risolto al primo colpo. */
export function measuredRetention(cards, minDays = 2, since = 0) {
  let k = 0, n = 0;
  for (const c of Object.values(cards || {})) {
    const h = c.h || [];
    for (let i = 1; i < h.length; i++) {
      if (h[i].t < since || (h[i].t - h[i - 1].t) / DAY < minDays) continue;
      n++; if (h[i].g >= 3) k++;
    }
  }
  return { k, n, rate: n ? k / n : null };
}

/** Migrazione dal vecchio ripasso a scatole (1, 3, 7, 21, 60 giorni): conserva scadenze e posizioni. */
const OLD = [1, 3, 7, 21, 60];
export function migrateOldSrs(srs) {
  const out = {};
  for (const [id, e] of Object.entries(srs || {})) {
    if (!e || e.S !== undefined) { if (e) out[id] = e; continue; }
    const S = OLD[Math.max(0, Math.min(OLD.length - 1, e.box || 0))];
    out[id] = { ...newCard(id, e.p ? { p: e.p } : {}), S, D: 6, reps: (e.box || 0) + 1, lapses: 1, due: e.due, last: e.due - S * DAY };
  }
  return out;
}
