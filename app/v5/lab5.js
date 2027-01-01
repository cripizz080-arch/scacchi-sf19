// Laboratorio pattern: modello puro (nessun DOM). Misura riconoscimento, condizioni, decisione,
// fiducia dichiarata e abitudini decisionali osservabili. Nessuna diagnosi di personalità:
// solo comportamenti misurati negli esercizi.
import { review as srsReview, newCard, gradeAttempt } from '../src/train/srs.js';

const DAY = 864e5;
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const expected = (mu, d) => 1 / (1 + 10 ** ((d - mu) / 400));
const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Abilità della matrice delle debolezze. */
export const SKILLS = {
  ric: 'Riconoscere il motivo', cond: 'Condizioni del motivo', dec: 'Decidere fra candidate', dif: 'Leggere l’avversario',
  strat: 'Strutture e piani', mem: 'Memoria della posizione',
};
/**
 * Tipi di esercizio. ev = livello di evidenza della base scientifica (vedi guide/RICERCA_PATTERN.md):
 * 'solida' = risultato ben replicato; 'parziale' = risultati promettenti ma limitati; 'ipotesi' = scelta di progetto da verificare.
 */
export const KINDS = {
  fp: { n: 'Riconosci il motivo', skill: 'ric', icon: 'scan', q: 'Che motivo tattico c’è in questa posizione?', why: 'Dare un nome al motivo prima di calcolare: il riconoscimento è il primo passo della scelta delle mosse.', ev: 'parziale' },
  cond: { n: 'Condizioni necessarie', skill: 'cond', icon: 'brain', q: 'Quale pezzo serve davvero perché la combinazione funzioni?', why: 'Un motivo funziona solo a certe condizioni: qui le isoli, pezzo per pezzo.', ev: 'ipotesi' },
  works: { n: 'Funziona o no?', skill: 'cond', icon: 'bulb', q: 'La mossa indicata vince davvero?', why: 'Configurazioni quasi uguali a un motivo noto, a volte senza una condizione: impari a dire di no.', ev: 'parziale' },
  diff: { n: 'Differenza minima', skill: 'cond', icon: 'search', q: 'In quale delle due posizioni la combinazione funziona?', why: 'Due posizioni che differiscono per un pezzo: confrontarle allena la discriminazione.', ev: 'parziale' },
  cand: { n: 'Candidate a confronto', skill: 'dec', icon: 'swords', q: 'Quale di queste mosse è la migliore?', why: 'La mossa forzante che salta all’occhio è peggiore di una tranquilla: contro la fissazione sulla prima idea.', ev: 'solida' },
  opp: { n: 'Prospettiva avversaria', skill: 'dif', icon: 'shield', q: 'Cosa minaccia l’avversario con la sua ultima mossa?', why: 'Prima di pensare alla tua mossa, leggi quella dell’avversario.', ev: 'parziale' },
  struct: { n: 'Strutture', skill: 'strat', icon: 'target', q: '', why: 'Riconoscere la struttura viene prima del piano.', ev: 'parziale' },
  mem: { n: 'Memoria della posizione', skill: 'mem', icon: 'eye', q: 'La posizione sparisce: ricordi dov’erano i pezzi?', why: 'Memoria specifica degli scacchi, non memoria in generale: i forti ricordano meglio le posizioni sensate.', ev: 'solida' },
};
export const STRUCT = {
  isolated: 'i pedoni isolati', doubled: 'i pedoni doppiati', backward: 'i pedoni arretrati', passed: 'i pedoni passati',
  outpost: 'le case avamposto', worst: 'il pezzo peggiore',
};
/** Fiducia dichiarata prima della verifica; p = probabilità soggettiva usata per la calibrazione. */
export const CONF = [
  { k: 1, n: 'Tiro a indovinare', p: 0.4 },
  { k: 2, n: 'Abbastanza sicuro', p: 0.7 },
  { k: 3, n: 'Sicuro', p: 0.95 },
];
/** Gruppi di motivi che si confondono facilmente: servono per scegliere le alternative sbagliate. */
export const GROUPS = [
  ['pin-abs', 'pin-rel', 'skewer', 'xray'],
  ['fork', 'double', 'discovered', 'disc-check', 'double-check'],
  ['deflection', 'overload', 'removal', 'attraction', 'interference', 'clearance', 'intermezzo'],
  ['mate1', 'mate-n', 'backrank', 'demolition'],
  ['hanging'],
];
export const FP_THEMES = GROUPS.flat();

