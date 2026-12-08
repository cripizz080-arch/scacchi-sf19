// Percorso a cinture, esami, obiettivo del giorno, serie di giorni e Scala contro Stockfish.
// Funzioni pure sullo stato dell'allenamento (oggetto salvato nel browser).

/** Le cinture: ognuna allena un gruppo di schemi e si conquista con un esame. */
export const BELTS = [
  { id: 'bianca', n: 'Cintura bianca', color: '#f2f2f2', focus: 'Fondamentali: matto in 1, catture gratis, pezzi da salvare', themes: ['mate1', 'hanging', 'defend'], need: 60 },
  { id: 'gialla', n: 'Cintura gialla', color: '#f7c631', focus: 'Doppi attacchi: forchette, inchiodature, infilate', themes: ['fork', 'pin', 'skewer'], need: 60 },
  { id: 'arancione', n: 'Cintura arancione', color: '#ffa459', focus: 'Matti e scoperte: matto in 2, matto sulla traversa, attacchi di scoperta', themes: ['mate2', 'backrank', 'discovered', 'doubleCheck'], need: 60 },
  { id: 'verde', n: 'Cintura verde', color: '#81b64c', focus: 'Calcolo: risolvi a memoria e combinazioni', themes: [], need: 30, blind: true },
  { id: 'blu', n: 'Cintura blu', color: '#5c8bb0', focus: 'Finali e partite: tutti i finali base e Stockfish 1200 battuto', themes: [], need: 6, endgames: true },
  { id: 'nera', n: 'Cintura nera', color: '#2b2a27', focus: 'Hai completato il percorso: continua ad allenarti per mantenere il livello', themes: [], need: 0 },
];

/** Esame: 15 esercizi, al massimo 2 errori, 30 secondi l'uno (gli schemi devono essere automatici). */
export const EXAM = { n: 15, maxErr: 2, sec: 30 };
export const DAILY_GOAL = 20;

export const beltIndex = s => Math.max(0, Math.min(BELTS.length - 1, s.belt || 0));

/** Avanzamento nella cintura attuale. */
export function beltProgress(s) {
  const b = BELTS[beltIndex(s)];
  let done = 0;
  if (b.themes.length) done = b.themes.reduce((a, t) => a + (s.th?.[t]?.ok || 0), 0) - (s.beltBase?.[b.id] || 0);
  else if (b.blind) done = (s.blindOk || 0) - (s.beltBase?.[b.id] || 0);
  else if (b.endgames) done = Object.keys(s.ends || {}).length + ((s.ladderBest || 0) >= 1200 ? 1 : 0);
  done = Math.max(0, done);
  return { belt: b, done: Math.min(done, b.need), need: b.need, ready: b.need > 0 && done >= b.need && !b.endgames, complete: b.endgames && done >= b.need };
}

/** Sceglie gli esercizi dell'esame, mescolando i temi della cintura (o puzzle ≥ 1000 per la verde). */
export function examSet(items, belt, seen, rng = Math.random) {
  let pool = belt.themes.length ? items.filter(p => belt.themes.includes(p.kind) || (p.themes || []).some(t => belt.themes.includes(t))) : items.filter(p => (p.rating || 0) >= 1000);
  const fresh = pool.filter(p => !seen.has(p.id));
  if (fresh.length >= EXAM.n) pool = fresh;
  const a = pool.slice();
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a.slice(0, EXAM.n);
}

/** Esito dell'esame e nuovo stato. */
export function finishExam(s, errors, passedOverride) {
  const passed = passedOverride ?? errors <= EXAM.maxErr;
  const out = { ...s, exams: [...(s.exams || []), { belt: BELTS[beltIndex(s)].id, errors, passed, at: Date.now() }] };
  if (passed && beltIndex(s) < BELTS.length - 1) {
    out.belt = beltIndex(s) + 1;
    const nb = BELTS[out.belt];
    // l'avanzamento della nuova cintura parte da zero
    out.beltBase = { ...(s.beltBase || {}), [nb.id]: nb.themes.length ? nb.themes.reduce((a, t) => a + (s.th?.[t]?.ok || 0), 0) : nb.blind ? (s.blindOk || 0) : 0 };
  }
  return { passed, s: out };
}

