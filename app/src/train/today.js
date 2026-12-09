// SF19 3.9 — l'allenatore personale.
// Funzioni pure (nessun accesso al DOM né a localStorage), provate in tests/today.test.mjs.
//  1. Classificazione degli errori nei 5 tipi richiesti, dedotta da ciò che si osserva nel tentativo.
//  2. Le 5 debolezze principali: temi (rilevatore statistico di cogn.js), tipi di errore ricorrenti, competenze di processo.
//     Ognuna con livello, obiettivo misurabile, verifica a distanza e un peso che cala man mano che migliora.
//  3. La sessione di oggi: un solo generatore che tiene conto di livello, debolezze, ultime prestazioni, tempo e obiettivi.
//  4. Missioni del giorno e obiettivi della settimana costruiti sulle debolezze (niente premi casuali).
//  5. Traguardi di competenza e misure di progresso (errori ripetuti, tempo di calcolo).
import { WD, wdProgress, PROFILE_TOPICS } from './cogn.js';
import { SKILL_NAME, estimate, status } from './model.js';
import { TACTIC_NAMES } from './tactics.js';

const DAY = 864e5;

/* ---------------- 1. Tipi di errore ---------------- */

/** I cinque tipi di errore richiesti, con il nome che vede il giocatore. */
export const ERR_CATS = {
  motivo: 'Non conoscevo il motivo tattico',
  calcolo: 'Motivo visto, calcolo sbagliato',
  minaccia: 'Risorsa dell’avversario trascurata',
  impulsivo: 'Prima mossa plausibile, senza verificare',
  conclusione: 'Combinazione trovata, conclusione mancata',
};
/** Come si riconosce ogni tipo: è una deduzione da ciò che si osserva, non una lettura del pensiero. */
export const ERR_RULES = {
  motivo: 'Prima mossa sbagliata, giocata dopo averci pensato (almeno 4 secondi), senza lasciare nulla in presa.',
  calcolo: 'Prima mossa giusta, poi la variante si interrompe prima dell’ultima mossa.',
  minaccia: 'La mossa sbagliata lascia all’avversario una cattura gratis o un matto: la sua risposta non era stata vista.',
  impulsivo: 'Prima mossa sbagliata giocata in meno di 4 secondi, oppure uno scacco o una cattura giocati in meno di 10 secondi.',
  conclusione: 'Tutta la combinazione giusta tranne l’ultima mossa.',
};

/**
 * Tipo di errore di un tentativo sbagliato.
 * @param {{ok:boolean, hint?:boolean, shown?:boolean, sk:number, sm:number, wrongMs?:number|null, forcing?:boolean, hangs?:boolean}} o
 *  sk = mosse proprie giuste prima dell'errore, sm = mosse proprie della soluzione,
 *  forcing = la mossa sbagliata era uno scacco o una cattura, hangs = dopo la mossa sbagliata l'avversario cattura gratis o dà matto.
 * @returns {null|'aiuto'|'rinuncia'|'motivo'|'calcolo'|'minaccia'|'impulsivo'|'conclusione'}
 */
export function errCategory(o) {
  if (o.ok) return null;
  if (o.hint) return 'aiuto';
  if (o.sk > 0) return o.sm >= 2 && o.sk >= o.sm - 1 ? 'conclusione' : 'calcolo';
  if (o.shown) return 'rinuncia';
  if (o.hangs) return 'minaccia';
  if (o.wrongMs != null && (o.wrongMs < 4000 || (o.forcing && o.wrongMs < 10000))) return 'impulsivo';
  return 'motivo';
}
/** Tipo di un tentativo registrato (i tentativi registrati prima della 3.9 hanno solo `ft`). */
export function catOf(a) {
  if (a.ok) return null;
  if (a.ec) return ERR_CATS[a.ec] ? a.ec : null;
  return { motivo: 'motivo', calcolo: 'calcolo', impulsivo: 'impulsivo' }[a.ft] || null;
}