export function newLab() {
  return { v: 1, cells: {}, conf: [], confus: {}, hab: {}, first: { n: 0, ok: 0 }, transfer: { n: 0, ok: 0 }, fast: { n: 0, ok: 0 }, slow: { n: 0, ok: 0 }, seenIds: {}, hist: {} };
}
export const cellKey = (pattern, skill) => `${pattern}|${skill}`;

function bump(h, k, hit) { const x = h[k] || { n: 0, k: 0 }; h[k] = { n: x.n + 1, k: x.k + (hit ? 1 : 0) }; }

/**
 * Registra un esercizio del laboratorio.
 * @param {object} st stato dell'allenatore (con st.lab, st.cards, st.log, st.days)
 * @param {{kind:string, pattern:string, id:string, d:number, ok:boolean, part?:number, ms:number, conf?:number,
 *          fast?:boolean, chosen?:string, truth?:boolean, said?:boolean, tempted?:boolean, src?:object}} a
 */
export function record(st, a, now, mu0 = 1000) {
  const lab = structuredClone(st.lab || newLab());
  const skill = KINDS[a.kind]?.skill || 'ric';
  const key = cellKey(a.pattern || a.kind, skill);
  const c = lab.cells[key] || { mu: clamp(mu0 - 100, 500, 2400), n: 0, ok: 0, rec: [], ids: [], last: 0 };
  const sc = a.ok ? 1 : (a.part || 0) * 0.5;
  const before = c.n;
  const K = Math.max(24, 64 - c.n * 3);
  c.mu = clamp(c.mu + K * (sc - expected(c.mu, a.d || c.mu)), 400, 2600);
  c.n++; c.ok += a.ok ? 1 : 0; c.rec = [...c.rec, a.ok ? 1 : 0].slice(-20); c.last = now;
  // posizioni diverse: la padronanza si verifica su più posizioni, non sulla stessa ripetuta
  c.ids = [...c.ids.filter(x => x.id !== a.id), { id: a.id, ok: a.ok ? 1 : 0, t: now }].slice(-30);
  lab.cells[key] = c;
  // fiducia
  if (a.conf) lab.conf = [...lab.conf, { c: a.conf, ok: a.ok ? 1 : 0, k: a.kind, t: now }].slice(-600);
  // confusioni fra motivi
  if (a.kind === 'fp' && !a.ok && a.chosen) { const m = lab.confus[a.pattern] || {}; m[a.chosen] = (m[a.chosen] || 0) + 1; lab.confus[a.pattern] = m; }
  // abitudini decisionali osservate
  const h = lab.hab;
  if (a.kind === 'cand') bump(h, 'anchor', !!a.tempted);
  if (a.kind === 'works' || a.kind === 'diff') {
    if (a.truth === false && a.kind === 'works') bump(h, 'notactic', a.said === true);     // vede una combinazione che non c'è
    if (a.truth === true && a.kind === 'works') bump(h, 'missed', a.said === false);      // non si fida di una combinazione che c'è
  }
  if (a.conf === 3) bump(h, 'sure', !a.ok);        // sicuro ma sbaglia
  if (a.conf === 1) bump(h, 'unsure', !!a.ok);     // insicuro ma giusto
  if (a.kind === 'opp') bump(h, 'threat', !a.ok);
  // posizioni mai viste e trasferimento a posizioni nuove
  if (!lab.seenIds[a.id]) {
    lab.first.n++; lab.first.ok += a.ok ? 1 : 0;
    if (before >= 3) { lab.transfer.n++; lab.transfer.ok += a.ok ? 1 : 0; }
  }
  lab.seenIds[a.id] = (lab.seenIds[a.id] || 0) + 1;
  const ids = Object.keys(lab.seenIds); if (ids.length > 5000) for (const k of ids.slice(0, ids.length - 5000)) delete lab.seenIds[k];
  // intuito (tempo limitato) contro ragionamento senza limite
  const tb = a.fast ? lab.fast : lab.slow; tb.n++; tb.ok += a.ok ? 1 : 0;
  // andamento giornaliero
  const dk = dayKey(now), hd = lab.hist[dk] || { n: 0, ok: 0 };
  lab.hist[dk] = { n: hd.n + 1, ok: hd.ok + (a.ok ? 1 : 0) };
  // ripetizione dilazionata: gli esercizi sbagliati tornano, in una posizione diversa dello stesso tipo se possibile
  const cid = a.cardId || a.id; // un ripasso su una posizione diversa aggiorna la scheda originale
  const cards = { ...st.cards }, old = cards[cid];
  if (old || !a.ok) {
    const g = gradeAttempt({ ok: !!a.ok, ms: a.ms, hint: false, expected: 30000 });
    const base = old || newCard(cid, { topic: 'lab', src: a.src || null, d: a.d });
    const nc = srsReview(base, g, now, { ms: a.ms });
    if (nc.S >= 60 && g >= 3) delete cards[cid]; else cards[cid] = { ...nc, lab: a.kind };
  }
  const log = [...(st.log || []), { t: now, id: a.id, k: 'lab', topic: `lab:${a.kind}`, d: Math.round(a.d || 0), ok: a.ok ? 1 : 0, ms: Math.round(a.ms || 0) }].slice(-3000);
  const day = st.days?.[dk] || { n: 0, ok: 0, ms: 0, mu: Math.round(st.mu || 0) };
  const days = { ...st.days, [dk]: { ...day, n: day.n + 1, ok: day.ok + (a.ok ? 1 : 0), ms: day.ms + Math.min(a.ms || 0, 600000) } };
  return { ...st, lab, cards, log, days, seen: [...(st.seen || []).filter(x => x !== a.id), a.id].slice(-4000) };
}

