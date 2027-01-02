// Profilo delle debolezze dalle partite analizzate. Modulo puro.
// Principi:
//  - un motivo tattico è debole solo se hai avuto occasioni e le hai mancate: tasso = mancate / occasioni (mai "0 errori = forte" senza occasioni);
//  - ogni diagnosi ha un livello di confidenza basato sul numero di osservazioni e di partite diverse;
//  - le cadenze non si mescolano: il profilo si calcola per una cadenza alla volta (o per tutte, dichiarandolo);
//  - i comportamenti decisionali (es. "scegli la mossa forzante senza confrontare") sono ipotesi che richiedono più osservazioni in più partite.
import { CATS, subName } from './review5.js';
import { newCard } from '../src/train/srs.js';

export const TC_NAME = { rapid: 'Rapid', blitz: 'Blitz', bullet: 'Bullet', daily: 'Daily', other: 'Altre', sf19: 'Giocate qui', pgn: 'PGN importati' };
const DAY = 86400000;

/** Filtra le partite analizzate secondo i filtri dell'utente. */
export function filterGames(games, f = {}) {
  return games.filter(g => {
    if (f.tc && f.tc !== 'all' && g.tc !== f.tc) return false;
    if (f.color && f.color !== 'all' && g.me !== f.color) return false;
    if (f.rated === true && g.rated === false) return false;
    if (f.rated === false && g.rated !== false) return false;
    if (f.res && f.res !== 'all' && g.res !== f.res) return false;
    if (f.opp && !String(g.opp?.name || '').toLowerCase().includes(String(f.opp).toLowerCase())) return false;
    if (f.from && (g.end || 0) < f.from) return false;
    if (f.to && (g.end || 0) > f.to) return false;
    if (f.eloMin && (g.opp?.rating ?? 0) < f.eloMin) return false;
    if (f.eloMax && (g.opp?.rating ?? 9999) > f.eloMax) return false;
    return true;
  });
}

/** Confidenza di una diagnosi: dipende da quante volte e in quante partite diverse è stata osservata. */
export function confidence(n, games) {
  if (n >= 6 && games >= 4) return { k: 'alta', v: 3 };
  if (n >= 3 && games >= 2) return { k: 'media', v: 2 };
  return { k: 'bassa', v: 1 };
}
/** Limite inferiore di Wilson (95%) di una proporzione: prudente quando le osservazioni sono poche. */
export function wilsonLow(k, n, z = 1.96) {
  if (!n) return 0;
  const p = k / n, d = 1 + z * z / n, c = p + z * z / (2 * n), r = z * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
  return Math.max(0, (c - r) / d);
}

/**
 * Profilo di un insieme di partite analizzate (g.an.moves presente).
 * @returns {object} profilo con motivi (occasioni/mancate), categorie d'errore, colore, fase, tempo, debolezze ordinate
 */
