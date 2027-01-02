// Scacchi SF19 5 — l'allenatore automatico.
// Funzioni pure (niente DOM, niente localStorage): provate in tests/coach5.test.mjs.
//
// Idea: ogni sessione è un programma a blocchi, come in una vera seduta di allenamento.
// Il programma lo decide l'app (livello, temi deboli, errori da ripassare, tempo disponibile);
// durante la sessione la difficoltà si regola da sola dopo ogni esercizio.

import { review as srsReview, newCard, gradeAttempt, dueCards, expectedMs, DAY } from '../src/train/srs.js';

export { DAY };
export const VERSION = 1;

/* ---------------- Nomi ---------------- */

export const THEME = {
  'mate1': 'Matto in una', 'mate-n': 'Matto in più mosse', 'backrank': 'Matto sulla traversa', 'hanging': 'Pezzo in presa',
  'defend': 'Difesa', 'fork': 'Forchetta', 'double': 'Attacco doppio', 'pin-abs': 'Inchiodatura assoluta',
  'pin-rel': 'Inchiodatura relativa', 'skewer': 'Infilata', 'discovered': 'Attacco di scoperta', 'disc-check': 'Scacco di scoperta',
  'double-check': 'Scacco doppio', 'removal': 'Eliminazione del difensore', 'deflection': 'Deviazione', 'attraction': 'Adescamento',
  'overload': 'Sovraccarico', 'interference': 'Interferenza', 'clearance': 'Liberazione', 'intermezzo': 'Mossa intermedia',
  'xray': 'Raggi X', 'sacrifice': 'Sacrificio', 'demolition': 'Demolizione dell’arrocco', 'combination': 'Combinazione',
  // aree non tattiche
  'partite': 'Errori delle tue partite', 'calc': 'Calcolo alla cieca', 'vis': 'Visualizzazione', 'threat': 'Minacce avversarie', 'save': 'Salvare il pezzo',
};
export const themeName = t => THEME[t] || t;

/** Ordine didattico: i temi si aprono uno alla volta, dai più semplici. */
export const ORDER = ['mate1', 'hanging', 'fork', 'backrank', 'pin-abs', 'defend', 'double', 'skewer', 'mate-n', 'pin-rel',
  'discovered', 'removal', 'deflection', 'disc-check', 'attraction', 'double-check', 'overload', 'xray', 'intermezzo',
  'sacrifice', 'interference', 'clearance', 'demolition', 'combination'];

export const BLOCKS = {
  warm: { n: 'Riscaldamento', why: 'Schemi semplici e veloci: la vista si accende.', icon: 'flame' },
  review: { n: 'Ripasso errori', why: 'Posizioni sbagliate nei giorni scorsi, proprio quando stai per dimenticarle.', icon: 'repeat' },
  focus: { n: 'Punti deboli', why: 'I temi in cui rendi meno, al tuo livello.', icon: 'target' },
  calc: { n: 'Calcolo alla cieca', why: 'Giochi tutta la variante senza che i pezzi si muovano.', icon: 'eye' },
  vis: { n: 'Visualizzazione', why: 'Immagini le mosse annunciate, poi trovi la migliore.', icon: 'scan' },
  threat: { n: 'Minacce e difesa', why: 'Prima capisci cosa vuole l’avversario, poi lo fermi.', icon: 'shield' },
  lab: { n: 'Laboratorio pattern', why: 'Esercizi diversi dal solito: riconosci, confronta, trova le condizioni. Prima di vedere la risposta dici quanto sei sicuro.', icon: 'brain' },
  hard: { n: 'Sfida avanzata', why: 'Sopra il tuo livello ordinario: più motivi insieme, mosse tranquille, difese nascoste. Le soluzioni sono verificate da Stockfish 19.', icon: 'trophy' },
  test: { n: 'Prova finale', why: 'Tema nascosto e un po’ sopra il tuo livello: come in partita.', icon: 'flag' },
};