/** Distribuzione dei tipi di errore in una finestra di tentativi. */
export function errMix(alog, now, days = 60, max = 200) {
  const w = (alog || []).filter(a => a.t >= now - days * DAY).slice(-max), out = { n: w.length, err: 0, by: {} };
  for (const k of Object.keys(ERR_CATS)) out.by[k] = 0;
  for (const a of w) { const c = catOf(a); if (c) { out.by[c]++; out.err++; } }
  return out;
}

/* ---------------- 2. Debolezze di processo (tipi di errore) ---------------- */

/**
 * Un tipo di errore diventa una debolezza quando, negli ultimi 60 giorni (almeno 20 tentativi),
 * compare almeno 4 volte ed è almeno il 35% degli errori classificati.
 * Obiettivo misurabile: dimezzare la frequenza (errori di quel tipo ogni 100 esercizi) nei 30 esercizi seguenti.
 * Verifica: dopo almeno 7 giorni, sugli ultimi 20 esercizi la frequenza resta sotto l'obiettivo.
 */
export const PW = { minN: 20, minCount: 4, share: 0.35, trainN: 30, verDays: 7, verN: 20 };

export function rateOf(alog, cat, from, to = Infinity, last = null) {
  let w = (alog || []).filter(a => a.t >= from && a.t <= to);
  if (last) w = w.slice(-last);
  if (!w.length) return { n: 0, k: 0, r: null };
  const k = w.filter(a => catOf(a) === cat).length;
  return { n: w.length, k, r: k / w.length };
}

/**
 * Aggiorna lo stato delle debolezze di processo.
 * pw = { [cat]: {state:'allenamento'|'verifica'|'superata', at, base, target, from, verAt, doneAt, rounds} }
 */
export function pwStep(pw, alog, now) {
  const out = { ...(pw || {}) }, events = [], mix = errMix(alog, now);
  for (const [c, w0] of Object.entries(out)) {
    const w = { ...w0 };
    if (w.state === 'allenamento') {
      const r = rateOf(alog, c, w.from);
      w.n = r.n; w.cur = r.n >= 10 ? r.r : null;
      if (r.n >= PW.trainN && r.r <= w.target) { w.state = 'verifica'; w.verAt = now + PW.verDays * DAY; events.push([c, 'obiettivo raggiunto']); }
    } else if (w.state === 'verifica' && now >= w.verAt) {
      const r = rateOf(alog, c, w.verAt - PW.verDays * DAY, Infinity, PW.verN);
      const fresh = (alog || []).filter(a => a.t >= w.verAt).length;
      if (fresh >= PW.verN) {
        if (r.r <= w.target) { w.state = 'superata'; w.doneAt = now; events.push([c, 'superata']); }
        else { w.state = 'allenamento'; w.from = now; w.rounds = (w.rounds || 0) + 1; events.push([c, 'ricaduta']); }
      }
    } else if (w.state === 'superata') {
      const r = rateOf(alog, c, now - 30 * DAY, Infinity, 40);
      if (r.n >= 30 && r.r > Math.max(w.base, w.target * 2)) { w.state = 'allenamento'; w.from = now; w.relapse = (w.relapse || 0) + 1; events.push([c, 'ricaduta']); }
    }
    out[c] = w;
  }
  if (mix.n >= PW.minN && mix.err) {
    for (const [c, k] of Object.entries(mix.by)) {
      if (out[c] || k < PW.minCount || k / mix.err < PW.share) continue;
      const base = k / mix.n;
      out[c] = { state: 'allenamento', at: now, from: now, base: +base.toFixed(3), target: +Math.max(0.02, base / 2).toFixed(3), rounds: 0 };
      events.push([c, 'rilevata']);
    }
  }
  return { pw: out, events };
}

/* ---------------- 3. Le 5 debolezze principali ---------------- */

/** Competenze di processo che la sessione sa allenare, con l'esercizio che le allena. */
export const PROC_SKILLS = { threats: 'threat', calculation: 'line', visualization: 'vis', candidates: 'cands', defense: 'defense' };
/** Esercizi per tipo di errore. */
export const CAT_TASKS = { motivo: ['theme', 'theme'], calcolo: ['line', 'defense'], minaccia: ['threat', 'defense'], impulsivo: ['trap', 'cands'], conclusione: ['line', 'think'] };

