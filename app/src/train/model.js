// Profilo scacchistico multidimensionale: 13 competenze stimate separatamente, ognuna con incertezza.
// Stima per competenza: modello Glicko semplificato (livello mu e deviazione rd sulla scala dei puzzle).
// Ogni esercizio aggiorna le competenze che allena, con un peso; la difficoltà dell'esercizio è il "rivale".
// Le risposte a scelta multipla sono corrette per il caso (con 2 opzioni metà delle risposte giuste è fortuna).
// Lo stato "acquisita" richiede prove ripetute, in giorni diversi, con limite inferiore di Wilson e una verifica superata.

export const SKILLS = [
  { id: 'tactics', n: 'Tattica' },
  { id: 'calculation', n: 'Calcolo delle varianti' },
  { id: 'visualization', n: 'Visualizzazione' },
  { id: 'patterns', n: 'Riconoscimento degli schemi' },
  { id: 'threats', n: 'Individuazione delle minacce' },
  { id: 'defense', n: 'Difesa' },
  { id: 'strategy', n: 'Strategia' },
  { id: 'evaluation', n: 'Valutazione delle posizioni' },
  { id: 'advantage', n: 'Gestione del vantaggio' },
  { id: 'endgame', n: 'Finali' },
  { id: 'opening', n: 'Aperture' },
  { id: 'prophylaxis', n: 'Profilassi' },
  { id: 'candidates', n: 'Mosse candidate' },
];
export const SKILL_NAME = Object.fromEntries(SKILLS.map(s => [s.id, s.n]));

const KIND_SKILLS = {
  mate1: { patterns: 1, tactics: 0.5 }, mate2: { patterns: 0.8, tactics: 0.6, calculation: 0.5 }, backrank: { patterns: 1, tactics: 0.5 },
  fork: { tactics: 1, patterns: 0.7 }, pin: { tactics: 1, patterns: 0.7 }, skewer: { tactics: 1, patterns: 0.7 },
  discovered: { tactics: 1, patterns: 0.6, calculation: 0.3 }, doubleCheck: { tactics: 1, patterns: 0.6 },
  free: { threats: 0.6, tactics: 0.5, patterns: 0.4 }, save: { defense: 1, threats: 0.6 },
};
const TASK_SKILLS = {
  threat: { threats: 1, prophylaxis: 0.7, defense: 0.4 }, exchange: { calculation: 0.6, tactics: 0.4 }, hawk: { threats: 0.8, tactics: 0.5 },
  calc: { visualization: 1, calculation: 0.5 }, line: { calculation: 1, visualization: 0.5 }, vis: { visualization: 1 },
  pick: { calculation: 0.6, evaluation: 0.6 }, eval: { evaluation: 1, strategy: 0.4 }, cands: { candidates: 1, strategy: 0.3 },
  recall: { visualization: 0.6, patterns: 0.6 }, convert: { advantage: 1, endgame: 0.4 }, endgame: { endgame: 1 },
  guess: { strategy: 0.6, candidates: 0.5, opening: 0.4 }, think: { candidates: 0.8, calculation: 0.8, evaluation: 0.6 },
  gthreat: { threats: 1, prophylaxis: 0.6 }, replay: { defense: 0.6, advantage: 0.6 },
  struct: { strategy: 1, evaluation: 0.5 }, mental: { visualization: 1, patterns: 0.3 }, opening: { opening: 1 }, strat: { strategy: 1, candidates: 0.4 }, rep: { opening: 1 }, lab: { candidates: 0.6, calculation: 0.6, threats: 0.5, evaluation: 0.5 },
};
const THEME_SKILLS = { mate: { patterns: 0.8, tactics: 0.6 }, fork: KIND_SKILLS.fork, hanging: KIND_SKILLS.free, defend: KIND_SKILLS.save, long: { calculation: 0.8, tactics: 0.6 }, check: { tactics: 0.6 }, pin: KIND_SKILLS.pin, skewer: KIND_SKILLS.skewer, discovered: KIND_SKILLS.discovered };

/** Competenze allenate da un esercizio, con peso 0–1. ex: {task?, kind?, themes?, cause?} */
export function skillsOf(ex) {
  if (ex.task && TASK_SKILLS[ex.task]) return TASK_SKILLS[ex.task];
  if (ex.kind && KIND_SKILLS[ex.kind]) return KIND_SKILLS[ex.kind];
  if (ex.cause && CAUSE_SKILLS[ex.cause]) return CAUSE_SKILLS[ex.cause];
  const out = {};
  for (const t of ex.themes || []) for (const [k, w] of Object.entries(THEME_SKILLS[t] || {})) out[k] = Math.max(out[k] || 0, w);
  return Object.keys(out).length ? out : { tactics: 1, patterns: 0.5 };
}

