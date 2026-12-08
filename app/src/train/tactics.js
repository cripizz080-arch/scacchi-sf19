// Sezione Tattica: pratica tattica intensiva.
// Principi: molto volume alla difficoltà giusta (riuscita circa 80%), ripetizione dilazionata degli esercizi sbagliati,
// priorità ai temi in cui sbagli di più, qualche esercizio sopra il livello, e il metodo Woodpecker
// (lo stesso set risolto in cicli sempre più veloci finché gli schemi diventano automatici).

export const TACTIC_NAMES = {
  mate1: 'Matto in 1', 'mate-n': 'Matto in più mosse', backrank: 'Matto sulla traversa', hanging: 'Pezzo indifeso', defend: 'Difesa dei pezzi',
  fork: 'Forchetta', double: 'Attacco doppio', 'pin-abs': 'Inchiodatura assoluta', 'pin-rel': 'Inchiodatura relativa', skewer: 'Infilata',
  discovered: 'Attacco di scoperta', 'disc-check': 'Scacco di scoperta', 'double-check': 'Scacco doppio', deflection: 'Deviazione',
  removal: 'Eliminazione del difensore', attraction: 'Attrazione', demolition: 'Demolizione dell’arrocco', interference: 'Interferenza',
  sacrifice: 'Sacrificio', combination: 'Combinazione',
  overload: 'Sovraccarico', intermezzo: 'Mossa intermedia', clearance: 'Sgombero', xray: 'Attacco ai raggi X',
};

/** Aggiorna le statistiche di un tema: prove, giuste al primo colpo, tempo medio delle giuste. */
export function topicUpdate(st, ok, ms) {
  const s = { n: 0, ok: 0, ms: null, last: 0, ...(st || {}) };
  s.n++; if (ok) { s.ok++; if (ms) s.ms = s.ms == null ? ms : Math.round(0.8 * s.ms + 0.2 * ms); }
  s.recent = [...(s.recent || []), ok ? 1 : 0].slice(-15);
  return s;
}

/**
 * Debolezza di un tema (più alta = più utile allenarlo): errori recenti con correzione di Laplace,
 * più un piccolo premio per i temi poco provati (bisogna misurarli).
 */
export function weakness(st) {
  if (!st || !st.n) return 0.55;
  const r = st.recent?.length ? st.recent : [];
  const k = r.length ? r.filter(x => x).length : st.ok, n = r.length || st.n;
  return 1 - (k + 1) / (n + 2) + (st.n < 5 ? 0.1 : 0);
}

/** Ordine didattico: dai fondamentali ai motivi avanzati (decide fra i temi non ancora misurati). */
export const BASIC_ORDER = ['mate1', 'hanging', 'defend', 'fork', 'double', 'pin-abs', 'pin-rel', 'backrank', 'skewer', 'discovered', 'mate-n',
  'removal', 'deflection', 'disc-check', 'double-check', 'sacrifice', 'combination', 'attraction', 'demolition', 'interference', 'overload', 'xray', 'clearance', 'intermezzo'];
const rank = t => { const i = BASIC_ORDER.indexOf(t); return i < 0 ? BASIC_ORDER.length : i; };
/** Temi ordinati dal più debole; i temi mai provati seguono l'ordine didattico (prima i fondamentali). */
export function weakTopics(tstat, available) {
  return available.map(t => { const n = tstat?.[t]?.n || 0; return { t, n, w: weakness(tstat?.[t]) + (n < 3 ? 0.12 * (1 - rank(t) / BASIC_ORDER.length) : 0) }; })
    .sort((a, b) => b.w - a.w || rank(a.t) - rank(b.t));
}

/**
 * Sessione tattica: ripassi in scadenza, temi deboli (molto volume), esercizi sopra il livello, una variante da calcolare.
 * @param {{minutes:number, due:number, topics:string[], tstat:object, mu:number}} c
 * @returns {{type:string, topic?:string, target:number, why:string}[]}
 */