const pct = v => Math.round(v * 100);
const themeName = t => TACTIC_NAMES[t] || t;

/**
 * Le 5 debolezze principali, in ordine di priorità.
 * Ognuna: {id, kind:'tema'|'errore'|'competenza', name, state, level:{v (0–100, più alto = meglio), txt}, goal, progress (0–1),
 *          verify (testo), tasks (esercizi), topic?, weight (quota della sessione), why}
 * Il peso cala con il progresso (fino a un terzo) e scende al minimo mentre si aspetta la verifica a distanza:
 * quando un tema migliora gli esercizi su quel tema diventano meno frequenti e il lavoro passa alle nuove difficoltà.
 */
export function topWeak(s, now, targets = {}) {
  const out = [], tp = s.tp || {};
  for (const [t, w] of Object.entries(s.wd || {})) {
    if (w.state === 'superata') continue;
    const st = tp[t], prog = w.state === 'sospetta' ? 0 : (wdProgress(t, w, tp) ?? 0);
    const waiting = w.state === 'verifica' && now < w.verAt;
    const goal = w.state === 'sospetta' ? 'Altre prove per capire se è davvero debole'
      : w.state === 'test' ? `Test: almeno ${WD.testPass} giusti su ${WD.testN} alla difficoltà di partenza (${w.test?.ok || 0}/${w.test?.n || 0})`
      : w.state === 'verifica' ? `Verifica: almeno ${WD.verPass} su ${WD.verN} dopo una settimana`
      : `${WD.train} esercizi mirati (${w.trained || 0}/${WD.train}), poi test ${WD.testPass}/${WD.testN} e verifica ${WD.verPass}/${WD.verN} dopo 7 giorni`;
    out.push({
      id: 't:' + t, kind: 'tema', topic: t, name: themeName(t), state: w.state,
      level: { v: st ? Math.max(0, Math.min(100, Math.round((st.mu - 400) / 14))) : null, txt: st ? `stima ${Math.round(st.mu)}${w.base?.gap ? ` · recuperato ${pct(prog)}% del distacco` : ''}` : 'da misurare' },
      goal, progress: prog,
      verify: w.state === 'verifica' ? (now >= w.verAt ? 'verifica disponibile ora' : `verifica dal ${new Date(w.verAt).toLocaleDateString('it-IT')}`) : 'test e verifica a distanza',
      tasks: ['theme'], prio: (w.state === 'sospetta' ? 1.5 : 3) + Math.min(2, (w.base?.gap || 0) / 150),
      weight: waiting ? 0.15 : w.state === 'sospetta' ? 0.5 : Math.max(0.34, 1 - prog * 0.66),
      why: w.why || '',
    });
  }
  for (const [c, w] of Object.entries(s.pw || {})) {
    if (w.state === 'superata') continue;
    const cur = w.cur ?? w.base, fresh = w.cur == null, prog = w.base > w.target ? Math.max(0, Math.min(1, (w.base - cur) / (w.base - w.target))) : 0;
    const waiting = w.state === 'verifica' && now < w.verAt;
    out.push({
      id: 'e:' + c, kind: 'errore', cat: c, name: ERR_CATS[c], state: w.state,
      level: { v: Math.max(0, 100 - Math.round(cur * 400)), txt: fresh ? `all’inizio ${pct(w.base)} errori ogni 100 esercizi · la nuova misura parte dopo 10 esercizi` : `${pct(cur)} errori ogni 100 esercizi (all’inizio ${pct(w.base)})` },
      goal: `Scendere a ${pct(w.target)} ogni 100 nei prossimi ${PW.trainN} esercizi${w.n ? ` (${Math.min(w.n, PW.trainN)}/${PW.trainN})` : ''}`,
      progress: prog,
      verify: w.state === 'verifica' ? (now >= w.verAt ? 'verifica in corso: contano i prossimi 20 esercizi' : `verifica dal ${new Date(w.verAt).toLocaleDateString('it-IT')}`) : `verifica dopo ${PW.verDays} giorni su ${PW.verN} esercizi`,
      tasks: CAT_TASKS[c] || ['theme'], prio: 2.5 + w.base * 5,
      weight: waiting ? 0.2 : Math.max(0.34, 1 - prog * 0.66), why: ERR_RULES[c],
    });
  }
  for (const [k, task] of Object.entries(PROC_SKILLS)) {
    const st = s.model?.[k]; if (!st || st.n < 6) continue;
    const e = estimate(st, now), tg = targets[k] ?? 1000, stt = status(st, now);
    if (stt === 'acquisita' || e.hi >= tg + 100 && stt !== 'in regressione') continue;
    if (e.mu >= tg && stt !== 'in regressione') continue;
    out.push({
      id: 's:' + k, kind: 'competenza', skill: k, name: SKILL_NAME[k], state: stt,
      level: { v: Math.max(0, Math.min(100, Math.round((e.mu - 400) / 14))), txt: `stima ${e.mu} (tra ${e.lo} e ${e.hi})` },
      goal: `Limite basso della stima sopra ${tg} (ora ${e.lo})`, progress: Math.max(0, Math.min(1, 1 - (tg - e.lo) / Math.max(1, tg - (e.lo - 200)))),
      verify: 'acquisita solo con una verifica superata a distanza di giorni', tasks: [task],
      prio: 1 + Math.max(0, (tg - e.mu) / 200) + (stt === 'in regressione' ? 1 : 0), weight: 0.7, why: `obiettivo della tua cintura: ${tg}`,
    });
  }
  return out.sort((a, b) => b.prio - a.prio).slice(0, 5);
}

