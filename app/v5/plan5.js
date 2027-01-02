// Piano di allenamento personale: ogni priorità nasce da una debolezza osservata (partite o esercizi) e dice
// perché è stata scelta, cosa si allena, a che difficoltà, con quale obiettivo misurabile e quando si ricontrolla.
// Modulo puro.
import { weakName, weakWhy, trainingFor } from './diagnose.js';

const DAY = 86400000;

/** Fasce della Sfida avanzata, relative al livello di allenamento (etichette interne, non Elo). */
export const TIERS = {
  adv: { n: 'Advanced', it: 'Avanzato', gap: [150, 400], minCx: 0, why: 'Sopra il tuo livello ordinario: più motivi insieme, difese meno ovvie.' },
  exp: { n: 'Expert', it: 'Esperto', gap: [400, 700], minCx: 5, why: 'Riconoscimento e calcolo profondi: mosse tranquille, risorse intermedie, più candidate plausibili.' },
  elite: { n: 'Elite', it: 'Élite', gap: [700, 1400], minCx: 6, why: 'Configurazioni rare, motivi combinati, varianti lunghe. Aspettati molti errori: è normale.' },
};
/** Difficoltà obiettivo di una fascia per il livello attuale (con la regolazione in corsa). */
export const tierTarget = (mu, tier, off = 0) => Math.round(mu + (TIERS[tier].gap[0] + TIERS[tier].gap[1]) / 2 + off);

/**
 * Candidati della fascia: difficoltà nel range e complessità minima. Se sono pochi, il range si allarga.
 * @param {{id:string, d:number, cx?:number}[]} pool
 */
export function tierPool(pool, mu, tier) {
  const T = TIERS[tier];
  for (const widen of [0, 150, 300, 600]) {
    const lo = mu + T.gap[0] - widen, hi = mu + T.gap[1] + widen;
    const list = pool.filter(x => x.d >= lo && x.d <= hi && (x.cx ?? 0) >= T.minCx);
    if (list.length >= 30) return list;
  }
  return pool.filter(x => (x.cx ?? 0) >= T.minCx).sort((a, b) => Math.abs(a.d - mu - T.gap[0]) - Math.abs(b.d - mu - T.gap[0])).slice(0, 200);
}

/** Obiettivo misurabile di una priorità. */
function goalFor(w, src) {
  if (src === 'partite' && w.kind === 'topic') return { text: `Nelle prossime partite: sfruttare almeno 2 occasioni su 3 di questo motivo (ora ${Math.round((1 - w.rate) * 100)}%).`, metric: 'game-rate', target: 0.67 };
  if (src === 'partite') return { text: 'Dimezzare questo tipo di errore nelle prossime 10 partite analizzate, e 80% di risposte giuste negli esercizi collegati.', metric: 'game-freq', target: 0.5 };
  return { text: '80% di risposte giuste su almeno 4 posizioni diverse, in 2 giorni diversi (padronanza verificata).', metric: 'mastery', target: 0.8 };
}

/**
 * Le priorità del piano (al massimo 5), dalle debolezze delle partite e da quelle degli esercizi.
 * @param {object|null} P profilo delle partite (diagnose.profile)
 * @param {object} st stato dell'allenamento (coach5 + laboratorio)
 * @param {{themeName:Function, weakThemes?:{t:string,need:number,x:object}[], labWeak?:{kind:string, skill:string, acc:number, n:number}[], now?:number, cards?:object}} o
 */