const dayKey = now => { const d = new Date(now); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Registra un esercizio fatto oggi (e il punteggio raggiunto). */
export function recordDay(s, now, rating) {
  const k = dayKey(now), d = { ...(s.days || {}) };
  d[k] = { n: (d[k]?.n || 0) + 1, r: rating };
  return { ...s, days: d };
}

/** Esercizi fatti oggi. */
export const todayCount = (s, now) => s.days?.[dayKey(now)]?.n || 0;

/** Giorni di fila con l'obiettivo raggiunto (oggi conta se già raggiunto; altrimenti si parte da ieri). */
export function streak(s, now, goal = DAILY_GOAL) {
  let n = 0, t = now;
  if ((s.days?.[dayKey(t)]?.n || 0) < goal) t -= 864e5;
  while ((s.days?.[dayKey(t)]?.n || 0) >= goal) { n++; t -= 864e5; }
  return n;
}

/** Punteggio a fine giornata, per il grafico della crescita (ultimi `days` giorni con attività). */
export function history(s, days = 30) {
  return Object.entries(s.days || {}).sort(([a], [b]) => a < b ? -1 : 1).slice(-days).map(([k, v]) => ({ day: k, r: v.r }));
}

/** Scala contro Stockfish: il prossimo gradino da battere. */
export const ladderLevel = s => Math.max(400, Math.min(3100, s.ladder || Math.round(((s.rating || 1000) + 50) / 100) * 100));
export const ladderWin = s => ({ ...s, ladder: Math.min(3100, ladderLevel(s) + 100), ladderBest: Math.max(s.ladderBest || 0, ladderLevel(s)) });
export { dayKey };

/* ---- Progressione per competenze (v3) ----
 * Ogni cintura richiede competenze misurate, non un numero di puzzle: per ogni competenza richiesta
 * il limite basso della stima (livello − incertezza) deve superare la soglia. Così una serie fortunata non basta.
 * Esame: solo esercizi mai visti, temi alternati, al massimo un errore per tema. Ogni 30 giorni una verifica di mantenimento. */
export const BELT_REQ = {
  bianca: { patterns: 650, threats: 600, defense: 600 },
  gialla: { tactics: 850, patterns: 850, threats: 750 },
  arancione: { tactics: 1000, patterns: 950, calculation: 850 },
  verde: { calculation: 1050, visualization: 1000, threats: 950 },
  blu: { endgame: 950, advantage: 1000, evaluation: 950 },
  nera: {},
};
const BELT_BASE = { bianca: 650, gialla: 800, arancione: 950, verde: 1050, blu: 1150, nera: 1300 };
/** Esercizi preparatori di ogni cintura (lezioni e abilità da allenare prima dell'esame). */
export const BELT_PREP = {
  bianca: ['lezioni: pezzi in presa, matto, contare gli scambi, cosa minaccia', 'Fondamentali', 'Cosa minaccia?', 'Occhio di falco'],
  gialla: ['lezioni: forchetta, inchiodatura, infilata', 'esercizi sui doppi attacchi', 'Conta gli scambi'],
  arancione: ['lezioni: scoperta, traversa, matto in 2', 'Calcola fino in fondo (livello base)', 'Visualizza la variante'],
  verde: ['Calcola fino in fondo (livello medio)', 'Visualizza la variante (6+ semimosse)', 'Calcolo a mente'],
  blu: ['Finali contro Stockfish', 'Converti il vantaggio', 'Valuta la posizione'],
  nera: [],
};

/** Obiettivo per competenza nella cintura attuale (serve alla sessione per decidere le priorità). */
export function beltTargets(beltId) {
  const base = BELT_BASE[beltId] ?? 900, req = BELT_REQ[beltId] || {};
  const out = {};
  for (const k of ['tactics', 'calculation', 'visualization', 'patterns', 'threats', 'defense', 'strategy', 'evaluation', 'advantage', 'endgame', 'opening', 'prophylaxis', 'candidates']) out[k] = req[k] ?? base - 100;
  return out;
}

/**
 * Prontezza per l'esame: ogni competenza richiesta con stima, limite basso e esito.
 * @param {object} model competenze (model.js) @param {(st)=>{mu,lo,hi,rd}} est funzione di stima con incertezza
 */
export function beltReadiness(model, beltId, est) {
  const req = BELT_REQ[beltId] || {};
  const rows = Object.entries(req).map(([skill, min]) => {
    const st = model?.[skill], e = est(st), low = e.mu - e.rd;
    return { skill, min, mu: e.mu, low: Math.round(low), n: st?.n || 0, ok: (st?.n || 0) >= 8 && low >= min };
  });
  return { rows, ready: rows.length > 0 && rows.every(r => r.ok), frac: rows.length ? rows.filter(r => r.ok).length / rows.length : 1 };
}

/** Esame con soli esercizi mai visti, temi alternati in modo bilanciato. */
export function examSetFresh(items, belt, seen, rng = Math.random) {
  const themeOf = p => belt.themes.find(t => p.kind === t || (p.themes || []).includes(t)) || 'altro';
  let pool = (belt.themes.length ? items.filter(p => themeOf(p) !== 'altro') : items.filter(p => (p.rating || 0) >= 1000)).filter(p => !seen.has(p.id));
  const groups = {};
  for (const p of pool) (groups[themeOf(p)] ??= []).push(p);
  for (const g of Object.values(groups)) for (let i = g.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [g[i], g[j]] = [g[j], g[i]]; }
  const keys = Object.keys(groups), out = [];
  for (let k = 0; out.length < EXAM.n && keys.some(t => groups[t].length); k++) { const g = groups[keys[k % keys.length]]; if (g.length) out.push({ ...g.pop(), examTheme: keys[k % keys.length] }); }
  return out;
}

/** Esito: al massimo 2 errori in tutto e al massimo 1 per tema (bisogna saper applicare ogni schema). */
export function examPassed(results) {
  const errors = results.filter(r => !r.ok).length, by = {};
  for (const r of results) { const b = by[r.theme] ??= { k: 0, n: 0 }; b.n++; if (!r.ok) b.k++; }
  return { passed: errors <= EXAM.maxErr && Object.values(by).every(b => b.k <= 1), errors, by };
}

/** Verifica di mantenimento: ogni 30 giorni dopo una cintura conquistata. */
export const RECHECK_DAYS = 30;
export function recheckDue(s, now) {
  const last = [...(s.exams || [])].reverse().find(e => e.passed);
  if (!last || beltIndex(s) === 0) return false;
  const lastCheck = Math.max(last.at || 0, s.recheckAt || 0);
  return now - lastCheck > RECHECK_DAYS * 864e5;
}