export const DURATIONS = [10, 20, 30, 45];
const PLAN = {
  10: { warm: 3, review: 3, focus: 4, lab: 2, test: 3 },
  20: { warm: 4, review: 4, focus: 5, calc: 3, threat: 3, lab: 3, test: 4 },
  30: { warm: 5, review: 5, focus: 7, calc: 4, vis: 3, threat: 4, lab: 4, test: 5 },
  45: { warm: 6, review: 6, focus: 9, calc: 5, vis: 4, threat: 5, lab: 6, test: 6 },
};

/* ---------------- Categoria (interna, non è un Elo ufficiale) ---------------- */

export const RANKS = [
  { min: 0, n: 'Allievo' }, { min: 900, n: 'Promessa' }, { min: 1100, n: 'Agonista' }, { min: 1300, n: 'Seconda nazionale' },
  { min: 1500, n: 'Prima nazionale' }, { min: 1700, n: 'Candidato Maestro' }, { min: 1900, n: 'Maestro' }, { min: 2100, n: 'Maestro FIDE' },
];
export function rankOf(mu) {
  let i = 0; for (let k = 0; k < RANKS.length; k++) if (mu >= RANKS[k].min) i = k;
  const next = RANKS[i + 1];
  return { i, n: RANKS[i].n, next: next ? next.n : null, toNext: next ? next.min - Math.round(mu) : 0,
    frac: next ? Math.max(0, Math.min(1, (mu - RANKS[i].min) / (next.min - RANKS[i].min))) : 1 };
}

/* ---------------- Stato ---------------- */

const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
export const dayKey = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

export function newState(mu = 1000) {
  return { v: VERSION, mu, n: 0, th: {}, cards: {}, seen: [], log: [], sessions: [], days: {}, started: 0 };
}

/** Riparte dai dati della versione precedente (chiave 'train'): livello e temi già noti. */
export function migrate(old, now) {
  const st = newState();
  if (!old) return st;
  const mu0 = Number(old.model?.tactics?.mu || old.rating || 0);
  if (mu0 > 300) st.mu = clamp(Math.round(mu0), 600, 2300);
  const ts = old.tstat || {};
  for (const [t, x] of Object.entries(ts)) {
    if (!THEME[t] || !x || !x.n) continue;
    const acc = (x.ok || 0) / x.n;
    st.th[t] = { mu: clamp(Math.round(st.mu + (acc - 0.75) * 400), 500, 2400), n: Math.min(x.n, 30), ok: Math.min(x.ok || 0, 30), rec: [], last: x.last || 0 };
  }
  st.n = Math.min(Number(old.played || old.solved || 0), 400);
  st.started = now;
  st.migrated = true;
  return st;
}

/* ---------------- Aggiornamento dopo un esercizio ---------------- */

export const expected = (mu, d) => 1 / (1 + Math.pow(10, (d - mu) / 400));

/**
 * Punteggio di un tentativo (0–1): giusto = 1, giusto ma lentissimo = 0.75, con aiuto o sbagliato = 0.
 * @param {{ok:boolean, ms?:number, hint?:boolean, exp?:number}} a
 */
export function scoreOf(a) {
  if (!a.ok || a.hint) return 0;
  if (a.exp && a.ms > a.exp * 3) return 0.75;
  return 1;
}

/**
 * Registra un esercizio: livello generale, livello del tema, scheda di ripasso, cronologia.
 * @param {object} st stato
 * @param {{id:string, topic:string, d:number, ok:boolean, ms:number, hint?:boolean, exp?:number, block?:string, src?:object}} a
 * @param {number} now
 */