export function buildPlan(P, st, o) {
  const now = o.now ?? Date.now(), out = [], used = new Set();
  const stat = t => { const x = st.th?.[t]; return x && x.n ? { n: x.n, acc: x.ok / x.n, mu: Math.round(x.mu) } : null; };
  const nextRev = wid => { let t = null; for (const c of Object.values(o.cards || st.cards || {})) if (c.src?.origin?.w === wid) t = t == null ? c.due : Math.min(t, c.due); return t; };
  // 1) dalle partite: solo confidenza media o alta entrano come priorità; le basse restano "da osservare"
  for (const w of (P?.weak || [])) {
    if (out.length >= 5) break;
    if (w.conf.v < 2) continue;
    const tr = trainingFor(w), key = tr.themes[0] || w.id;
    if (used.has(key)) continue; used.add(key);
    const prev = tr.themes.map(stat).find(Boolean) || null;
    out.push({ id: w.id, src: 'partite', title: weakName(w, o.themeName), why: weakWhy(w, o.themeName), conf: w.conf, themes: tr.themes, lab: tr.lab, blocks: tr.blocks,
      level: prev ? prev.mu : Math.round(st.mu), goal: goalFor(w, 'partite'), prev, next: nextRev(w.id), ex: w.ex || [], w });
  }
  // 2) dagli esercizi: temi deboli con abbastanza dati
  for (const x of (o.weakThemes || [])) {
    if (out.length >= 5) break;
    if (used.has(x.t) || !x.x || x.x.n < 5) continue;
    used.add(x.t);
    const s = stat(x.t);
    out.push({ id: 'th:' + x.t, src: 'esercizi', title: o.themeName(x.t), why: `Negli esercizi: ${Math.round(s.acc * 100)}% di risposte giuste su ${s.n}, stima ${s.mu} contro il tuo livello ${Math.round(st.mu)}.`,
      conf: { k: s.n >= 15 ? 'alta' : 'media', v: s.n >= 15 ? 3 : 2 }, themes: [x.t], lab: ['fp', 'cond'], blocks: ['focus', 'lab'], level: s.mu, goal: goalFor(null, 'esercizi'), prev: s, next: null, ex: [] });
  }
  // 3) abitudini del laboratorio (comportamenti contati negli esercizi)
  for (const h of (o.labWeak || [])) {
    if (out.length >= 5) break;
    if (used.has('lab:' + h.kind)) continue; used.add('lab:' + h.kind);
    out.push({ id: 'lab:' + h.kind, src: 'esercizi', title: h.name, why: `Nel laboratorio: ${Math.round(h.acc * 100)}% su ${h.n} esercizi di questo tipo.`, conf: { k: h.n >= 12 ? 'alta' : 'media', v: h.n >= 12 ? 3 : 2 },
      themes: [], lab: [h.kind], blocks: ['lab'], level: Math.round(st.mu), goal: goalFor(null, 'esercizi'), prev: { n: h.n, acc: h.acc }, next: null, ex: [] });
  }
  return out;
}

/**
 * Sessione di una priorità: blocchi con numero di esercizi. Ogni esercizio sa da quale priorità viene.
 * Le posizioni delle tue partite (se ci sono) aprono la sessione; poi esercizi mirati, discriminazione, calcolo, prova su posizioni nuove.
 */
export function sessionFor(p, { min = 15, haveHard = false, gameCards = 0 } = {}) {
  const k = min >= 30 ? 2 : min >= 20 ? 1.4 : 1, R = n => Math.max(1, Math.round(n * k));
  const blocks = [];
  if (gameCards) blocks.push({ k: 'review', n: Math.min(gameCards, R(3)), origin: p.id });
  if (p.themes.length) blocks.push({ k: 'focus', n: R(5), themes: p.themes });
  if (p.lab.length) blocks.push({ k: 'lab', n: R(3), kinds: p.lab });
  if (p.blocks.includes('threat')) blocks.push({ k: 'threat', n: R(3) });
  if (p.blocks.includes('calc')) blocks.push({ k: 'calc', n: R(2) });
  if (haveHard && p.blocks.includes('hard') && p.themes.length) blocks.push({ k: 'hard', n: R(2), tier: 'adv', themes: p.themes });
  // prova di trasferimento: stesso principio, posizioni mai viste e tema non detto
  blocks.push({ k: 'test', n: R(3), themes: p.themes.length ? p.themes : null });
  return { min, blocks, focus: p.themes, total: blocks.reduce((a, b) => a + b.n, 0), pri: { id: p.id, title: p.title } };
}

/** Stato di avanzamento di una priorità, con la distinzione fra miglioramento immediato, consolidamento e trasferimento. */
export function progressOf(p, st, tr) {
  const s = p.prev;
  const imm = s && s.n >= 3 ? s.acc : null;
  let transfer = null;
  if (tr && tr.before.o >= 2 && tr.after.o >= 2) transfer = { before: 1 - tr.before.m / tr.before.o, after: 1 - tr.after.m / tr.after.o, n: tr.after.o };
  return { imm, transfer };
}
export { DAY };