/** Cause degli errori in partita -> competenze coinvolte (vedi review/errtype.js). */
export const CAUSE_SKILLS = {
  tattico: { tactics: 1, patterns: 0.7 }, calcolo: { calculation: 1, visualization: 0.4 }, minaccia: { threats: 1, prophylaxis: 0.6 },
  difensivo: { defense: 1, threats: 0.4 }, strategico: { strategy: 1, evaluation: 0.4 }, candidate: { candidates: 1, calculation: 0.3 },
  valutazione: { evaluation: 1, strategy: 0.4 }, finale: { endgame: 1, advantage: 0.4 }, apertura: { opening: 1, strategy: 0.3 },
};

const Q = Math.LN10 / 400, ITEM_RD = 120, C_DAY = 12;
export function newSkill() { return { mu: 1000, rd: 350, n: 0, ok: 0, tMs: null, recent: [], last: 0, days: [], solvedD: [], errs: {}, lastVerify: 0, verifyOk: null, acquired: false }; }
const gfun = rd => 1 / Math.sqrt(1 + 3 * Q * Q * rd * rd / (Math.PI * Math.PI));

/** Incertezza che cresce con l'inattività (le competenze non usate diventano meno certe). */
export function rdNow(st, now) {
  if (!st.last) return st.rd;
  const d = Math.max(0, (now - st.last) / 864e5);
  return Math.min(350, Math.sqrt(st.rd * st.rd + C_DAY * C_DAY * d));
}

/**
 * Aggiorna una competenza con un risultato.
 * @param {object} st stato della competenza
 * @param {{score:number, d:number, w?:number, chance?:number, ms?:number, now:number, motif?:string, verify?:boolean}} r
 *   score 0..1 (1 = giusto senza aiuti), d = difficoltà dell'esercizio, w = peso della competenza nell'esercizio,
 *   chance = probabilità di indovinare a caso (scelta multipla)
 */
export function updateSkill(st, r) {
  const s = { ...newSkill(), ...st };
  const w = r.w ?? 1, ch = r.chance || 0;
  const rd0 = rdNow(s, r.now), g = gfun(ITEM_RD);
  const E0 = 1 / (1 + Math.pow(10, -g * (s.mu - r.d) / 400));
  const E = ch + (1 - ch) * E0;                                  // chi tira a caso indovina comunque con probabilità ch
  const dsq = 1 / (Q * Q * g * g * E0 * (1 - E0) * (1 - ch) * (1 - ch) + 1e-9);
  const denom = 1 / (rd0 * rd0) + 1 / dsq;
  s.mu = s.mu + w * (Q / denom) * g * (1 - ch) * (r.score - E);
  const rdNew = Math.sqrt(1 / denom);
  s.rd = Math.max(45, rd0 - w * (rd0 - rdNew));
  s.n++; if (r.score >= 0.75) s.ok++;
  s.recent = [...s.recent, Math.round((ch ? Math.max(0, (r.score - ch) / (1 - ch)) : r.score) * 100) / 100].slice(-12);
  if (r.ms) s.tMs = s.tMs == null ? r.ms : Math.round(0.8 * s.tMs + 0.2 * r.ms);
  const day = Math.floor(r.now / 864e5); if (!s.days.includes(day)) s.days = [...s.days, day].slice(-30);
  if (r.score >= 0.75 && !ch) s.solvedD = [...s.solvedD, r.d].slice(-20);
  if (r.score < 0.5 && r.motif) s.errs = { ...s.errs, [r.motif]: (s.errs[r.motif] || 0) + 1 };
  if (r.verify) { s.lastVerify = r.now; s.verifyOk = r.score >= 0.75; }
  s.last = r.now;
  const stt = status(s, r.now); if (stt === 'acquisita') s.acquired = true;
  return s;
}

/** Limite inferiore di Wilson (95% unilaterale circa con z = 1.64). */
export function wilsonLow(k, n, z = 1.64) {
  if (!n) return 0; const p = k / n, z2 = z * z;
  return (p + z2 / (2 * n) - z * Math.sqrt(p * (1 - p) / n + z2 / (4 * n * n))) / (1 + z2 / n);
}
/** Stabilità delle prestazioni 0–1: 1 = risultati costanti nelle ultime prove. */
export function stability(st) {
  const r = (st.recent || []).slice(-10); if (r.length < 4) return null;
  const m = r.reduce((a, b) => a + b, 0) / r.length, v = r.reduce((a, b) => a + (b - m) ** 2, 0) / r.length;
  return Math.max(0, Math.min(1, 1 - 2 * Math.sqrt(v)));
}
/** Livello di difficoltà raggiunto: il 70° percentile delle difficoltà risolte. */
export function reach(st) { const a = [...(st.solvedD || [])].sort((x, y) => x - y); return a.length >= 3 ? a[Math.floor(a.length * 0.7)] : null; }