export function tacticPlan(c) {
  const n = Math.max(6, Math.round(c.minutes / 1.4));
  const out = [];
  const nRev = Math.min(c.due || 0, Math.round(n * 0.3));
  for (let i = 0; i < nRev; i++) out.push({ type: 'review', target: c.mu, why: 'Ripasso: un esercizio che avevi sbagliato o risolto a fatica' });
  const weak = weakTopics(c.tstat, c.topics).slice(0, 3);
  const nWeak = Math.round(n * 0.5), nStretch = Math.max(1, Math.round(n * 0.12));
  for (let i = 0; i < nWeak && weak.length; i++) {
    const w = weak[i % weak.length], st = c.tstat?.[w.t];
    out.push({ type: 'tactic', topic: w.t, target: Math.round(c.mu - 200), why: `${TACTIC_NAMES[w.t] || w.t}: ${st?.n ? `${Math.round(st.ok / st.n * 100)}% giuste su ${st.n}` : 'ancora da provare'}, è fra i tuoi temi più deboli` });
  }
  for (let i = 0; i < nStretch; i++) out.push({ type: 'tacmix', target: Math.round(c.mu + 50), why: 'Sopra il tuo livello: qui si allarga il limite' });
  if (c.minutes >= 15) out.push({ type: 'line', target: c.mu, why: 'Combinazione da calcolare tutta sul diagramma fermo, prima di muovere' });
  while (out.length < n) out.push({ type: 'tacmix', target: Math.round(c.mu - 150), why: 'Temi misti, alla difficoltà in cui risolvi circa 4 volte su 5' });
  // intercalati: mai due esercizi dello stesso tema di fila quando si può evitare
  const res = [], rest = out.slice(0, Math.max(n, out.length));
  while (rest.length) { const last = res[res.length - 1]; let j = rest.findIndex(x => (x.topic || x.type) !== (last?.topic || last?.type)); if (j < 0) j = 0; res.push(rest.splice(j, 1)[0]); }
  return res;
}

/**
 * Set del metodo Woodpecker: `size` esercizi intorno al livello, con i temi alternati.
 * @param {{id:string, d:number, topics:string[]}[]} pool
 */
export function woodpeckerSet(pool, size, mu, rnd = Math.random) {
  const near = pool.filter(x => Math.abs((x.d || 900) - (mu - 100)) <= 250);
  const src = near.length >= size ? near : pool.slice().sort((a, b) => Math.abs((a.d || 900) - mu) - Math.abs((b.d || 900) - mu)).slice(0, Math.max(size * 2, size));
  const by = {};
  for (const x of src.slice().sort(() => rnd() - 0.5)) (by[x.topics?.[0] || 'altro'] ??= []).push(x);
  const keys = Object.keys(by), out = [], used = new Set();
  for (let k = 0; out.length < size && keys.some(t => by[t].length); k++) { const x = by[keys[k % keys.length]].pop(); if (x && !used.has(x.id)) { used.add(x.id); out.push(x); } }
  return out;
}

/** Riepilogo di un ciclo Woodpecker e confronto con il precedente. */
export function cycleSummary(results, prev) {
  const n = results.length, ok = results.filter(r => r.ok).length, ms = results.reduce((a, r) => a + (r.ms || 0), 0);
  const s = { n, ok, acc: n ? ok / n : 0, ms, avg: n ? ms / n : 0 };
  if (prev) { s.dAcc = s.acc - prev.acc; s.speedup = prev.avg ? prev.avg / Math.max(1, s.avg) : null; }
  // consiglio: dopo un ciclo quasi perfetto e veloce, set nuovo e più difficile
  s.advice = s.acc >= 0.9 && (!prev || s.avg <= prev.avg * 0.8) ? 'harder' : s.acc < 0.7 ? 'repeat-slow' : 'repeat';
  return s;
}