export function profile(games, now = Date.now()) {
  const P = { games: 0, moves: 0, byTopic: {}, allowed: {}, cats: {}, subs: {}, color: { w: { g: 0, m: 0, err: 0 }, b: { g: 0, m: 0, err: 0 } },
    phase: { open: { m: 0, err: 0 }, mid: { m: 0, err: 0 }, end: { m: 0, err: 0 } }, only: { n: 0, miss: 0 }, time: { clocks: 0, zeitnot: 0, hasty: 0 },
    acc: [], tc: {}, cand: { n: 0, games: new Set() } };
  const add = (o, k, g, x) => { const e = o[k] ||= { n: 0, games: new Set(), loss: 0, last: 0, ex: [] }; e.n++; e.games.add(g.id); e.loss += x.loss || 0; e.last = Math.max(e.last, g.end || 0); if (e.ex.length < 6 && x.fen) e.ex.push({ g: g.id, k: x.k, fen: x.fen, best: x.best, pv: x.pv, san: x.san, opp: g.opp?.name, end: g.end }); return e; };
  for (const g of games) {
    const ms = g.an?.moves; if (!ms) continue;
    P.games++; P.tc[g.tc] = (P.tc[g.tc] || 0) + 1;
    if (g.an.sum?.acc != null) P.acc.push({ t: g.end, acc: g.an.sum.acc, tc: g.tc });
    const C = P.color[g.me]; if (C) C.g++;
    let hasClk = false;
    for (const x of ms) {
      P.moves++; if (C) C.m++;
      P.phase[x.ph] && P.phase[x.ph].m++;
      if (x.t) hasClk = true;
      const w = x.lost ? 0.3 : 1; // errori in posizioni già perse pesano poco
      if (x.opp) for (const t of (x.opp.topics.length ? x.opp.topics : ['combination'])) {
        const e = P.byTopic[t] ||= { opp: 0, miss: 0, games: new Set(), missGames: new Set(), last: 0, ex: [] };
        e.opp++; e.games.add(g.id);
        if (!x.opp.taken) { e.miss += w; e.missGames.add(g.id); e.last = Math.max(e.last, g.end || 0); if (e.ex.length < 6) e.ex.push({ g: g.id, k: x.k, fen: x.fen, best: x.best, pv: x.pv, san: x.san, opp: g.opp?.name, end: g.end }); }
      }
      if (x.only) { P.only.n++; if (!x.only.taken) P.only.miss++; }
      if (x.err) {
        if (C) C.err++;
        P.phase[x.ph] && P.phase[x.ph].err++;
        add(P.cats, x.err.cat, g, x);
        const s = add(P.subs, x.err.cat + ':' + x.err.sub, g, x); s.cat = x.err.cat; s.sub = x.err.sub;
        if (x.err.cat === 'defense' || x.err.cat === 'calc' && x.err.sub === 'opp-resource' || x.err.sub === 'backrank')
          for (const t of x.err.topics || []) add(P.allowed, t, g, x);
        if (x.err.sub === 'wrong-candidate') { P.cand.n++; P.cand.games.add(g.id); }
        if (x.err.time) P.time[x.err.time]++;
      }
    }
    if (hasClk) P.time.clocks++;
  }
  P.weak = weaknesses(P, now);
  return P;
}

/** Debolezze ordinate per importanza: frequenza rispetto alle occasioni, gravità, recenza; con confidenza. */
export function weaknesses(P, now = Date.now()) {
  const out = [];
  const rec = t => (t ? Math.exp(-(now - t) / (45 * DAY)) : 0.3); // gli errori recenti pesano di più
  // 1) motivi tattici mancati (con il denominatore delle occasioni)
  for (const [t, e] of Object.entries(P.byTopic)) {
    if (e.opp < 2 || e.miss < 1) continue;
    const rate = e.miss / e.opp, low = wilsonLow(e.miss, e.opp);
    const cf = confidence(Math.round(e.miss), e.missGames.size);
    out.push({ id: 'topic:' + t, kind: 'topic', key: t, n: Math.round(e.miss), opps: e.opp, rate, games: e.missGames.size, last: e.last, conf: cf,
      score: (low * 100 + Math.min(40, e.miss * 6)) * (0.6 + 0.4 * rec(e.last)), ex: e.ex });
  }
  // 2) tattiche dell'avversario che hai permesso, per motivo
  for (const [t, e] of Object.entries(P.allowed)) {
    if (e.n < 2) continue;
    const cf = confidence(e.n, e.games.size);
    out.push({ id: 'allowed:' + t, kind: 'allowed', key: t, n: e.n, games: e.games.size, last: e.last, conf: cf, sev: e.loss / e.n,
      score: (e.n * 100 / Math.max(20, P.moves) * 40 + e.loss / e.n * 60) * (0.6 + 0.4 * rec(e.last)), ex: e.ex });
  }
  // 3) categorie d'errore (per 100 mosse)
  for (const [k, e] of Object.entries(P.subs)) {
    if (e.n < 2) continue;
    const cf = confidence(e.n, e.games.size), per100 = e.n * 100 / Math.max(1, P.moves);
    out.push({ id: 'sub:' + k, kind: 'sub', key: k, cat: e.cat, sub: e.sub, n: e.n, per100, games: e.games.size, last: e.last, conf: cf, sev: e.loss / e.n,
      score: (per100 * 12 + e.loss / e.n * 50) * (0.6 + 0.4 * rec(e.last)), ex: e.ex });
  }
  // 4) ipotesi decisionale: solo con più osservazioni in più partite
  if (P.cand.n >= 3 && P.cand.games.size >= 3) out.push({ id: 'hyp:candidate', kind: 'hyp', key: 'candidate', n: P.cand.n, games: P.cand.games.size, conf: confidence(P.cand.n, P.cand.games.size), score: 20 + P.cand.n * 3 });
  // i doppioni (stesso errore visto come motivo e come categoria) restano, ma il motivo con denominatore viene prima a parità
  return out.sort((a, b) => b.conf.v - a.conf.v || b.score - a.score);
}

