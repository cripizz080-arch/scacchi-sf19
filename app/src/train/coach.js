// "Allenati ora": sceglie ogni volta l'esercizio più utile, senza un programma fisso.
// Principi (vedi lo studio): ripetizione spaziata, recupero attivo, difficoltà all'85% di riuscita,
// esercizi mescolati, lavoro sui punti deboli, visualizzazione.
import { puzzleId } from './puzzles.js';

const DAY = 864e5;
/** Intervalli di ripasso in giorni: dopo l'ultimo, lo schema è considerato imparato. */
export const INTERVALS = [1, 3, 7, 21, 60];
/** Riuscita a cui puntare (regola dell'85%). */
export const TARGET_RATE = 0.85;

/**
 * Nuova scadenza di un ripasso.
 * @param {{box:number}|undefined} entry stato attuale (assente = mai in ripasso)
 * @param {boolean} ok risolto al primo colpo, senza aiuti
 * @returns {{box:number,due:number}|null} null = imparato (esce dal ripasso) o non serve ripassarlo
 */
export function schedule(entry, ok, now) {
  if (ok && !entry) return null;                       // puzzle nuovo risolto: niente ripasso
  const box = ok ? entry.box + 1 : 0;                  // sbagliato: si riparte da capo
  if (box >= INTERVALS.length) return null;            // superato anche l'ultimo intervallo
  return { box, due: now + INTERVALS[box] * DAY };
}

/** Riuscita delle ultime prove (null se troppo poche). */
export function successRate(recent, n = 20) {
  const r = recent.slice(-n);
  return r.length >= 5 ? r.reduce((a, b) => a + b, 0) / r.length : null;
}

/**
 * Difficoltà a cui puntare. Con punteggio = forza stimata, un puzzle 260 punti sotto si risolve circa l'82% delle volte;
 * poi si corregge con la riuscita reale delle ultime prove.
 */
export function targetRating(rating, recent) {
  let t = rating - 260;
  const r = successRate(recent);
  if (r != null) {
    if (r > 0.93) t += 140; else if (r > 0.88) t += 60;
    else if (r < 0.7) t -= 160; else if (r < 0.8) t -= 70;
  }
  return t;
}

/** Peso di un tema: più sbagli, più compare (mai zero, per mescolare). */
export function themeWeight(stat) {
  const ok = stat?.ok ?? 0, n = stat?.n ?? 0;
  const fail = 1 - (ok + 1) / (n + 2);                 // stima con correzione di Laplace
  return 1 + 3 * fail;
}

const mainTheme = p => (p.themes || []).find(t => !/^mateIn/.test(t)) || 'altro';

/** I temi più deboli, almeno 3 prove ciascuno. */
export function weakThemes(th, k = 2) {
  return Object.entries(th || {}).filter(([t, s]) => s.n >= 3 && t !== 'altro')
    .map(([t, s]) => [t, s.ok / s.n]).sort((a, b) => a[1] - b[1]).slice(0, k).filter(([, r]) => r < 0.85).map(([t]) => t);
}

/**
 * Sceglie il prossimo esercizio.
 * @param {object} c
 * @param {number} c.now
 * @param {Record<string,{box:number,due:number,p?:object}>} c.srs ripassi
 * @param {object[]} c.puzzles puzzle della raccolta
 * @param {object[]} c.mistakes errori dalle partite analizzate
 * @param {Set<string>} c.seen puzzle già visti
 * @param {number} c.rating @param {number[]} c.recent @param {object} c.th statistiche per tema
 * @param {string|null} c.lastTheme @param {number} c.count esercizi fatti in questa sessione
 * @param {object[]} [c.drills] fondamentali (matto in 1, cattura gratis, salva il pezzo)
 * @param {object[]} [c.focus] esercizi dei temi della cintura attuale (due su tre vengono da qui)
 * @returns {{kind:'review'|'mistake'|'blind'|'drill'|'new', puzzle:object}|null}
 */