/** Teoria minima: l'idea e il segnale da cercare, in due righe. */
export const TACTIC_THEORY = {
  mate1: ['Cerca ogni scacco: uno di questi può essere matto.', 'Segnale: re senza case di fuga.'],
  'mate-n': ['Scacchi forzati uno dopo l’altro, finché il re non ha più case.', 'Segnale: re esposto e pochi difensori.'],
  backrank: ['Il re chiuso dai suoi pedoni muore sull’ultima traversa.', 'Segnale: traversa difesa da un solo pezzo.'],
  hanging: ['Un pezzo senza difesa si prende gratis.', 'Segnale: conta i difensori di ogni pezzo avversario.'],
  defend: ['Prima di attaccare, metti al sicuro il pezzo attaccato.', 'Segnale: un tuo pezzo è attaccato più di quanto è difeso.'],
  fork: ['Un pezzo attacca due bersagli: se ne salva uno solo.', 'Segnale: re, donna o pezzi indifesi a “salto di cavallo”.'],
  double: ['Donna, torre o alfiere creano due minacce con una mossa.', 'Segnale: due pezzi avversari indifesi.'],
  'pin-abs': ['Il pezzo davanti al re non può muoversi.', 'Segnale: re e pezzo sulla stessa linea di un tuo pezzo lungo.'],
  'pin-rel': ['Il pezzo davanti alla donna o alla torre si muove solo perdendo materiale.', 'Segnale: due pezzi avversari allineati.'],
  skewer: ['Attacchi il pezzo grosso: si sposta e prendi quello dietro.', 'Segnale: re o donna davanti a un altro pezzo, sulla stessa linea.'],
  discovered: ['Sposti un pezzo e scopri l’attacco di quello dietro: due minacce.', 'Segnale: un tuo pezzo davanti a un tuo pezzo lungo.'],
  'disc-check': ['Lo scacco lo dà il pezzo dietro: quello che si muove è libero di prendere.', 'Segnale: un tuo pezzo fra il tuo pezzo lungo e il re.'],
  'double-check': ['Due scacchi insieme: l’unica difesa è muovere il re.', 'Segnale: scacco di scoperta in cui anche il pezzo mosso dà scacco.'],
  deflection: ['Costringi un difensore ad andare via, poi colpisci ciò che difendeva.', 'Segnale: un pezzo che difende due cose.'],
  removal: ['Cattura il difensore, poi prendi ciò che difendeva.', 'Segnale: un bersaglio difeso da un solo pezzo.'],
  attraction: ['Sacrifichi per attirare il re (o la donna) su una casa fatale.', 'Segnale: dopo la presa, uno scacco o una forchetta.'],
  demolition: ['Sacrifichi un pezzo sui pedoni dell’arrocco per esporre il re.', 'Segnale: più tuoi pezzi vicino al re che suoi difensori.'],
  interference: ['Ti metti in mezzo alla linea con cui un pezzo avversario difende.', 'Segnale: una difesa a distanza lungo una linea.'],
  overload: ['Un pezzo difende due cose: costringilo a occuparsi di una e prendi l’altra.', 'Segnale: lo stesso difensore protegge due pezzi o due case.'],
  intermezzo: ['Prima di riprendere o rispondere, una mossa più forte: scacco o minaccia che cambia i conti.', 'Segnale: la mossa “ovvia” non è l’unica possibile.'],
  clearance: ['Liberi una casa o una linea, spesso con tempo, per un tuo pezzo più forte.', 'Segnale: un tuo pezzo ostruisce la strada di un altro.'],
  xray: ['Un pezzo agisce attraverso un altro lungo la stessa linea: dopo il cambio la linea si apre.', 'Segnale: due pezzi lunghi allineati dietro a un bersaglio.'],
  sacrifice: ['Cedi materiale per ottenere di più in poche mosse.', 'Segnale: calcola la difesa migliore prima di sacrificare.'],
  combination: ['Più colpi in sequenza forzata.', 'Segnale: scacchi e catture che si concatenano.'],
};