/**
 * Stato della competenza.
 * 'da valutare' (meno di 6 prove), 'in apprendimento', 'da verificare' (sembra acquisita ma manca una verifica a distanza),
 * 'acquisita', 'in regressione' (era acquisita, ora le ultime prove vanno male).
 */
export function status(st, now) {
  if (!st || st.n < 6) return 'da valutare';
  const r = st.recent.slice(-12), k = r.filter(x => x >= 0.75).length;
  const lastSix = r.slice(-6), m6 = lastSix.reduce((a, b) => a + b, 0) / lastSix.length;
  if (st.acquired && m6 < 0.5) return 'in regressione';
  const solid = st.n >= 10 && wilsonLow(k, r.length) >= 0.6 && (st.days || []).length >= 2;
  if (!solid) return 'in apprendimento';
  const verified = st.verifyOk === true && now - st.lastVerify < 45 * 864e5;
  return verified ? 'acquisita' : 'da verificare';
}

/** Stima leggibile: livello e intervallo di incertezza (±2 deviazioni ≈ 95%). */
export function estimate(st, now) {
  const rd = rdNow(st || newSkill(), now), mu = st?.mu ?? 1000;
  return { mu: Math.round(mu), lo: Math.round(mu - 2 * rd), hi: Math.round(mu + 2 * rd), rd: Math.round(rd) };
}

/**
 * Priorità di allenamento di una competenza (più alta = più utile adesso):
 * distanza dall'obiettivo della cintura, incertezza (bisogna misurarla), regressione, tempo dall'ultima volta.
 */
export function needScore(st, target, now) {
  const s = st || newSkill(), rd = rdNow(s, now), stt = status(s, now);
  let x = (target - s.mu) / 200 + (rd - 80) / 300;
  if (stt === 'in regressione') x += 1.2;
  if (stt === 'da verificare') x += 0.4;
  if (s.last) x += Math.min(0.8, (now - s.last) / (14 * 864e5) * 0.4);
  return x;
}

/** Applica un risultato a tutte le competenze dell'esercizio. */
export function applyResult(model, ex, r) {
  const m = { ...(model || {}) };
  for (const [k, w] of Object.entries(skillsOf(ex))) m[k] = updateSkill(m[k], { ...r, w: w * (r.w ?? 1) });
  return m;
}

/** Istantanea giornaliera dei livelli, per il grafico dell'evoluzione (al massimo 120 giorni). */
export function snapshot(hist, model, now) {
  const day = new Date(now); const k = `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`;
  const row = { day: k, v: Object.fromEntries(Object.entries(model || {}).map(([s, st]) => [s, [Math.round(st.mu), Math.round(st.rd)]])) };
  const h = (hist || []).filter(x => x.day !== k);
  return [...h, row].slice(-120);
}

/**
 * Stima iniziale dai dati storici già salvati (vecchie statistiche per tema e per abilità), con incertezza alta.
 * Serve a non ripartire da zero dopo l'aggiornamento: usa solo risultati realmente registrati.
 */
export function seedFromLegacy(th, skills, now) {
  const m = {};
  const add = (ex, ok, n, d) => {
    if (!n) return;
    const p = (ok + 1) / (n + 2), mu = Math.max(400, Math.min(2200, d + 400 * Math.log10(p / (1 - p))));
    for (const [k, w] of Object.entries(skillsOf(ex))) {
      const cur = m[k] || { ...newSkill(), mu: 0, n: 0, _w: 0 };
      cur._w += w * n; cur.mu += mu * w * n; cur.n += n; cur.ok += Math.round(ok * w); m[k] = cur;
    }
  };
  const KD = { mate1: 650, free: 700, save: 750, hanging: 700, defend: 750 };
  for (const [t, s] of Object.entries(th || {})) add(KIND_SKILLS[t] ? { kind: t } : { themes: [t] }, s.ok, s.n, KD[t] || 950);
  for (const [t, s] of Object.entries(skills || {})) add({ task: t }, s.ok, s.n, 1000);
  for (const [k, v] of Object.entries(m)) { m[k] = { ...newSkill(), mu: Math.round(v.mu / v._w), rd: Math.max(160, 300 - 4 * Math.min(v.n, 30)), n: v.n, ok: v.ok, last: now, seeded: true }; }
  return m;
}