/* ---------------- 4. La sessione di oggi ---------------- */

/** Minuti stimati per esercizio. */
export const TCOST = { review: 1.2, tactic: 1.4, tacmix: 1.4, game: 2, gthreat: 2, line: 3, think: 5, threat: 1.5, vis: 1.2, cands: 2.5, trap: 1.6, defense: 2, 'drill:save': 0.8, pause: 0 };
export const DURATIONS = [10, 20, 30, 45, 60];

/**
 * Piano della sessione di oggi.
 * c = {minutes, mu, due, gameN, weak (da topWeak), acc (riuscita recente 0–1 o null), recentN, topics (temi con esercizi), tacOnly}
 * Ripartizione: ripassi in scadenza ≤ 20%; errori delle partite ≤ 12%; debolezze ~45% in proporzione al peso;
 * processo (difesa dell'avversario, trappola, calcolo profondo, minacce) fino al 30%, prima delle debolezze; il resto consolidamento misto.
 * Difficoltà adattiva: se la riuscita recente è sotto il 65% gli esercizi scendono di 100 punti, sopra l'85% salgono di 50.
 * Sessioni di 40 minuti o più: una pausa suggerita a metà.
 */
export function todayPlan(c) {
  const min = Math.max(5, c.minutes || 20), out = [];
  let used = 0;
  const adj = c.acc == null || (c.recentN || 0) < 10 ? 0 : c.acc < 0.65 ? -100 : c.acc > 0.85 ? 50 : 0;
  const mu = Math.round((c.mu ?? 900) + adj);
  const push = x => { const m = TCOST[x.type] ?? 1.5; out.push({ ...x, min: m }); used += m; };
  const allowed = t => !c.tacOnly || ['review', 'tactic', 'tacmix', 'game', 'trap', 'defense', 'line'].includes(t);
  const nRev = Math.min(c.due || 0, Math.floor(min * 0.2 / TCOST.review) || (c.due ? 1 : 0));
  for (let i = 0; i < nRev; i++) push({ type: 'review', target: mu, why: 'Ripasso in scadenza: lo stai per dimenticare', wk: 'rev' });
  const nGame = Math.min(c.gameN || 0, Math.floor(min * 0.12 / TCOST.game));
  for (let i = 0; i < nGame; i++) push({ type: 'game', why: 'Dalle tue partite: la posizione in cui hai sbagliato', wk: 'game' });
  // processo (fino al 30% del tempo): le abitudini di pensiero, prima delle debolezze
  const has = t => out.some(x => x.type === t);
  const proc = [
    ['defense', 'Difesa dell’avversario: prevedi la sua risposta migliore, prima che Stockfish la giochi', 8],
    ['trap', 'Verifica: qui la mossa più evidente è sbagliata. Controlla le alternative prima di muovere', 10],
    ['think', 'Calcolo profondo: candidate, minaccia, variante con le risposte, giudizio finale', 25],
    ['threat', 'Che cosa minaccia l’avversario? Prima di ogni mossa', 15],
  ];
  let pUsed = 0;
  for (const [t, why, from] of proc) if (min >= from && allowed(t) && !has(t) && pUsed + (TCOST[t] ?? 1.5) <= min * 0.3) { push({ type: t, target: mu, why, wk: 'proc' }); pUsed += TCOST[t] ?? 1.5; }
  // debolezze: slot in proporzione al peso, a turno (una dopo l'altra)
  const weak = (c.weak || []).filter(w => w.weight > 0), wsum = weak.reduce((a, w) => a + w.weight, 0);
  const wBudget = min * (weak.length ? 0.45 : 0);
  const quota = weak.map(w => ({ w, left: wsum ? wBudget * w.weight / wsum : 0, k: 0 }));
  for (let guard = 0; guard < 60 && quota.some(q => q.left > 0.5); guard++) {
    for (const q of quota) {
      if (q.left <= 0.5) continue;
      const it = weakItem(q.w, q.k++, mu, c, allowed); if (!it) { q.left = 0; continue; }
      const m = TCOST[it.type] ?? 1.5; if (m > q.left + 0.8) { q.left = 0; continue; }
      q.left -= m; push(it);
    }
  }
  // consolidamento: temi misti alla difficoltà di circa 80% di riuscita, uno sopra il livello se va bene
  if (adj >= 0 && used + TCOST.tacmix <= min) push({ type: 'tacmix', target: mu + 50, why: 'Sopra il tuo livello: qui si allarga il limite', wk: 'mix' });
  for (let g = 0; g < 60 && used + TCOST.tacmix <= min; g++) push({ type: 'tacmix', target: mu - 150, why: 'Consolidamento: temi misti alla difficoltà in cui risolvi circa 4 volte su 5', wk: 'mix' });
  let plan = mix(out);
  if (min >= 40 && plan.length > 6) { const h = Math.floor(plan.length / 2); plan = [...plan.slice(0, h), { type: 'pause', why: 'Pausa suggerita: 3 minuti lontano dallo schermo aiutano a consolidare', min: 0, wk: 'pause' }, ...plan.slice(h)]; }
  return plan;
}