/** Nome leggibile di una debolezza. */
export function weakName(w, themeName) {
  if (w.kind === 'topic') return `${themeName(w.key)}: occasioni mancate`;
  if (w.kind === 'allowed') return `${themeName(w.key)} dell’avversario non vista`;
  if (w.kind === 'sub') return subName(w.cat, w.sub);
  if (w.kind === 'hyp') return 'Poche candidate a confronto';
  return w.key;
}
/** Frase con le prove (numeri veri, nessuna interpretazione psicologica). */
export function weakWhy(w, themeName) {
  const d = w.last ? new Date(w.last).toLocaleDateString('it-IT') : null;
  if (w.kind === 'topic') return `Su ${w.opps} occasioni di ${themeName(w.key).toLowerCase()} nelle tue partite ne hai mancate ${w.n} (${Math.round(w.rate * 100)}%), in ${w.games} partite${d ? `; l’ultima il ${d}` : ''}.`;
  if (w.kind === 'allowed') return `${w.n} volte in ${w.games} partite l’avversario ha avuto questo motivo dopo una tua mossa${d ? `; l’ultima il ${d}` : ''}.`;
  if (w.kind === 'sub') return `${w.n} errori di questo tipo in ${w.games} partite (${w.per100.toFixed(1)} ogni 100 mosse)${d ? `; l’ultimo il ${d}` : ''}.`;
  if (w.kind === 'hyp') return `In ${w.games} partite diverse (${w.n} volte) hai giocato una mossa forzante quando la migliore era tranquilla. È un’ipotesi da verificare con gli esercizi “Candidate a confronto”, non un giudizio.`;
  return '';
}

/** Temi dell'app e tipi di esercizio collegati a una debolezza. */
export function trainingFor(w) {
  if (w.kind === 'topic') return { themes: [w.key], lab: ['fp', 'cond', 'works'], blocks: ['focus', 'lab', 'hard'] };
  if (w.kind === 'allowed') return { themes: [w.key], lab: ['opp'], blocks: ['threat', 'lab'], threat: true };
  if (w.kind === 'hyp') return { themes: [], lab: ['cand'], blocks: ['lab'] };
  const m = {
    'tactic:hanging': { themes: ['hanging', 'save'], lab: ['opp'], blocks: ['threat'] },
    'tactic:backrank': { themes: ['backrank'], lab: ['fp'], blocks: ['focus'] },
    'tactic:missed-mate': { themes: ['mate-n'], lab: ['fp'], blocks: ['focus', 'calc'] },
    'tactic:missed-combination': { themes: ['combination'], lab: ['cond'], blocks: ['focus', 'calc', 'hard'] },
    'tactic:missed-material': { themes: ['hanging'], lab: [], blocks: ['focus'] },
    'calc:incomplete-line': { themes: [], lab: ['cond'], blocks: ['calc', 'hard'] },
    'calc:wrong-candidate': { themes: [], lab: ['cand'], blocks: ['lab'] },
    'calc:bad-eval': { themes: [], lab: ['cand', 'works'], blocks: ['lab', 'calc'] },
    'calc:opp-resource': { themes: [], lab: ['opp'], blocks: ['threat', 'calc'] },
    'defense:missed-threat': { themes: ['defend'], lab: ['opp'], blocks: ['threat'] },
    'defense:wrong-defense': { themes: ['defend'], lab: ['opp'], blocks: ['threat'] },
    'defense:only-move': { themes: ['defend'], lab: ['opp'], blocks: ['threat'] },
    'strategy:structure': { themes: [], lab: ['struct'], blocks: ['lab'] },
    'strategy:pawn-break': { themes: [], lab: ['struct', 'cand'], blocks: ['lab'] },
    'strategy:placement': { themes: [], lab: ['struct'], blocks: ['lab'] },
    'strategy:exchange': { themes: [], lab: ['cand'], blocks: ['lab'] },
    'strategy:plan': { themes: [], lab: ['struct', 'cand'], blocks: ['lab'] },
  }[w.key];
  if (m) return m;
  const s = w.key?.split(':')[1];
  if (TOPIC_FROM_SUB[s]) return { themes: [TOPIC_FROM_SUB[s]], lab: ['fp', 'cond'], blocks: ['focus', 'hard'] };
  return { themes: [], lab: [], blocks: ['review'] };
}
const TOPIC_FROM_SUB = { 'missed-fork': 'fork', 'missed-pin': 'pin-abs', 'missed-skewer': 'skewer', 'missed-discovered': 'discovered' };