/** Osservazioni dagli esercizi classici (combinazioni, minacce): chiusura prematura, minacce trascurate. */
export function observe(st, ev) {
  const lab = structuredClone(st.lab || newLab()), h = lab.hab;
  if (ev.type === 'line' && ev.len >= 3) bump(h, 'closure', !ev.ok && ev.failAt >= 2); // idea giusta, conclusione sbagliata
  if (ev.type === 'threat' && ev.seeOk != null) bump(h, 'threat', !ev.seeOk);
  return { ...st, lab };
}

/** Stato di padronanza di una cella: richiede posizioni diverse, giorni diversi e una verifica ritardata. */
export function mastery(c, now) {
  if (!c || c.n < 3) return { s: 'nuovo', n: c?.n || 0 };
  const ids = c.ids || [], last6 = ids.slice(-6), acc = last6.reduce((a, x) => a + x.ok, 0) / last6.length;
  const days = new Set(ids.map(x => dayKey(x.t))).size;
  const lastOk = ids.length && ids[ids.length - 1].ok;
  if (ids.length >= 4 && acc >= 0.8 && days >= 2) {
    if (now - c.last > 21 * DAY) return { s: 'da verificare', acc, n: ids.length };
    return lastOk ? { s: 'consolidato', acc, n: ids.length } : { s: 'da verificare', acc, n: ids.length };
  }
  return { s: 'in corso', acc, n: ids.length };
}