export function record(st, a, now) {
  const s = { ...st, th: { ...st.th }, cards: { ...st.cards } };
  const sc = scoreOf(a), d = a.d || s.mu;
  const K = Math.max(14, 40 - s.n * 0.08);
  s.mu = clamp(s.mu + K * (sc - expected(s.mu, d)), 400, 2800);
  s.n = (s.n || 0) + 1;
  if (a.topic) {
    const t = s.th[a.topic] || { mu: s.mu, n: 0, ok: 0, rec: [], last: 0 };
    const Kt = Math.max(24, 70 - t.n * 3);
    s.th[a.topic] = { mu: clamp(t.mu + Kt * (sc - expected(t.mu, d)), 400, 2800), n: t.n + 1, ok: t.ok + (sc >= 0.75 ? 1 : 0),
      rec: [...(t.rec || []), sc >= 0.75 ? 1 : 0].slice(-20), last: now };
  }
  // ripasso: entra chi sbaglia; chi è già in ripasso avanza
  const old = s.cards[a.id];
  if (old || sc < 0.75) {
    const g = gradeAttempt({ ok: sc >= 0.75, ms: a.ms, hint: a.hint, expected: a.exp });
    const base = old || newCard(a.id, { topic: a.topic, src: a.src || null, d });
    const c = srsReview(base, g, now, { ms: a.ms });
    if (c.S >= 60 && g >= 3) delete s.cards[a.id]; else s.cards[a.id] = c;
  }
  s.seen = [...(st.seen || []).filter(x => x !== a.id), a.id].slice(-4000);
  s.log = [...(st.log || []), { t: now, id: a.id, k: a.block || '', topic: a.topic || '', d: Math.round(d), ok: sc >= 0.75 ? 1 : 0, ms: Math.round(a.ms || 0) }].slice(-3000);
  const dk = dayKey(now), day = s.days[dk] || { n: 0, ok: 0, ms: 0, mu: 0 };
  s.days = { ...s.days, [dk]: { n: day.n + 1, ok: day.ok + (sc >= 0.75 ? 1 : 0), ms: day.ms + Math.min(a.ms || 0, 600000), mu: Math.round(s.mu) } };
  return s;
}

/* ---------------- Temi deboli ---------------- */

/** Temi aperti per questo livello: tutti quelli già incontrati più i primi dell'ordine didattico. */
export function openThemes(st, available, bias = null) {
  const has = new Set(available);
  const k = clamp(4 + Math.floor((st.mu - 700) / 60), 4, ORDER.length);
  const set = new Set(ORDER.slice(0, k).filter(t => has.has(t)));
  for (const t of Object.keys(st.th)) if (has.has(t)) set.add(t);
  // un motivo che manchi nelle tue partite si apre subito, anche se è più avanti nel percorso
  for (const t of Object.keys(bias || {})) if (has.has(t)) set.add(t);
  return [...set];
}

/** Bisogno di lavoro su un tema: quanto è sotto il livello generale, più un bonus se è poco esplorato o trascurato. */
export function need(st, t, now) {
  const x = st.th[t];
  if (!x || x.n < 3) return 120;                         // da esplorare
  const recent = x.rec?.length ? x.rec.reduce((a, b) => a + b, 0) / x.rec.length : 0.7;
  const gap = st.mu - x.mu;
  const stale = Math.min(60, ((now - (x.last || 0)) / DAY) * 4);
  return gap + (0.8 - recent) * 200 + stale;
}

/** Le debolezze principali, ordinate. */
export function weakThemes(st, available, now, k = 5, bias = null) {
  return openThemes(st, available, bias).map(t => ({ t, need: need(st, t, now) + (bias?.[t] || 0), x: st.th[t] || null, games: !!bias?.[t] }))
    .sort((a, b) => b.need - a.need).slice(0, k);
}

/* ---------------- Programma della sessione ---------------- */

/**
 * Il programma di oggi.
 * @param {object} st stato
 * @param {{min:number, now:number, themes:string[], have:{calc:boolean, vis:boolean, threat:boolean}}} c
 * @returns {{min:number, blocks:{k:string, n:number, themes?:string[]}[], focus:string[], total:number}}
 */