/** Tassi di trasferimento: occasioni mancate prima e dopo una data (per vedere se l'allenamento arriva in partita). */
export function transfer(games, topic, since) {
  const cnt = s => { let o = 0, m = 0; for (const g of games) { if (!g.an?.moves || (s ? g.end >= since : g.end < since)) continue; for (const x of g.an.moves) if (x.opp && x.opp.topics.includes(topic)) { o++; if (!x.opp.taken) m++; } } return { o, m }; };
  return { before: cnt(true), after: cnt(false) };
}

/** Bonus per la scelta dei temi della sessione automatica, dalle debolezze con confidenza almeno media. */
export function gameBias(P) {
  const b = {};
  for (const w of (P?.weak || []).slice(0, 8)) {
    if (w.conf.v < 2) continue;
    for (const t of trainingFor(w).themes) if (t) b[t] = Math.max(b[t] || 0, w.conf.v === 3 ? 90 : 50);
  }
  return b;
}

/** Le posizioni dei tuoi errori diventano esercizi di ripasso, ciascuno con la sua origine. */
export function cardsFromGame(g, st, now = Date.now(), max = 3) {
  let n = 0; const cards = { ...st.cards };
  const errs = (g.an?.moves || []).filter(x => x.err && x.fen && x.best && x.pv?.length).sort((a, b) => b.loss - a.loss).slice(0, max);
  for (const x of errs) {
    const id = 'G' + x.fen.split(' ').slice(0, 4).join('').replace(/\//g, '') + x.best;
    if (cards[id]) continue;
    // combinazione: tutta la linea fino a 3 mosse tue; altrimenti la sola mossa migliore
    const line = x.err.cat === 'tactic' || x.err.code?.startsWith('missed') ? x.pv.slice(0, 5) : [x.best];
    const moves = line.length % 2 === 0 ? line.slice(0, -1) : line;
    const src = { id, fen: x.fen, moves, accept: x.alt ? [x.alt] : [], d: Math.round(st.mu), topics: ['partite', ...(x.err.topics || [])], kind: 'line',
      origin: { w: originKey(x), g: g.id, k: x.k, opp: g.opp?.name || null, end: g.end || null, tc: g.tc, san: x.san, cat: x.err.cat, sub: x.err.sub } };
    cards[id] = { ...newCard(id, { topic: 'partite', src, d: src.d }), due: now };
    n++;
  }
  return { cards, n };
}
/** Chiave della debolezza a cui appartiene un errore (la stessa usata dal profilo). */
export function originKey(x) {
  const t = x.err?.topics?.[0];
  if (x.err?.cat === 'tactic' && x.opp && t) return 'topic:' + t;
  return 'sub:' + x.err?.cat + ':' + x.err?.sub;
}

export { CATS };