/** Calibrazione della fiducia: per livello, sovrastima media, Brier, risoluzione. */
export function calibration(lab, last = 300) {
  const xs = (lab?.conf || []).slice(-last);
  const lv = CONF.map(c => { const s = xs.filter(x => x.c === c.k); return { ...c, cnt: s.length, acc: s.length ? s.reduce((a, x) => a + x.ok, 0) / s.length : null }; });
  if (!xs.length) return { n: 0, lv };
  const p = k => CONF.find(c => c.k === k).p;
  const meanP = xs.reduce((a, x) => a + p(x.c), 0) / xs.length, acc = xs.reduce((a, x) => a + x.ok, 0) / xs.length;
  const brier = xs.reduce((a, x) => a + (p(x.c) - x.ok) ** 2, 0) / xs.length;
  const hi = lv[2], lo = lv[0];
  const res = hi.cnt >= 5 && lo.cnt >= 5 ? hi.acc - lo.acc : null; // quanto la fiducia distingue risposte giuste e sbagliate
  return { n: xs.length, lv, over: meanP - acc, brier, res, acc };
}

const rate = x => x && x.n ? x.k / x.n : null;
/** Abitudini decisionali con abbastanza osservazioni per essere mostrate. */
export function habits(lab, minN = 8) {
  const h = lab?.hab || {};
  const H = [
    { k: 'anchor', n: 'Fissazione sulla mossa forzante', d: 'Nelle “candidate a confronto” scegli lo scacco o la cattura che salta all’occhio anche quando una mossa tranquilla è migliore.', bad: 0.35 },
    { k: 'closure', n: 'Chiusura prematura', d: 'Trovi la prima mossa della combinazione ma sbagli più avanti: smetti di calcolare troppo presto.', bad: 0.3 },
    { k: 'threat', n: 'Minacce trascurate', d: 'Non vedi cosa vuole fare l’avversario con la sua ultima mossa.', bad: 0.35 },
    { k: 'notactic', n: 'Combinazioni che non ci sono', d: 'Dici che una combinazione funziona quando manca una condizione essenziale.', bad: 0.35 },
    { k: 'missed', n: 'Combinazioni non credute', d: 'Dici che non funziona una combinazione che invece vince.', bad: 0.35 },
    { k: 'sure', n: 'Sicuro ma sbagliato', d: 'Tra le risposte date come “sicure”, quante erano sbagliate.', bad: 0.2 },
    { k: 'unsure', n: 'Insicuro ma giusto', d: 'Tra le risposte “tiro a indovinare”, quante erano giuste: se sono tante ti sottovaluti.', bad: 0.7 },
  ];
  return H.map(x => ({ ...x, cnt: h[x.k]?.n || 0, r: rate(h[x.k]), flag: (h[x.k]?.n || 0) >= minN && rate(h[x.k]) >= x.bad }));
}

/** Celle della matrice ordinate per bisogno di lavoro. */
export function weakCells(lab, now, k = 6) {
  return Object.entries(lab?.cells || {}).map(([key, c]) => {
    const [pattern, skill] = key.split('|'); const m = mastery(c, now);
    const acc = c.rec.length ? c.rec.reduce((a, b) => a + b, 0) / c.rec.length : 0.5;
    const need = (m.s === 'consolidato' ? -200 : m.s === 'da verificare' ? 80 : 0) + (0.8 - acc) * 300 + (1500 - c.mu) / 4 + Math.min(60, (now - c.last) / DAY * 3);
    return { key, pattern, skill, c, m, acc, need };
  }).sort((a, b) => b.need - a.need).slice(0, k);
}

/**
 * Sceglie la sequenza di tipi di esercizio: interleaving (mai lo stesso tipo due volte di fila),
 * più peso ai tipi legati alle celle deboli e alle abitudini segnalate.
 */