function weakItem(w, k, mu, c, allowed) {
  const task = w.tasks[k % w.tasks.length];
  if (w.kind === 'tema') {
    const st = w.state;
    const target = st === 'sospetta' ? mu : Math.round(mu - 150);
    return { type: 'tactic', topic: w.topic, target, k: st === 'sospetta' ? 'meas' : 'wd', wd: st === 'sospetta' ? undefined : w.topic, why: `${w.name}: ${st === 'sospetta' ? 'tema sospetto, servono altre prove' : 'una delle tue 5 debolezze'}`, wk: w.id };
  }
  if (task === 'theme') {
    const t = (c.topics || []).find(x => x === w.topic) || (c.weakTopics || [])[k % Math.max(1, (c.weakTopics || []).length)];
    return t ? { type: 'tactic', topic: t, target: mu - 200, why: `${w.name}: esercizi un po’ più facili, con la regola del tema in vista`, wk: w.id } : { type: 'tacmix', target: mu - 200, why: w.name, wk: w.id };
  }
  const type = task === 'cands' && c.tacOnly ? 'trap' : task;
  if (!allowed(type)) return { type: 'tacmix', target: mu - 150, why: w.name, wk: w.id };
  return { type, target: mu, why: `${w.name}: ${w.kind === 'errore' ? 'l’esercizio che lo corregge' : 'competenza sotto il tuo obiettivo'}`, wk: w.id };
}

