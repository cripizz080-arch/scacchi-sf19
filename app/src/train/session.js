// Sessione giornaliera: l'allenatore decide cosa fare in base al profilo, ai ripassi in scadenza e alle partite.
// Ogni voce porta il suo "perché", così l'allenatore risponde sempre alla domanda "cosa mi serve adesso?".
// Ripartizione (si adatta: se non ci sono ripassi o errori di partita, il tempo va ai punti deboli):
//   ~30% ripassi in scadenza (recupero attivo + spaziatura), ~15% errori delle tue partite,
//   ~30% competenze più deboli o più incerte, ~10% tattica nuova, calcolo profondo e visualizzazione,
//   1 verifica a sorpresa su una competenza che sembra acquisita. Ordine mescolato (pratica intercalata).
import { SKILL_NAME, needScore, status, estimate, rdNow } from './model.js';
import { retrievability } from './srs.js';

export const LENGTHS = { breve: { min: 12, n: 'Breve' }, media: { min: 25, n: 'Media' }, lunga: { min: 45, n: 'Approfondita' } };
/** Minuti stimati per tipo di esercizio. */
export const COST = { review: 1.2, game: 2, gthreat: 2, puzzle: 1.5, motif: 1.2, drill: 0.8, line: 3, vis: 1.2, eval: 1.5, cands: 2.5, pick: 2, threat: 1.5, hawk: 1.2, exchange: 0.8, calc: 2, think: 5, recall: 1.5, convert: 7, lesson: 2, ends: 7 };
/** Esercizi che allenano ogni competenza, in ordine di preferenza. */
export const SKILL_TASKS = {
  tactics: ['motif', 'puzzle'], calculation: ['line', 'pick', 'think'], visualization: ['vis', 'calc', 'recall'], patterns: ['drill', 'motif'],
  threats: ['threat', 'hawk'], defense: ['drill:save', 'threat'], strategy: ['eval', 'cands'], evaluation: ['eval', 'pick'],
  advantage: ['convert'], endgame: ['ends', 'convert'], opening: ['guess'], prophylaxis: ['threat'], candidates: ['cands', 'think'],
};
const LONG_ONLY = new Set(['convert', 'ends', 'think', 'guess']);

/**
 * @param {object} c
 * @param {number} c.minutes tempo a disposizione
 * @param {number} c.now
 * @param {object} c.cards schede di memoria (srs.js)
 * @param {object} c.model competenze (model.js)
 * @param {object[]} c.gameItems errori delle partite non ancora trasformati in schede
 * @param {Record<string,number>} c.targets livello obiettivo per competenza (dalla cintura)
 * @param {() => number} [c.rng]
 * @returns {{type:string, skill?:string, cardId?:string, item?:object, why:string, min:number, verify?:boolean, target?:number}[]}
 */