export function planKinds(st, n, have, rnd = Math.random, only = null) {
  const lab = st.lab || newLab(), kinds = (only ? [only] : Object.keys(KINDS)).filter(k => have[k]);
  if (!kinds.length) return [];
  const w = Object.fromEntries(kinds.map(k => [k, 1]));
  for (const x of weakCells(lab, Date.now(), 8)) for (const k of kinds) if (KINDS[k].skill === x.skill) w[k] += Math.max(0, x.need) / 200;
  for (const hb of habits(lab)) if (hb.flag) {
    const link = { anchor: ['cand'], closure: ['cond', 'works'], threat: ['opp'], notactic: ['works', 'diff'], missed: ['works'], sure: ['works', 'diff', 'cand'] }[hb.k] || [];
    for (const k of link) if (w[k]) w[k] += 1;
  }
  // poco esplorato = da provare
  for (const k of kinds) if (!Object.keys(lab.cells).some(key => key.endsWith('|' + KINDS[k].skill))) w[k] += 0.8;
  const out = [];
  for (let i = 0; i < n; i++) {
    const pool = kinds.filter(k => kinds.length === 1 || k !== out[out.length - 1]);
    const tot = pool.reduce((a, k) => a + w[k], 0); let r = rnd() * tot, pick = pool[0];
    for (const k of pool) { r -= w[k]; if (r <= 0) { pick = k; break; } }
    out.push(pick);
  }
  return out;
}

/** Livello di partenza di una cella: quello della cella, o il livello generale meno un margine. */
export function target(st, kind, pattern) {
  const c = st.lab?.cells?.[cellKey(pattern || kind, KINDS[kind]?.skill)];
  return Math.round(c ? c.mu : (st.mu || 1000) - 100);
}