export function planSession(st, c) {
  const min = DURATIONS.includes(c.min) ? c.min : 20;
  const base = { ...PLAN[min] };
  const due = dueCards(st.cards, c.now).length;
  // meno ripassi disponibili → più lavoro sui punti deboli
  const rv = Math.min(base.review || 0, due);
  if (base.review) { base.focus += base.review - rv; base.review = rv; }
  const weak = weakThemes(st, c.themes, c.now, 4, c.bias);
  // evita di ripetere identico il focus dell'ultima sessione quando c'è un'alternativa vicina
  const last = st.sessions?.[st.sessions.length - 1]?.focus || [];
  let focus = weak.slice(0, 2).map(w => w.t);
  if (weak.length > 2 && focus.every(t => last.includes(t)) && weak[2].need > weak[1].need - 40) focus = [weak[0].t, weak[2].t];
  const blocks = [];
  for (const k of ['warm', 'review', 'focus', 'calc', 'vis', 'threat', 'lab', 'test']) {
    const n = base[k] || 0;
    if (!n) continue;
    if ((k === 'calc' || k === 'vis' || k === 'threat') && c.have && !c.have[k]) continue;
    if (k === 'lab' && !c.have?.lab) continue; // il laboratorio entra solo se i suoi dati sono caricati
    blocks.push(k === 'focus' ? { k, n, themes: focus } : { k, n });
  }
  const fromGames = focus.filter(t => c.bias?.[t]);
  return { min, blocks, focus, fromGames, total: blocks.reduce((a, b) => a + b.n, 0) };
}

/** Difficoltà desiderata per un blocco, prima della regolazione in corsa. */
export function targetFor(st, k, topic) {
  const mu = topic && st.th[topic] ? (st.th[topic].mu * 0.6 + st.mu * 0.4) : st.mu;
  return Math.round({ warm: mu - 260, review: mu, focus: mu - 40, calc: st.mu - 150, lab: st.mu - 100, vis: st.mu - 120, threat: st.mu - 80, test: st.mu + 80, hard: st.mu + 275 }[k] ?? mu);
}

/** Regolazione in corsa (scala adattiva, punta all'80% circa di riuscita). */
export const adjust = (off, ok, fast) => clamp(off + (ok ? (fast ? 35 : 20) : -60), -400, 300);

/** Lunghezza della variante da calcolare alla cieca (semimosse) in base al livello e alla serie corrente. */
export function calcPlies(mu, off = 0) {
  const x = mu + off;
  return x < 1000 ? 3 : x < 1450 ? 5 : x < 1800 ? 7 : 9;
}

/**
 * Sceglie un esercizio: il più vicino alla difficoltà voluta fra quelli non visti di recente,
 * con un po' di varietà (fra i 6 più vicini a caso).
 * @param {{id:string,d?:number}[]} list
 */
export function pick(list, target, seen, rnd = Math.random, avoid = new Set()) {
  if (!list || !list.length) return null;
  const recent = new Set((seen || []).slice(-1500));
  let pool = list.filter(x => !recent.has(x.id) && !avoid.has(x.id));
  if (pool.length < 6) pool = list.filter(x => !avoid.has(x.id));
  if (!pool.length) pool = list;
  const near = pool.map(x => ({ x, g: Math.abs((x.d || 1200) - target) })).sort((a, b) => a.g - b.g).slice(0, 6);
  return near[Math.floor(rnd() * near.length)].x;
}

/** Tempo atteso per un esercizio (ms). */
export function expectedFor(item) {
  const solver = Math.ceil((item.moves?.length || item.line?.length || 1) / 2);
  return expectedMs({ solverMoves: solver }) + (item.blind ? 20000 : 0);
}

/* ---------------- Resoconto ---------------- */

/**
 * @param {{k:string, ok:boolean, ms:number, topic:string}[]} res risultati della sessione
 * @param {number} mu0 livello a inizio sessione
 * @param {number} mu1 livello a fine sessione
 */