/** Punti esperienza: di più per esercizi difficili risolti senza aiuti; qualcosa anche per l'errore (si impara). */
export function xpFor(d, ok, help) {
  if (!ok) return 1;
  const base = Math.max(5, Math.round((d || 900) / 100));
  return help ? Math.ceil(base / 2) : base;
}
/** Livello dai punti: ogni livello richiede un po' più del precedente. */
export function levelOf(xp) {
  let lv = 1, need = 100, acc = 0;
  while (xp >= acc + need) { acc += need; lv++; need = Math.round(need * 1.15); }
  return { lv, into: xp - acc, need };
}
/** Padronanza di un tema (0–3 stelle): servono prove, precisione recente e, per la terza, velocità. */
export function stars(st) {
  if (!st || st.n < 8) return 0;
  const r = st.recent?.length ? st.recent.filter(x => x).length / st.recent.length : st.ok / st.n;
  if (st.n >= 30 && r >= 0.85 && st.ms && st.ms <= 30000) return 3;
  if (st.n >= 18 && r >= 0.75) return 2;
  return r >= 0.6 ? 1 : 0;
}
/**
 * Missioni del giorno, brevi e concrete.
 * @param {{today:number, goal:number, tacToday:boolean, due:number, wpToday:number}} c
 */
export function missions(c) {
  const third = c.due > 0 ? { id: 'rev', n: `Ripassa gli errori in scadenza (${c.due})`, done: false, prog: 0, of: c.due }
    : { id: 'wp', n: '10 esercizi Woodpecker', done: c.wpToday >= 10, prog: Math.min(c.wpToday, 10), of: 10 };
  if (c.intGoal) return [
    { id: 'int', n: `${c.intGoal} puzzle in Intensivo`, done: (c.intToday || 0) >= c.intGoal, prog: Math.min(c.intToday || 0, c.intGoal), of: c.intGoal },
    { id: 'tac', n: 'Completa una Tattica di oggi', done: !!c.tacToday, prog: c.tacToday ? 1 : 0, of: 1 },
    third,
  ];
  return [
    { id: 'goal', n: `${c.goal} esercizi oggi`, done: c.today >= c.goal, prog: Math.min(c.today, c.goal), of: c.goal },
    { id: 'tac', n: 'Completa una Tattica di oggi', done: !!c.tacToday, prog: c.tacToday ? 1 : 0, of: 1 },
    third,
  ];
}

/* ===== Allenamento intensivo =====
 * Flusso continuo di puzzle su tutti i temi.
 * - Difficoltà a scala: +6/+12/+18 se giusto (più veloce, più sale), -68 se sbagliato.
 *   All'equilibrio si risolve circa l'85% (68/(68+12)), la quota indicata da Wilson et al. 2019.
 * - Un puzzle sbagliato torna dopo 3 puzzle; se lo risbagli, dopo altri 6 (al massimo due ritorni).
 * - Temi: 60% dai 5 più deboli, 40% da tutti, mai lo stesso tema due volte di fila.
 */
export const INT_UP = { fast: 18, mid: 12, slow: 6 }, INT_DOWN = 68, INT_MIN = 400, INT_MAX = 2600;
export function intStep(t, ok, ms) {
  const up = ms != null && ms < 15000 ? INT_UP.fast : ms != null && ms < 45000 ? INT_UP.mid : INT_UP.slow;
  return Math.max(INT_MIN, Math.min(INT_MAX, Math.round(t + (ok ? up : -INT_DOWN))));
}
export function intRetry(queue, it, n, tries) {
  if (tries >= 2) return queue;
  return [...queue, { it, due: n + (tries ? 6 : 3), tries: tries + 1 }];
}
export function intTakeRetry(queue, n) {
  const i = queue.findIndex(x => x.due <= n);
  if (i < 0) return { item: null, queue };
  return { item: queue[i], queue: queue.filter((_, k) => k !== i) };
}
export function intPickTopic(weak, topics, last, rnd = Math.random) {
  const base = rnd() < 0.6 && weak.length ? weak.slice(0, 5) : topics;
  const pool = base.length > 1 ? base.filter(t => t !== last) : base;
  return pool[Math.floor(rnd() * pool.length)] || topics[0];
}

/* ===== Motivazione: fuoco quotidiano, combo, forziere, trofei ===== */
/** Moltiplicatore dei punti per le serie di risposte giuste nell'intensivo. */
export function comboMult(run) { return run >= 20 ? 3 : run >= 10 ? 2 : run >= 5 ? 1.5 : 1; }