/** Alternative sbagliate per "Riconosci il motivo": confusioni passate, poi stesso gruppo, poi altri gruppi. */
export function fpOptions(lab, truth, exclude, level, rnd = Math.random, n = 4) {
  const ex = new Set([truth, ...exclude]);
  const shuffle = a => a.map(x => [rnd(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
  const conf = Object.entries(lab?.confus?.[truth] || {}).sort((a, b) => b[1] - a[1]).map(x => x[0]).filter(t => !ex.has(t));
  const group = shuffle((GROUPS.find(g => g.includes(truth)) || []).filter(t => !ex.has(t)));
  const other = shuffle(FP_THEMES.filter(t => !ex.has(t) && !group.includes(t)));
  const nSame = level >= 1100 ? 2 : 1;
  const picks = [];
  for (const t of [...conf.slice(0, 1), ...group.slice(0, nSame), ...other, ...group]) { if (picks.length >= n - 1) break; if (!picks.includes(t)) picks.push(t); }
  return shuffle([truth, ...picks]);
}

/** Le 12 misure della dashboard. kind: 'misura' = conteggio diretto; 'stima' = modello. */
export function metrics(st, now) {
  const lab = st.lab || newLab(), log = (st.log || []).filter(x => x.t >= now - 30 * DAY);
  const accOf = xs => xs.length ? xs.reduce((a, x) => a + x.ok, 0) / xs.length : null;
  const lk = k => log.filter(x => x.topic === 'lab:' + k);
  const tact = log.filter(x => ['warm', 'focus', 'test', 'review'].includes(x.k) && !String(x.topic).startsWith('lab:'));
  const cal = calibration(lab);
  const fpOk = lk('fp').filter(x => x.ok).map(x => x.ms).sort((a, b) => a - b);
  const reviews = log.filter(x => x.k === 'review');
  const again = (() => { const by = {}; for (const x of st.log || []) (by[x.id] ||= []).push(x.ok); return Object.values(by).filter(v => v.length >= 2 && v[0] === 0); })();
  const rep = again.length ? again.filter(v => v.slice(1).some(o => o === 0)).length / again.length : null;
  const M = [
    { k: 'ric', n: 'Riconoscimento dei motivi', v: accOf(lk('fp')), cnt: lk('fp').length, kind: 'misura', def: 'Risposte giuste in “Riconosci il motivo”, ultimi 30 giorni.' },
    { k: 'tac', n: 'Precisione tattica', v: accOf(tact), cnt: tact.length, kind: 'misura', def: 'Combinazioni risolte al primo tentativo nelle sessioni.' },
    { k: 'strat', n: 'Riconoscimento strategico', v: accOf([...lk('struct'), ...lk('cand')]), cnt: lk('struct').length + lk('cand').length, kind: 'misura', def: 'Strutture riconosciute e scelte giuste fra candidate.' },
    { k: 'dif', n: 'Consapevolezza difensiva', v: accOf([...lk('opp'), ...log.filter(x => x.k === 'threat')]), cnt: lk('opp').length + log.filter(x => x.k === 'threat').length, kind: 'misura', def: 'Minacce avversarie lette e difese trovate.' },
    { k: 'calc', n: 'Precisione di calcolo', v: accOf(log.filter(x => x.k === 'calc')), cnt: log.filter(x => x.k === 'calc').length, kind: 'misura', def: 'Varianti intere giocate alla cieca senza errori.' },
    { k: 'vis', n: 'Visualizzazione e memoria', v: accOf([...log.filter(x => x.k === 'vis'), ...lk('mem')]), cnt: log.filter(x => x.k === 'vis').length + lk('mem').length, kind: 'misura', def: 'Mosse immaginate e posizioni ricordate correttamente.' },
    { k: 'trans', n: 'Trasferimento', v: lab.transfer.n ? lab.transfer.ok / lab.transfer.n : null, cnt: lab.transfer.n, kind: 'misura', def: 'Giuste su posizioni mai viste, in motivi già allenati almeno 3 volte.' },
    { k: 'cal', n: 'Calibrazione della fiducia', v: cal.n ? Math.max(0, 1 - Math.abs(cal.over) * 2) : null, cnt: cal.n, kind: 'misura', def: 'Quanto la fiducia dichiarata corrisponde alle risposte giuste (100% = perfetta).', extra: cal.n ? (cal.over > 0.05 ? 'tendi a sovrastimarti' : cal.over < -0.05 ? 'tendi a sottovalutarti' : 'ben calibrata') : '' },
    { k: 'time', n: 'Tempo di riconoscimento', v: fpOk.length ? fpOk[Math.floor(fpOk.length / 2)] / 1000 : null, cnt: fpOk.length, kind: 'misura', unit: 's', def: 'Tempo mediano delle risposte giuste in “Riconosci il motivo”. Non è l’obiettivo principale.' },
    { k: 'ret', n: 'Ritenzione', v: accOf(reviews), cnt: reviews.length, kind: 'misura', def: 'Esercizi sbagliati in passato e risolti al ripasso, giorni dopo.' },
    { k: 'rep', n: 'Errori ripetuti', v: rep, cnt: again.length, kind: 'misura', low: true, def: 'Tra le posizioni sbagliate e riviste, quante sono state sbagliate di nuovo.' },
    { k: 'new', n: 'Posizioni nuove', v: lab.first.n ? lab.first.ok / lab.first.n : null, cnt: lab.first.n, kind: 'misura', def: 'Giuste al primo incontro con una posizione del laboratorio.' },
  ];
  return M;
}

/** Stima (non misura) della forza per abilità: media dei livelli delle celle, pesata per esercizi. */
export function skillLevels(lab) {
  const out = {};
  for (const [key, c] of Object.entries(lab?.cells || {})) { const s = key.split('|')[1]; const o = out[s] || { w: 0, mu: 0, n: 0 }; o.w += c.n; o.mu += c.mu * c.n; o.n += c.n; out[s] = o; }
  return Object.fromEntries(Object.entries(out).map(([s, o]) => [s, { mu: Math.round(o.mu / o.w), n: o.n }]));
}