/** Pratica intercalata: mai due voci con la stessa origine di fila, quando si può evitare; i ripassi restano in testa. */
function mix(items) {
  const rev = items.filter(x => x.type === 'review'), rest = items.filter(x => x.type !== 'review'), res = [...rev];
  while (rest.length) { const last = res[res.length - 1]; let j = rest.findIndex(x => (x.topic || x.type) + x.wk !== (last ? (last.topic || last.type) + last.wk : '')); if (j < 0) j = 0; res.push(rest.splice(j, 1)[0]); }
  return res;
}

/** Riepilogo leggibile del piano: quanto tempo va a ogni scopo. */
export function planBreakdown(plan) {
  const g = {};
  for (const x of plan) { const k = x.wk || x.type; g[k] = (g[k] || 0) + (x.min || 0); }
  return g;
}

/* ---------------- 5. Missioni e obiettivi ---------------- */

/**
 * Tre missioni del giorno, costruite sulle debolezze principali (nessun premio a sorpresa).
 * d = {weak, today: tentativi di oggi (alog), calcToday, defToday, trapToday, due}
 */
export function missionsToday(d) {
  const out = [], w1 = d.weak?.[0], ta = d.today || [];
  if (w1?.kind === 'tema') {
    const a = ta.filter(x => (x.tp || []).includes(w1.topic));
    out.push({ id: 'w1', n: `${w1.name}: 8 esercizi, almeno 6 giusti`, of: 8, v: Math.min(8, a.length), done: a.length >= 8 && a.filter(x => x.ok).length >= 6, ok: a.filter(x => x.ok).length, xp: 40, act: 'today-weak:' + w1.topic });
  } else if (w1?.kind === 'errore') {
    const t = w1.tasks[0], m = { line: ['Calcola fino in fondo: 2 varianti', 'line', 2], threat: ['Cosa minaccia? 5 posizioni', 'threat', 5], trap: ['La mossa evidente: 4 posizioni', 'trap', 4], defense: ['Difesa dell’avversario: 4 posizioni', 'defense', 4], theme: ['Temi deboli: 8 esercizi', 'tactic', 8], cands: ['La mossa evidente: 4 posizioni', 'trap', 4] }[t] || ['Temi deboli: 8 esercizi', 'tactic', 8];
    const v = (d.counts || {})[m[1]] || 0;
    out.push({ id: 'w1', n: m[0], of: m[2], v: Math.min(m[2], v), done: v >= m[2], xp: 40, act: 'today-task:' + m[1] });
  } else {
    const v = ta.length; out.push({ id: 'w1', n: '10 esercizi di tattica', of: 10, v: Math.min(10, v), done: v >= 10, xp: 30, act: 'today-go' });
  }
  const dc = d.calcToday || 0, df = d.defToday || 0;
  if (dc < 1 && (d.minutes || 20) >= 20) out.push({ id: 'calc', n: 'Calcolo profondo: 1 posizione con processo almeno 70%', of: 1, v: (d.calcGood || 0) ? 1 : 0, done: (d.calcGood || 0) >= 1, xp: 40, act: 'today-task:think' });
  else out.push({ id: 'def', n: 'Prevedi la difesa dell’avversario in 4 combinazioni', of: 4, v: Math.min(4, df), done: df >= 4, xp: 40, act: 'today-task:defense' });
  if ((d.due || 0) >= 3) out.push({ id: 'rev', n: `Ripassa ${Math.min(10, d.due)} esercizi in scadenza`, of: Math.min(10, d.due), v: Math.min(Math.min(10, d.due), d.revToday || 0), done: (d.revToday || 0) >= Math.min(10, d.due), xp: 30, act: 'today-go' });
  else out.push({ id: 'trap', n: 'La mossa evidente: 3 posizioni senza cadere nella trappola', of: 3, v: Math.min(3, d.trapOk || 0), done: (d.trapOk || 0) >= 3, xp: 30, act: 'today-task:trap' });
  return out;
}

/**
 * Obiettivi della settimana: tempo realistico (mediana delle ultime 4 settimane × 1,1, tra 60 e 420 minuti; 90 senza storico)
 * e un passo concreto sulla prima debolezza.
 */