const dayNum = k => Math.round(Date.parse(k + 'T12:00:00Z') / 864e5);
/**
 * Fuoco: giorni consecutivi con almeno il minimo del giorno.
 * Uno scudo salva un giorno saltato; se ne guadagna uno ogni 7 giorni di fila (massimo 2).
 * @returns {{n:number,last:string|null,freezes:number,best:number,used?:boolean,gained?:boolean}}
 */
export function fireUpdate(f, today) {
  f = { n: 0, last: null, freezes: 0, best: 0, ...(f || {}) };
  if (f.last === today) return f;
  const gap = f.last ? dayNum(today) - dayNum(f.last) : null;
  let n, freezes = f.freezes, used = false;
  if (gap === 1) n = f.n + 1;
  else if (gap != null && gap > 1 && gap - 1 <= freezes) { freezes -= gap - 1; n = f.n + 1; used = true; }
  else n = 1;
  const lost = n === 1 && gap === 2 && f.n >= 2 ? f.n : 0;
  const gained = n % 7 === 0 && freezes < 2;
  if (gained) freezes++;
  return { n, last: today, freezes, best: Math.max(f.best, n), used, gained, lost, lostOn: lost ? today : null };
}
/** Stato del fuoco visto oggi: acceso, da salvare oggi, salvabile con uno scudo, spento. */
export function fireState(f, today) {
  if (!f?.last) return { n: 0, state: 'off' };
  const gap = dayNum(today) - dayNum(f.last);
  if (gap === 0) return { n: f.n, state: 'lit' };
  if (gap === 1) return { n: f.n, state: 'todo' };
  if (gap - 1 <= (f.freezes || 0)) return { n: f.n, state: 'shield' };
  return { n: 0, state: 'off' };
}
/** Forziere del programma completato: premio a sorpresa. */
export function chestRoll(rnd = Math.random, freezes = 0) {
  const r = rnd();
  if (r < 0.15) return { kind: 'boost', min: 15, text: 'Punti doppi per 15 minuti' };
  if (r < 0.40 && freezes < 2) return { kind: 'shield', text: 'Uno scudo per il fuoco' };
  const xp = 50 + Math.floor(rnd() * 11) * 10;
  return { kind: 'xp', xp, text: `+${xp} punti` };
}
/** Trofei: ognuno ha una condizione sui dati salvati. */
export const ACHIEVEMENTS = [
  { id: 'p100', n: 'Primi 100', d: '100 puzzle nell’intensivo', f: s => (s.intTotal || 0) >= 100 },
  { id: 'p1000', n: 'Mille', d: '1.000 puzzle nell’intensivo', f: s => (s.intTotal || 0) >= 1000 },
  { id: 'p5000', n: 'Macchina tattica', d: '5.000 puzzle nell’intensivo', f: s => (s.intTotal || 0) >= 5000 },
  { id: 'run10', n: 'Dieci di fila', d: '10 giusti di fila nell’intensivo', f: s => (s.intBest || 0) >= 10 },
  { id: 'run25', n: 'Inarrestabile', d: '25 giusti di fila nell’intensivo', f: s => (s.intBest || 0) >= 25 },
  { id: 'surv10', n: 'Sopravvissuto', d: '10 nella Sopravvivenza', f: s => (s.streakBest || 0) >= 10 },
  { id: 'surv25', n: 'Nervi d’acciaio', d: '25 nella Sopravvivenza', f: s => (s.streakBest || 0) >= 25 },
  { id: 'rush15', n: 'Fulmine', d: '15 nella Sfida a tempo', f: s => (s.rushBest || 0) >= 15 },
  { id: 'rush30', n: 'Tempesta', d: '30 nella Sfida a tempo', f: s => (s.rushBest || 0) >= 30 },
  { id: 'fire3', n: 'Si accende', d: '3 giorni di fuoco', f: s => (s.fire?.best || 0) >= 3 },
  { id: 'fire7', n: 'Una settimana', d: '7 giorni di fuoco', f: s => (s.fire?.best || 0) >= 7 },
  { id: 'fire30', n: 'Un mese', d: '30 giorni di fuoco', f: s => (s.fire?.best || 0) >= 30 },
  { id: 'fire100', n: 'Cento giorni', d: '100 giorni di fuoco', f: s => (s.fire?.best || 0) >= 100 },
  { id: 'prog1', n: 'Giornata piena', d: 'Completa il programma di oggi', f: s => (s.progDone || 0) >= 1 },
  { id: 'prog10', n: 'Disciplina', d: 'Completa il programma 10 volte', f: s => (s.progDone || 0) >= 10 },
  { id: 'star1', n: 'Prima stella', d: 'Una stella in un tema', f: s => Object.values(s.tstat || {}).some(t => stars(t) >= 1) },
  { id: 'star3', n: 'Maestro di un tema', d: 'Tre stelle in un tema', f: s => Object.values(s.tstat || {}).some(t => stars(t) >= 3) },
  { id: 'allstar', n: 'Completo', d: 'Almeno una stella in 15 temi', f: s => Object.values(s.tstat || {}).filter(t => stars(t) >= 1).length >= 15 },
  { id: 'lv10', n: 'Livello 10', d: 'Raggiungi il livello 10', f: s => levelOf(s.xp || 0).lv >= 10 },
  { id: 'lv25', n: 'Livello 25', d: 'Raggiungi il livello 25', f: s => levelOf(s.xp || 0).lv >= 25 },
  { id: 'wp1', n: 'Picchio', d: 'Completa un ciclo Woodpecker', f: s => (s.wp?.cycles?.length || 0) >= 1 },
  { id: 'week', n: 'Meglio di prima', d: 'Supera i punti della settimana precedente', f: s => !!s.weekWin },
];
export function newAchievements(s) { const have = s.ach || {}; return ACHIEVEMENTS.filter(a => !have[a.id] && a.f(s)).map(a => a.id); }
/** Punti della settimana (da lunedì) e della settimana precedente. */
export function weekXp(xpDay, today) {
  const d = new Date(today + 'T12:00:00Z'), wd = (d.getUTCDay() + 6) % 7, start = dayNum(today) - wd;
  let cur = 0, prev = 0;
  for (const [k, v] of Object.entries(xpDay || {})) { const n = dayNum(k); if (n >= start && n <= start + 6) cur += v; else if (n >= start - 7 && n < start) prev += v; }
  return { cur, prev };
}
/** Stanchezza: sugli ultimi 10 puzzle meno del 60% giusti, dopo almeno 20. */
export function tired(hist) { if (hist.length < 20) return false; const l = hist.slice(-10); return l.filter(Boolean).length / l.length < 0.6; }