export function summary(res, mu0, mu1) {
  const by = {};
  for (const r of res) { const b = by[r.k] ||= { n: 0, ok: 0, ms: [] }; b.n++; if (r.ok) b.ok++; b.ms.push(r.ms); }
  const med = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : 0; };
  const blocks = Object.entries(by).map(([k, b]) => ({ k, n: b.n, ok: b.ok, acc: b.ok / b.n, ms: med(b.ms) }));
  const n = res.length, ok = res.filter(r => r.ok).length;
  const themes = {};
  for (const r of res) if (r.topic) { const t = themes[r.topic] ||= { n: 0, ok: 0 }; t.n++; if (r.ok) t.ok++; }
  const best = Object.entries(themes).filter(([, t]) => t.n >= 2).sort((a, b) => b[1].ok / b[1].n - a[1].ok / a[1].n || b[1].n - a[1].n)[0];
  const worst = Object.entries(themes).filter(([, t]) => t.n >= 2 && t.ok < t.n).sort((a, b) => a[1].ok / a[1].n - b[1].ok / b[1].n)[0];
  return { n, ok, acc: n ? ok / n : 0, ms: med(res.map(r => r.ms)), delta: Math.round(mu1 - mu0), blocks,
    best: best ? best[0] : null, worst: worst ? worst[0] : null };
}

/** Salva la sessione conclusa (anche se interrotta: ciò che è fatto resta). */
export function closeSession(st, s, now) {
  const rec = { t: now, min: s.min, n: s.sum.n, ok: s.sum.ok, mu0: Math.round(s.mu0), mu1: Math.round(st.mu), focus: s.focus || [], done: !!s.done,
    blocks: s.sum.blocks.map(b => ({ k: b.k, n: b.n, ok: b.ok })) };
  return { ...st, sessions: [...(st.sessions || []), rec].slice(-300) };
}

/* ---------------- Progressi ---------------- */

/** Giorni consecutivi di allenamento fino a oggi (o ieri: una pausa di un giorno non azzera nulla prima di stasera). */
export function streak(st, now) {
  let n = 0, t = now;
  if (!st.days[dayKey(t)]) t -= DAY;
  while (st.days[dayKey(t)]) { n++; t -= DAY; }
  return n;
}

/** Serie del livello giorno per giorno (ultimi `days` giorni con allenamento). */
export function muSeries(st, days = 60) {
  return Object.entries(st.days).sort(([a], [b]) => a < b ? -1 : 1).slice(-days).map(([k, v]) => ({ k, mu: v.mu, n: v.n, acc: v.n ? v.ok / v.n : 0 }));
}

/** Settimana corrente: esercizi, precisione, sessioni. */
export function weekStats(st, now) {
  const d0 = new Date(now); d0.setHours(0, 0, 0, 0); const start = d0.getTime() - ((d0.getDay() + 6) % 7) * DAY;
  const log = (st.log || []).filter(x => x.t >= start);
  const ses = (st.sessions || []).filter(x => x.t >= start);
  const ok = log.filter(x => x.ok).length;
  return { n: log.length, acc: log.length ? ok / log.length : 0, sessions: ses.length, min: Math.round(log.reduce((a, b) => a + Math.min(b.ms, 600000), 0) / 60000) };
}

/** Precisione per blocco/area sugli ultimi `days` giorni. */
export function areaStats(st, now, days = 30) {
  const from = now - days * DAY, out = {};
  for (const x of st.log || []) { if (x.t < from || !x.k) continue; const a = out[x.k] ||= { n: 0, ok: 0 }; a.n++; a.ok += x.ok; }
  return out;
}

/** Errori ripetuti: quanti esercizi sbagliati di nuovo al ripasso, sugli ultimi 30 giorni. */
export function repeatRate(st, now, days = 30) {
  const from = now - days * DAY, rv = (st.log || []).filter(x => x.t >= from && x.k === 'review');
  return rv.length ? rv.filter(x => !x.ok).length / rv.length : null;
}