export function planSession(c) {
  const rng = c.rng || Math.random, now = c.now, budget = c.minutes;
  const out = [];
  let used = 0;
  const push = (x) => { const m = COST[x.type.split(':')[0]] ?? 1.5; out.push({ ...x, min: m }); used += m; };

  // 1) ripassi in scadenza, prima quelli che stai dimenticando di più; prima dei ripassi bloccati, un esercizio preparatorio
  const due = Object.values(c.cards || {}).filter(k => k.due && k.due <= now).sort((a, b) => retrievability(a, now) - retrievability(b, now));
  const revBudget = budget * (c.gameItems?.length ? 0.3 : 0.38);
  for (const k of due) {
    if (used + COST.review > revBudget && out.length >= 1) break;
    if (k.prep && k.kind) push({ type: 'drill:' + k.kind, skill: 'patterns', why: `Preparazione: hai sbagliato due volte di fila un esercizio di questo tipo, prima uno più semplice` });
    const ago = k.last ? Math.max(1, Math.round((now - k.last) / 864e5)) : 0;
    push({ type: 'review', cardId: k.id, why: `Ripasso: ${k.last ? `l’hai visto ${ago === 1 ? 'ieri' : ago + ' giorni fa'}` : 'esercizio in coda'}, probabilità stimata di ricordarlo ${Math.round(retrievability(k, now) * 100)}%` });
  }
  // 2) errori delle tue partite
  for (const g of (c.gameItems || []).slice(0, Math.max(1, Math.floor(budget * 0.2 / COST.game)))) {
    push({ type: g.kind === 'gthreat' ? 'gthreat' : 'game', item: g, why: g.why || 'Dalle tue partite: la posizione in cui hai sbagliato' });
  }
  // 3) competenze: priorità = distanza dall'obiettivo + incertezza + regressione + tempo dall'ultima volta
  const ranked = Object.keys(SKILL_TASKS)
    .map(s => ({ s, p: needScore(c.model?.[s], c.targets?.[s] ?? 1000, now) + rng() * 0.15 }))
    .filter(x => budget >= 30 || SKILL_TASKS[x.s].some(t => !LONG_ONLY.has(t)))
    .sort((a, b) => b.p - a.p);
  const weak = ranked.slice(0, budget >= 30 ? 4 : 3);
  let i = 0, rounds = 0;
  while (used < budget * 0.75 && rounds < 40 && weak.length) {
    const { s } = weak[i % weak.length];
    const tasks = SKILL_TASKS[s].filter(t => budget >= 30 || !LONG_ONLY.has(t));
    // varietà: al massimo un esercizio dello stesso tipo ogni ~10 minuti di sessione
    const cap = Math.max(1, Math.round(budget / 10)), count = x => out.filter(o => o.type === x).length;
    const start = Math.floor(i / weak.length) % tasks.length;
    const t = [...tasks.slice(start), ...tasks.slice(0, start)].find(x => count(x) < cap);
    if (t && used + (COST[t.split(':')[0]] ?? 1.5) <= budget) {
      const e = estimate(c.model?.[s], now);
      push({ type: t, skill: s, target: Math.round(Math.max(500, (c.model?.[s]?.mu ?? 900) - 150)), why: whySkill(s, c.model?.[s], c.targets?.[s] ?? 1000, now, e) });
    }
    i++; rounds++;
  }
  // 4) tattica nuova, calcolo profondo e visualizzazione: almeno una volta ciascuno se c'è tempo
  const has = t => out.some(x => x.type === t);
  if (!has('puzzle') && used + COST.puzzle <= budget) push({ type: 'puzzle', skill: 'tactics', why: 'Tattica nuova, alla difficoltà in cui risolvi circa 4 volte su 5' });
  if (budget >= 20 && !has('line') && used + COST.line <= budget + 1) push({ type: 'line', skill: 'calculation', why: 'Calcolo profondo: una variante forzata da calcolare tutta sul diagramma fermo' });
  if (!has('vis') && used + COST.vis <= budget + 1) push({ type: 'vis', skill: 'visualization', why: 'Visualizzazione: segui una variante senza muovere i pezzi' });
  // 5) verifica: una competenza che sembra acquisita, mai verificata o verificata da più di 3 settimane, con un esercizio più difficile
  const probe = Object.entries(c.model || {}).filter(([s, st]) => SKILL_TASKS[s] && ['da verificare', 'acquisita'].includes(status(st, now)) && now - (st.lastVerify || 0) > 21 * 864e5)
    .sort((a, b) => (a[1].lastVerify || 0) - (b[1].lastVerify || 0))[0];
  if (probe) {
    const [s, st] = probe, t = SKILL_TASKS[s].find(x => !LONG_ONLY.has(x)) || SKILL_TASKS[s][0];
    push({ type: t, skill: s, verify: true, target: Math.round(st.mu + 150), why: `Verifica: ${SKILL_NAME[s].toLowerCase()} sembra acquisita. Un esercizio più difficile del solito controlla che lo sia davvero` });
  }
  return interleave(out);
}

function whySkill(s, st, target, now, e) {
  const stt = status(st, now), nm = SKILL_NAME[s];
  if (!st || st.n < 6) return `${nm}: ancora pochi dati (${st?.n || 0} prove). Serve misurarla`;
  if (stt === 'in regressione') return `${nm}: in regressione, le ultime prove vanno peggio di prima`;
  if (e.mu < target) return `${nm}: punto debole. Stima ${e.mu} (tra ${e.lo} e ${e.hi}), obiettivo della cintura ${target}`;
  if (rdNow(st, now) > 150) return `${nm}: stima ancora incerta (±${2 * Math.round(rdNow(st, now))}), più prove la rendono affidabile`;
  return `${nm}: mantenimento`;
}

/**
 * Pratica intercalata: mai due esercizi della stessa competenza di fila quando si può evitare;
 * al massimo due ripassi di fila; i preparatori restano subito prima del loro ripasso.
 */
export function interleave(items) {
  const key = x => x.type === 'review' ? 'review' : x.skill || x.type;
  const rest = items.slice(), out = [];
  while (rest.length) {
    const last = out.slice(-2).map(key);
    let j = rest.findIndex(x => key(x) !== last[1] && !(key(x) === 'review' && last[0] === 'review' && last[1] === 'review'));
    if (j < 0) j = 0;
    const [x] = rest.splice(j, 1); out.push(x);
    if (x.type.startsWith('drill:') && x.why.startsWith('Preparazione') && rest[0]?.type === 'review') out.push(rest.shift());
  }
  return out;
}

/** Riepilogo di fine sessione: risultati per competenza, ripassi ricordati, tempo. */
export function sessionSummary(results) {
  const by = {};
  let rk = 0, rn = 0, ms = 0;
  for (const r of results) {
    ms += r.ms || 0;
    if (r.type === 'review') { rn++; if (r.score >= 0.75) rk++; }
    for (const s of r.skills || []) { const b = by[s] ??= { k: 0, n: 0 }; b.n++; if (r.score >= 0.75) b.k++; }
  }
  return { n: results.length, ok: results.filter(r => r.score >= 0.75).length, reviews: { k: rk, n: rn }, bySkill: by, minutes: Math.round(ms / 60000) };
}