/* ===== Missioni del giorno, lega contro te stesso, riparazione del fuoco ===== */
export const QUESTS = [
  { id: 'ok30', n: 'Risolvi 30 puzzle', k: 'ok', of: 30, xp: 40 },
  { id: 'ok60', n: 'Risolvi 60 puzzle', k: 'ok', of: 60, xp: 80 },
  { id: 'run8', n: '8 giusti di fila', k: 'run', of: 8, xp: 40 },
  { id: 'run15', n: '15 giusti di fila', k: 'run', of: 15, xp: 80 },
  { id: 'surv6', n: 'Arriva a 6 nella Sopravvivenza', k: 'surv', of: 6, xp: 50 },
  { id: 'rush10', n: 'Fai 10 nella Sfida a tempo', k: 'rush', of: 10, xp: 50 },
  { id: 'thr5', n: '5 posizioni di Controllo minacce', k: 'thr', of: 5, xp: 40 },
  { id: 'rev5', n: 'Rifai giusti 5 errori vecchi', k: 'rev', of: 5, xp: 50 },
  { id: 'acc', n: 'Almeno 85% su 25 puzzle', k: 'acc', of: 1, xp: 60 },
  { id: 'fast10', n: '10 puzzle giusti in meno di 20 secondi', k: 'fast', of: 10, xp: 50 },
];
const hashStr = t => { let h = 2166136261; for (const c of t) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Tre missioni diverse per giorno, sempre le stesse per la stessa data, mai due dello stesso tipo. */
export function dailyQuests(day) {
  let h = hashStr(day); const out = [], kinds = new Set();
  for (let i = 0; out.length < 3 && i < 50; i++) { h = Math.imul(h ^ (h >>> 13), 1274126177) >>> 0; const q = QUESTS[h % QUESTS.length]; if (!kinds.has(q.k)) { kinds.add(q.k); out.push(q); } }
  return out;
}
export function questValue(q, d) { d = d || {}; if (q.k === 'acc') return (d.n || 0) >= 25 && d.ok / d.n >= 0.85 ? 1 : 0; return Math.min(d[q.k] || 0, q.of); }

export const LEAGUES = ['Bronzo', 'Argento', 'Oro', 'Zaffiro', 'Rubino', 'Smeraldo', 'Ametista', 'Diamante'];
const weekStart = k => { const d = new Date(k + 'T12:00:00Z'); return dayNum(k) - (d.getUTCDay() + 6) % 7; };
const sumDays = (xpDay, from, to) => { let t = 0; for (const [k, v] of Object.entries(xpDay || {})) { const n = dayNum(k); if (n >= from && n <= to) t += v; } return t; };
/** Classifica della settimana contro te stesso nelle 4 settimane prima, allo stesso giorno della settimana. */
export function ghostRank(xpDay, today) {
  const st = weekStart(today), off = dayNum(today) - st;
  const rows = [{ w: 0, xp: sumDays(xpDay, st, st + off) }];
  for (let w = 1; w <= 4; w++) rows.push({ w, xp: sumDays(xpDay, st - 7 * w, st - 7 * w + off) });
  rows.sort((a, b) => b.xp - a.xp || a.w - b.w);
  return { rank: rows.findIndex(r => r.w === 0) + 1, rows };
}
/** A settimana nuova valuta quella finita: primo = sali, ultimo (con fantasmi che avevano punti) = scendi. */
export function leagueUpdate(lg, xpDay, today) {
  lg = { tier: 0, week: null, ...(lg || {}) }; const st = weekStart(today);
  if (lg.week == null) return { ...lg, week: st, moved: 0 };
  if (lg.week >= st) return { ...lg, moved: 0 };
  const ws = lg.week, mine = sumDays(xpDay, ws, ws + 6), ghosts = [1, 2, 3, 4].map(w => sumDays(xpDay, ws - 7 * w, ws - 7 * w + 6));
  let moved = 0;
  if (mine > 0 && ghosts.every(g => mine > g)) moved = 1;
  else if (ghosts.some(g => g > 0) && ghosts.every(g => mine < g)) moved = -1;
  if (st - ws > 7 && moved === 1) moved = 0;   // settimane intere saltate: niente promozione
  const tier = Math.max(0, Math.min(LEAGUES.length - 1, lg.tier + moved));
  return { tier, week: st, moved: tier - lg.tier, last: { mine, ghosts } };
}
/** Fuoco perso per un solo giorno saltato: il giorno dopo, facendo il doppio del minimo, torna com'era. */
export function fireRepair(f, today, count, min) {
  if (!f?.lost || f.last !== today || f.lostOn !== today || count < 2 * min) return null;
  const n = f.lost + f.n; return { ...f, n, best: Math.max(f.best || 0, n), lost: 0, lostOn: null };
}
/** Colori della scacchiera sbloccati con il livello. */
export const BOARD_THEMES = [
  { id: 'notte', n: 'Notte', lv: 5, l: '#a7b0c0', d: '#4b5568' },
  { id: 'viola', n: 'Viola', lv: 10, l: '#e6dcf0', d: '#8a6fae' },
  { id: 'ghiaccio', n: 'Ghiaccio', lv: 15, l: '#e8f3f8', d: '#6fa3bf' },
  { id: 'rubino', n: 'Rubino', lv: 20, l: '#f3dede', d: '#a8485a' },
  { id: 'smeraldo', n: 'Smeraldo', lv: 25, l: '#dff0e4', d: '#2f8a5b' },
  { id: 'oro', n: 'Oro', lv: 30, l: '#f6e7b4', d: '#b8912f' },
];