export function weekGoals(c) {
  const hist = (c.pastWeeks || []).filter(x => x > 0).sort((a, b) => a - b);
  const med = hist.length ? hist[Math.floor(hist.length / 2)] : null;
  const minGoal = med ? Math.max(60, Math.min(420, Math.round(med * 1.1 / 10) * 10)) : 90;
  const g = [{ id: 'min', n: `${minGoal} minuti di allenamento`, of: minGoal, v: Math.min(minGoal, Math.round(c.minWeek || 0)), why: med ? `le ultime settimane: mediana ${med} minuti` : 'primo obiettivo, si adatta alle prossime settimane' }];
  const w = c.weak?.[0];
  if (w) g.push({ id: 'step', n: `${w.name}: ${w.goal.charAt(0).toLowerCase() + w.goal.slice(1)}`, of: 1, v: w.progress >= 1 ? 1 : 0, prog: w.progress, why: 'un passo misurabile sulla debolezza principale' });
  return g;
}

/* ---------------- 6. Misure e traguardi ---------------- */

/** Errori ripetuti: tra i ripassi di esercizi già sbagliati (stessa posizione o posizione nuova dello stesso tema), quota ancora sbagliata. */
export function repeatRate(alog, now, days = 30) {
  const w = (alog || []).filter(a => a.t >= now - days * DAY && (a.k === 'rev' || a.k === 'sib' || a.k === 'retry'));
  return w.length >= 5 ? { v: w.filter(a => !a.ok).length / w.length, n: w.length } : { v: null, n: w.length };
}
/** Tempo di calcolo: mediana del tempo dei puzzle risolti con almeno 2 mosse proprie (ultimi 30 giorni). */
export function calcTime(alog, now, days = 30) {
  const v = (alog || []).filter(a => a.t >= now - days * DAY && a.ok && a.sm >= 2 && a.ms).map(a => a.ms).sort((x, y) => x - y);
  return v.length >= 5 ? { ms: v[Math.floor(v.length / 2)], n: v.length } : { ms: null, n: v.length };
}
/** Precisione su un registro {t, ok} (difesa dell'avversario, trappole). */
export function logAcc(log, now, days = 60) {
  const w = (log || []).filter(a => a.t >= now - days * DAY);
  return w.length >= 5 ? { v: w.filter(a => a.ok).length / w.length, n: w.length } : { v: null, n: w.length };
}

/** Temi consolidati: stato 'acquisita' del modello per tema (prove in giorni diversi, Wilson ≥ 60%, verifica superata). */
export function consolidated(tp, now) {
  return PROFILE_TOPICS.filter(t => tp?.[t] && status(tp[t], now) === 'acquisita');
}

/** Traguardi basati su competenze dimostrate, non sul numero di esercizi. */
export const MILESTONES = [
  { id: 'cons1', n: 'Primo tema consolidato', d: 'Un tema tattico acquisito con verifica a distanza', test: x => x.cons >= 1 },
  { id: 'cons5', n: 'Cinque temi consolidati', d: 'Cinque temi acquisiti con verifica', test: x => x.cons >= 5 },
  { id: 'cons12', n: 'Metà dei temi', d: 'Dodici temi acquisiti con verifica', test: x => x.cons >= 12 },
  { id: 'wd1', n: 'Debolezza superata', d: 'Un tema debole che ha passato test e verifica dopo 7 giorni', test: x => x.wdDone >= 1 },
  { id: 'pw1', n: 'Abitudine corretta', d: 'Un tipo di errore dimezzato e rimasto basso alla verifica', test: x => x.pwDone >= 1 },
  { id: 'deep', n: 'Calcolatore', d: 'Processo di calcolo almeno 80% in 5 delle ultime 10 prove', test: x => x.deepGood >= 5 },
  { id: 'def', n: 'Pensa anche per l’avversario', d: 'Difesa dell’avversario prevista nel 70% di almeno 20 prove', test: x => x.defN >= 20 && x.defAcc >= 0.7 },
  { id: 'transfer', n: 'Dal puzzle alla partita', d: 'Un’occasione tattica sfruttata in una tua partita vera', test: x => x.found >= 1 },
];
export function milestones(x) { return MILESTONES.map(m => ({ ...m, ok: !!m.test(x) })); }