export function nextTask(c) {
  const rng = c.rng || Math.random;
  const byId = new Map(c.puzzles.map(p => [puzzleId(p), p]));
  // 1) ripassi in scadenza, il più vecchio per primo
  const due = Object.entries(c.srs || {}).filter(([, e]) => e.due <= c.now).sort((a, b) => a[1].due - b[1].due);
  for (const [id, e] of due) { const p = e.p || byId.get(id); if (p) return { kind: 'review', puzzle: p }; }
  // 2) un errore delle tue partite non ancora corretto
  const m = (c.mistakes || []).find(x => !c.seen.has(puzzleId(x)) && !(c.srs || {})[puzzleId(x)]);
  if (m) return { kind: 'mistake', puzzle: m };
  // 3) temi della cintura: due esercizi su tre, a rotazione fra i temi
  if (c.focus?.length && c.count % 3 !== 0) {
    // ruota sul numero di cicli (gli esercizi della cintura cadono sempre nella stessa posizione del ciclo di tre)
    const kinds = [...new Set(c.focus.map(d => d.kind))], want = kinds[(Math.floor(c.count / 3) + (c.count % 3)) % kinds.length];
    const unseen = c.focus.filter(d => !c.seen.has(puzzleId(d)));
    const pool = unseen.filter(d => d.kind === want);
    const from = pool.length ? pool : unseen.length ? unseen : c.focus.filter(d => d.kind === want);
    return { kind: 'focus', puzzle: from[Math.floor(rng() * from.length)] };
  }
  // 4) fondamentali: più spazio quanto più il punteggio è basso (sotto 1100, uno su due)
  const every = drillEvery(c.rating);
  if (!c.focus?.length && c.drills?.length && c.count % every === 1) {
    const kinds = ['mate1', 'free', 'save'], want = kinds[Math.floor(c.count / every) % 3];
    const unseen = c.drills.filter(d => !c.seen.has(puzzleId(d)));
    const pool = unseen.filter(d => d.kind === want);
    const from = pool.length ? pool : unseen.length ? unseen : c.drills;
    return { kind: 'drill', puzzle: from[Math.floor(rng() * from.length)] };
  }
  if (!c.puzzles.length) return null;
  const fresh = c.puzzles.filter(p => !c.seen.has(puzzleId(p)));
  const pool = fresh.length ? fresh : c.puzzles;
  // 3) visualizzazione circa una volta su cinque, un po' più facile
  const blind = c.count % 5 === 4;
  const target = targetRating(c.rating, c.recent) - (blind ? 150 : 0);
  // 4) puzzle nuovo vicino alla difficoltà giusta, pesato sui punti deboli, mai lo stesso tema due volte di fila
  for (const w of [120, 220, 380, 650, 5000]) {
    let near = pool.filter(p => Math.abs(p.rating - target) <= w);
    const varied = near.filter(p => mainTheme(p) !== c.lastTheme);
    if (varied.length) near = varied;
    if (!near.length) continue;
    const weights = near.map(p => Math.max(...(p.themes?.length ? p.themes : ['altro']).map(t => themeWeight(c.th?.[t]))));
    let x = rng() * weights.reduce((a, b) => a + b, 0);
    for (let i = 0; i < near.length; i++) { x -= weights[i]; if (x <= 0) return { kind: blind ? 'blind' : 'new', puzzle: near[i] }; }
    return { kind: blind ? 'blind' : 'new', puzzle: near[near.length - 1] };
  }
  return null;
}

/** Ogni quanti esercizi un fondamentale, in base al punteggio. */
export const drillEvery = r => r < 1100 ? 2 : r < 1400 ? 3 : 6;

/** Tempo di memorizzazione per la visualizzazione: si accorcia quando riesci, si allunga quando sbagli. */
export const nextBlindMs = (ms, ok) => Math.max(2000, Math.min(15000, ok ? ms - 1000 : ms + 2000));
export { mainTheme };
