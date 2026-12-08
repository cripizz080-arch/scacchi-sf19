// Scacchi SF19 3.8: modello individuale delle competenze tattiche.
// Tutto ciò che sta qui è puro (nessun accesso a pagina o memoria) ed è verificato da tests/cogn.test.mjs.
//
// Tre fonti di dati, tutte registrate davvero dall'app:
//  - il registro dei tentativi `alog` (un record per ogni puzzle tattico: temi, difficoltà, esito, tempi, dove si è sbagliato);
//  - il profilo per tema `tp` (stima Glicko con incertezza per ognuno dei 24 temi, aggiornata a ogni tentativo);
//  - le occasioni tattiche delle partite analizzate (trovate o mancate), per il trasferimento.
// Ogni indicatore ha una definizione esplicita in INDICATORS; sotto la soglia minima di dati non viene calcolato.

import { updateSkill, newSkill, rdNow, wilsonLow, status, snapshot } from './model.js';

const DAY = 864e5;

/** I 24 temi del profilo (i 20 della sezione Tattica più i 4 aggiunti nella 3.8). */
export const PROFILE_TOPICS = ['mate1', 'mate-n', 'backrank', 'hanging', 'defend', 'fork', 'double', 'pin-abs', 'pin-rel', 'skewer',
  'discovered', 'disc-check', 'double-check', 'deflection', 'removal', 'attraction', 'demolition', 'interference', 'sacrifice', 'combination',
  'overload', 'intermezzo', 'clearance', 'xray'];

/**
 * Corrispondenza fra i 20 temi richiesti e i temi del profilo.
 * Due coppie della richiesta sono sinonimi nella letteratura scacchistica (decoy = attrazione, deflection of pieces = deviazione):
 * hanno lo stesso insieme di esercizi e quindi la stessa stima.
 */
export const REQUESTED_THEMES = [
  ['Attacco doppio', ['fork', 'double']], ['Inchiodatura', ['pin-abs', 'pin-rel']], ['Infilata', ['skewer']],
  ['Attacco di scoperta', ['discovered']], ['Scacco di scoperta', ['disc-check', 'double-check']], ['Deviazione', ['deflection']],
  ['Adescamento (decoy)', ['attraction']], ['Sovraccarico', ['overload']], ['Mossa intermedia', ['intermezzo']],
  ['Eliminazione del difensore', ['removal']], ['Interferenza', ['interference']], ['Sgombero', ['clearance']],
  ['Tattiche sulla traversa', ['backrank']], ['Schemi di matto', ['mate1', 'mate-n']], ['Sacrificio', ['sacrifice', 'demolition']],
  ['Attrazione', ['attraction']], ['Deviazione dei pezzi', ['deflection']], ['Raggi X', ['xray']],
  ['Tattica difensiva', ['defend']], ['Calcolo di varianti forzanti', ['combination', 'mate-n']],
];

/** Temi correlati: condividono l'idea di fondo, quindi una debolezza in uno fa controllare gli altri. Scelta didattica, non misurata. */
export const RELATED = {
  overload: ['deflection', 'removal', 'attraction'], deflection: ['overload', 'removal', 'backrank'], removal: ['overload', 'deflection'],
  attraction: ['sacrifice', 'deflection', 'mate-n'], 'pin-abs': ['pin-rel', 'skewer', 'xray'], 'pin-rel': ['pin-abs', 'skewer', 'xray'],
  skewer: ['pin-abs', 'xray'], xray: ['skewer', 'pin-rel'], discovered: ['disc-check', 'double-check', 'clearance'],
  'disc-check': ['discovered', 'double-check'], 'double-check': ['disc-check', 'mate-n'], clearance: ['discovered', 'interference'],
  interference: ['clearance', 'deflection'], fork: ['double', 'attraction'], double: ['fork'], backrank: ['mate-n', 'deflection'],
  'mate1': ['mate-n'], 'mate-n': ['backrank', 'attraction', 'sacrifice'], sacrifice: ['demolition', 'attraction'], demolition: ['sacrifice', 'mate-n'],
  intermezzo: ['combination', 'defend'], combination: ['intermezzo', 'sacrifice'], defend: ['intermezzo', 'hanging'], hanging: ['defend'],
};

/* ---------------- Tentativi ---------------- */

/** Tempo entro cui una prima mossa giusta conta come riconoscimento immediato (ms). */
export const RECOG_MS = 10000;

/**
 * Tipo di errore di un tentativo, ricavato solo da fatti registrati.
 * - 'aiuto': ha chiesto un suggerimento;
 * - 'rinuncia': ha chiesto la soluzione senza aver sbagliato una mossa;
 * - 'impulsivo': prima mossa sbagliata in meno di 4 secondi;
 * - 'motivo': prima mossa sbagliata dopo averci pensato (il colpo non è stato visto);
 * - 'calcolo': prima mossa giusta, errore più avanti (la variante si è interrotta).
 * @param {{ok:boolean, hint?:boolean, shown?:boolean, sk:number, ms1?:number|null, wrongMs?:number|null}} a
 */
export function failType(a) {
  if (a.ok) return null;
  if (a.hint) return 'aiuto';
  if (a.sk > 0) return 'calcolo';
  if (a.shown) return 'rinuncia';
  if (a.wrongMs != null && a.wrongMs < 4000) return 'impulsivo';
  return 'motivo';
}
export const FAIL_NAMES = { aiuto: 'con aiuto', rinuncia: 'soluzione chiesta', impulsivo: 'mossa affrettata', motivo: 'colpo non visto', calcolo: 'variante interrotta' };

/**
 * Punteggio del tentativo per la stima: 1 giusto pulito; 0,6 giusto dopo un aiuto del tutor; 0 sbagliato.
 * Se il tentativo è sbagliato ma la prima mossa era giusta, 0,25: il motivo è stato visto.
 */
export function attemptScore(a) {
  if (a.ok) return a.tutor ? 0.6 : 1;
  return a.sk > 0 && !a.hint ? 0.25 : 0;
}

/** Aggiunge un tentativo al registro (al massimo `cap`). */
export function logAttemptRec(alog, a, cap = 1500) { return [...(alog || []), a].slice(-cap); }

/**
 * Aggiorna il profilo per tema con un tentativo.
 * Ogni tema dell'esercizio riceve il risultato (peso 1 se il tema è unico, 0,7 se l'esercizio ne ha più di uno).
 */
export function themeUpdate(tp, a) {
  const out = { ...(tp || {}) }, ts = (a.tp || []).filter(t => PROFILE_TOPICS.includes(t));
  const w = ts.length > 1 ? 0.7 : 1;
  for (const t of ts) {
    const st = updateSkill(out[t], { score: a.sc, d: a.d, w, ms: a.ok ? a.ms : null, now: a.t, motif: a.ft || undefined, verify: a.k === 'ver' });
    st.fast = (st.fast || 0) + (a.ok && a.ms1 != null && a.ms1 <= RECOG_MS ? 1 : 0);
    if (a.gap != null && a.gap >= 2) st.del = { n: (st.del?.n || 0) + 1, ok: (st.del?.ok || 0) + (a.ok ? 1 : 0) };
    if (a.k === 'sib') st.sib = { n: (st.sib?.n || 0) + 1, ok: (st.sib?.ok || 0) + (a.ok ? 1 : 0) };
    out[t] = st;
  }
  return out;
}

/**
 * Stima iniziale per chi aggiorna dalla 3.7: dai contatori per tema già salvati (`tstat`: giuste e prove, ultime 15).
 * La difficoltà affrontata in ogni tema non era registrata: si assume quella media del livello tattico `muAll`,
 * e si sposta la stima in base a quanto il tema è andato meglio o peggio della media (rapporto delle quote, con correzione di Laplace).
 * Incertezza alta (rd 200) e al massimo 10 prove contate: con questa stima nessuna debolezza può essere confermata
 * finché non arrivano prove nuove.
 */
export function seedThemes(tstat, muAll, now) {
  const out = {}, rows = Object.entries(tstat || {}).filter(([t, s]) => PROFILE_TOPICS.includes(t) && s?.n);
  if (!rows.length) return out;
  const rate = s => { const r = s.recent?.length ? s.recent : null, k = r ? r.filter(x => x).length : s.ok, n = r ? r.length : s.n; return (k + 1) / (n + 2); };
  const all = rows.reduce((a, [, s]) => a + (s.recent?.length ? s.recent.filter(x => x).length : s.ok), 0), alln = rows.reduce((a, [, s]) => a + (s.recent?.length || s.n), 0);
  const pAll = (all + 1) / (alln + 2), odds = p => p / (1 - p);
  for (const [t, s] of rows) {
    const mu = Math.max(400, Math.min(2400, muAll + 400 * Math.log10(odds(rate(s)) / odds(pAll))));
    out[t] = { ...newSkill(), mu: Math.round(mu), rd: 200, n: Math.min(s.n, 10), ok: Math.min(s.ok, 10), last: now, seeded: true };
  }
  return out;
}

/** Storico giornaliero del profilo per tema (stessa forma dello storico delle competenze, 120 giorni). */
export function themeSnapshot(hist, tp, now) { return snapshot(hist, tp, now); }

/* ---------------- Profilo di un tema ---------------- */

const median = a => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

/**
 * Riga del profilo di un tema.
 * - competenza: mu ± 2·rd (scala di difficoltà degli esercizi, non Elo FIDE);
 * - accuratezza: giuste pulite sulle ultime 12 prove, con limite inferiore di Wilson;
 * - velocità: mediana del tempo delle giuste (ultime 30);
 * - evoluzione: mu oggi meno mu di 30 giorni fa (dallo storico);
 * - errori ricorrenti: tipi di errore più frequenti;
 * - livello raggiunto: 70° percentile delle difficoltà risolte;
 * - stabilità: riuscita sulle prove a distanza di almeno 2 giorni (ritenzione) e su posizioni nuove dopo un errore;
 * - stato: come per le competenze, più "serie fortunata possibile" quando la riuscita è alta ma le prove non bastano.
 */
export function themeRow(t, st, alog, hist, now) {
  const s = st || newSkill(), rd = rdNow(s, now);
  const mine = (alog || []).filter(a => (a.tp || []).includes(t));
  const r12 = mine.slice(-12), k12 = r12.filter(a => a.ok).length;
  const okMs = mine.filter(a => a.ok && a.ms).slice(-30).map(a => a.ms);
  const errs = {}; for (const a of mine.slice(-40)) if (a.ft) errs[a.ft] = (errs[a.ft] || 0) + 1;
  const old = [...(hist || [])].reverse().find(h => h.v?.[t] && Date.parse(h.day + 'T12:00:00') <= now - 30 * DAY);
  const first = (hist || []).find(h => h.v?.[t]);
  const ref = old || first;
  const solved = [...(s.solvedD || [])].sort((x, y) => x - y);
  let stt = status(s, now);
  const accLow = r12.length ? wilsonLow(k12, r12.length) : 0;
  const lucky = stt !== 'acquisita' && r12.length >= 4 && k12 / r12.length >= 0.75 && (s.n < 10 || (s.days || []).length < 2 || accLow < 0.6);
  return {
    t, n: s.n, mu: Math.round(s.mu), rd: Math.round(rd), lo: Math.round(s.mu - 2 * rd), hi: Math.round(s.mu + 2 * rd),
    acc: r12.length ? k12 / r12.length : null, accLow: r12.length ? accLow : null, accN: r12.length,
    ms: median(okMs), trend: ref && ref.day !== hist?.[hist.length - 1]?.day ? Math.round(s.mu - ref.v[t][0]) : null,
    errs: Object.entries(errs).sort((a, b) => b[1] - a[1]), reach: solved.length >= 3 ? solved[Math.floor(solved.length * 0.7)] : null,
    del: s.del || null, sib: s.sib || null, fast: s.fast || 0, status: s.n ? stt : 'mai provato', lucky,
  };
}

/* ---------------- Indicatori ---------------- */

/** Definizioni matematiche, mostrate nell'app accanto a ogni indicatore. */
export const INDICATORS = {
  tis: { n: 'Intelligenza tattica (TIS)', def: 'Media delle stime dei temi pesata per la loro precisione: Σ(muₜ/rdₜ²) / Σ(1/rdₜ²), con errore 1/√Σ(1/rdₜ²). Solo temi con almeno 5 prove; servono almeno 3 temi. Scala di difficoltà degli esercizi: non è un Elo FIDE.' },
  calc: { n: 'Precisione di calcolo', def: 'Sugli ultimi 60 puzzle con almeno 2 mosse tue: mosse giuste giocate prima dell’eventuale errore / mosse richieste. Servono almeno 10 puzzle.' },
  pr: { n: 'Riconoscimento degli schemi', def: 'Sugli ultimi 100 puzzle: quota con la prima mossa giusta giocata entro 10 secondi. Servono almeno 20 puzzle.' },
  deep: { n: 'Calcolo profondo', def: 'Media delle ultime 20 prove del Processo completo; ogni prova vale la media di prima mossa, candidate, variante, risposte dell’avversario e valutazione finale. Servono almeno 3 prove.' },
  ret: { n: 'Ritenzione tattica', def: 'Puzzle rivisti dopo almeno 2 giorni (stessa posizione) risolti / rivisti, con limite inferiore di Wilson. Servono almeno 5 ripassi.' },
  prin: { n: 'Comprensione del principio', def: 'Posizioni nuove con lo stesso tema di un puzzle sbagliato, risolte / proposte. Confrontata con la ritenzione: se ricordi le posizioni ma non risolvi quelle nuove, hai memorizzato la posizione, non il principio. Servono almeno 5 prove.' },
  wp: { n: 'Progresso sulle debolezze', def: 'Per ogni debolezza rilevata: (stima di oggi − stima al rilevamento) / distacco al rilevamento, fra 0 e 100%. Più le debolezze superate dopo la verifica a distanza.' },
  tr: { n: 'Trasferimento alle partite', def: 'Occasioni tattiche delle tue partite analizzate (una sola mossa guadagna almeno 20 punti di probabilità di vittoria) trovate / totali, con limite di Wilson; confrontate con la tua riuscita nei puzzle degli stessi temi. Servono almeno 5 occasioni.' },
};

/** Intelligenza tattica: media pesata per la precisione delle stime per tema. */
export function tisScore(tp, now) {
  let sw = 0, sm = 0, k = 0;
  for (const t of PROFILE_TOPICS) { const st = tp?.[t]; if (!st || st.n < 5) continue; const rd = rdNow(st, now), w = 1 / (rd * rd); sw += w; sm += w * st.mu; k++; }
  if (k < 3) return null;
  return { v: Math.round(sm / sw), se: Math.round(1 / Math.sqrt(sw)), themes: k };
}
/** Precisione di calcolo sui puzzle con almeno due mosse del risolutore. */
export function calcAccuracy(alog) {
  const a = (alog || []).filter(x => x.sm >= 2).slice(-60); if (a.length < 10) return null;
  const sk = a.reduce((s, x) => s + Math.min(x.sk, x.sm), 0), sm = a.reduce((s, x) => s + x.sm, 0);
  return { v: sk / sm, n: a.length };
}
/** Riconoscimento: prima mossa giusta entro RECOG_MS. */
export function patternRecognition(alog) {
  const a = (alog || []).slice(-100); if (a.length < 20) return null;
  const k = a.filter(x => x.sk >= 1 && x.ms1 != null && x.ms1 <= RECOG_MS).length;
  return { v: k / a.length, n: a.length };
}
/** Composito di una prova del Processo completo. */
export function calcComposite(p) { const v = ['first', 'cand', 'line', 'def', 'eval'].map(k => p?.[k]).filter(x => x != null); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; }
export function deepCalc(calcLog) {
  const a = (calcLog || []).slice(-20); if (a.length < 3) return null;
  const parts = {}; for (const k of ['first', 'cand', 'line', 'def', 'eval', 'vis']) { const v = a.map(x => x[k]).filter(x => x != null); parts[k] = v.length ? v.reduce((p, q) => p + q, 0) / v.length : null; }
  return { v: a.reduce((s, x) => s + (calcComposite(x) ?? 0), 0) / a.length, n: a.length, parts };
}
/** Ritenzione (stessa posizione dopo ≥ 2 giorni) e comprensione del principio (posizione nuova dopo un errore). */
export function retention(alog) {
  const del = (alog || []).filter(x => x.gap != null && x.gap >= 2 && x.k !== 'sib'), sib = (alog || []).filter(x => x.k === 'sib');
  const f = a => a.length >= 5 ? { v: a.filter(x => x.ok).length / a.length, low: wilsonLow(a.filter(x => x.ok).length, a.length), n: a.length } : null;
  return { ret: f(del), prin: f(sib) };
}

/* ---------------- Rilevatore delle debolezze ---------------- */

export const WD_STATES = { sospetta: 'Sospetta', confermata: 'Confermata', allenamento: 'In allenamento', test: 'Test di controllo', verifica: 'Verifica a distanza', superata: 'Superata', ricaduta: 'Ricaduta' };
export const WD = { minN: 8, gap: 80, z: 2.33, train: 25, minDays: 2, testN: 10, testPass: 7, verDays: 7, verN: 6, verPass: 5, maxActive: 2 };

/**
 * Debolezze statistiche: un tema la cui stima è sotto l'intelligenza tattica complessiva
 * di almeno WD.gap punti E in modo significativo (z = distacco / √(rdₜ² + errore²) ≥ 2,33, cioè 99% unilaterale: i temi sono 24, quindi una soglia al 95% darebbe in media più di un falso allarme per allievo).
 * Sotto la soglia di significatività il tema è solo "sospetto": serve misurarlo ancora, non allenarlo di più.
 * Le occasioni mancate nelle partite (gameMiss ≥ 3 con almeno metà mancate) rendono sospetto anche un tema che nei puzzle va bene.
 */
export function detectWeak(tp, now, gameMiss = {}) {
  const all = tisScore(tp, now); if (!all) return [];
  const out = [];
  for (const t of PROFILE_TOPICS) {
    const st = tp?.[t], gm = gameMiss[t];
    const gameFlag = gm && gm.n >= 3 && gm.miss / gm.n >= 0.5;
    if (!st || st.n < WD.minN) { if (gameFlag) out.push({ t, level: 'sospetta', gap: null, z: null, why: `nelle partite ne hai mancate ${gm.miss} su ${gm.n}` }); continue; }
    const rd = rdNow(st, now), gap = all.v - st.mu, z = gap / Math.sqrt(rd * rd + all.se * all.se);
    if (gap >= WD.gap && z >= WD.z) out.push({ t, level: 'confermata', gap: Math.round(gap), z: +z.toFixed(2), why: `${Math.round(gap)} punti sotto la tua media, z = ${z.toFixed(1)}` });
    else if ((gap >= WD.gap && z >= 0.8) || gameFlag) out.push({ t, level: 'sospetta', gap: Math.round(gap), z: +z.toFixed(2), why: gameFlag ? `nei puzzle regge, ma nelle partite ne hai mancate ${gm.miss} su ${gm.n}` : `${Math.round(gap)} punti sotto la media, ma non ancora significativo (z = ${z.toFixed(1)})` });
  }
  return out.sort((a, b) => (b.level === 'confermata') - (a.level === 'confermata') || (b.z ?? 0) - (a.z ?? 0));
}

/** Temi correlati deboli o poco misurati: indicano un'idea comune da rivedere. */
export function relatedCheck(t, tp, now) {
  const all = tisScore(tp, now);
  return (RELATED[t] || []).map(r => { const st = tp?.[r]; return { t: r, n: st?.n || 0, mu: st ? Math.round(st.mu) : null, weak: !!(all && st && st.n >= 5 && all.v - st.mu >= WD.gap / 2) }; });
}

/**
 * Stato di una debolezza: rilevamento → allenamento mirato → test di controllo → verifica a distanza → superata (o ricaduta).
 * `wd` = { [tema]: {state, at, base:{mu, gap, d}, trained, test:{from, n, ok}, verAt, ver:{from,n,ok}, rounds, doneAt} }.
 * `atts` = tentativi registrati dopo l'ultimo passaggio (si usano quelli con k 'wd', 'test', 'ver' e il tema giusto).
 * Probabilità di dichiarare superata una debolezza che non è migliorata (riuscita vera 50% alla difficoltà di partenza):
 * test ≥ 7/10 (17%) e verifica ≥ 5/6 (11%), insieme circa 2%.
 */
export function wdStep(wd, tp, alog, now, gameMiss = {}) {
  const out = { ...(wd || {}) }, found = detectWeak(tp, now, gameMiss), byT = Object.fromEntries(found.map(x => [x.t, x]));
  const events = [];
  const since = (t, from, k) => (alog || []).filter(a => a.t >= from && (a.tp || []).includes(t) && (!k || a.k === k));
  for (const t of Object.keys(out)) {
    const w = { ...out[t] }, f = byT[t], st = tp?.[t];
    if (w.state === 'sospetta') { if (f?.level === 'confermata') { Object.assign(w, { state: 'allenamento', confirmedAt: now, base: { mu: Math.round(st.mu), gap: f.gap, d: Math.round(st.mu) } }); events.push([t, 'confermata']); } else if (!f) { delete out[t]; events.push([t, 'archiviata']); continue; } }
    if (w.state === 'allenamento') {
      w.trained = since(t, w.confirmedAt || w.at, 'wd').length;
      if (w.trained >= WD.train && now - (w.confirmedAt || w.at) >= WD.minDays * DAY) { w.state = 'test'; w.test = { from: now, n: 0, ok: 0 }; events.push([t, 'test']); }
    }
    if (w.state === 'test') {
      const a = since(t, w.test.from, 'test'); w.test = { ...w.test, n: a.length, ok: a.filter(x => x.ok).length };
      if (a.length >= WD.testN) {
        const okN = a.slice(0, WD.testN).filter(x => x.ok).length;
        if (okN >= WD.testPass) { w.state = 'verifica'; w.verAt = now + WD.verDays * DAY; w.ver = { from: w.verAt, n: 0, ok: 0 }; events.push([t, 'test superato']); }
        else { w.state = 'allenamento'; w.confirmedAt = now; w.rounds = (w.rounds || 0) + 1; w.trained = 0; events.push([t, 'test non superato']); }
      }
    }
    if (w.state === 'verifica' && now >= w.verAt) {
      const a = since(t, w.ver.from, 'ver'); w.ver = { ...w.ver, n: a.length, ok: a.filter(x => x.ok).length };
      if (a.length >= WD.verN) {
        const okN = a.slice(0, WD.verN).filter(x => x.ok).length;
        if (okN >= WD.verPass && f?.level !== 'confermata') { w.state = 'superata'; w.doneAt = now; events.push([t, 'superata']); }
        else { w.state = 'allenamento'; w.confirmedAt = now; w.rounds = (w.rounds || 0) + 1; w.trained = 0; events.push([t, 'ricaduta']); }
      }
    }
    if (w.state === 'superata' && f?.level === 'confermata') { Object.assign(w, { state: 'allenamento', relapse: (w.relapse || 0) + 1, confirmedAt: now, trained: 0, base: { mu: Math.round(st.mu), gap: f.gap, d: Math.round(st.mu) } }); events.push([t, 'ricaduta']); }
    out[t] = w;
  }
  const active = () => Object.values(out).filter(w => ['allenamento', 'test', 'verifica'].includes(w.state)).length;
  for (const f of found) {
    if (out[f.t]) continue;
    if (f.level === 'confermata' && active() < WD.maxActive) { out[f.t] = { state: 'allenamento', at: now, confirmedAt: now, base: { mu: Math.round(tp[f.t].mu), gap: f.gap, d: Math.round(tp[f.t].mu) }, trained: 0, why: f.why }; events.push([f.t, 'confermata']); }
    else if (f.level === 'sospetta' || f.level === 'confermata') { out[f.t] = { state: 'sospetta', at: now, why: f.why }; events.push([f.t, 'sospetta']); }
  }
  return { wd: out, events };
}

/** Progresso di una debolezza: quota del distacco iniziale recuperata (0–1). */
export function wdProgress(t, w, tp) {
  if (!w?.base?.gap || !tp?.[t]) return null;
  return Math.max(0, Math.min(1, (tp[t].mu - w.base.mu) / w.base.gap));
}

/**
 * Voci di sessione per le debolezze attive.
 * - allenamento: tema debole alla difficoltà di circa 70% di riuscita (stima − 150), più un tema correlato ogni 3;
 * - test e verifica: esercizi mai visti alla difficoltà di partenza (base.d), sempre uguale, così il confronto è equo.
 */
export function wdItems(wd, tp, now, n) {
  const items = [];
  for (const [t, w] of Object.entries(wd || {})) {
    if (w.state === 'allenamento') {
      const mu = Math.round(tp?.[t]?.mu ?? w.base?.mu ?? 900), rel = RELATED[t] || [];
      for (let i = 0; i < n; i++) {
        if (i % 3 === 2 && rel.length) { const r = rel[(i / 3 | 0) % rel.length]; items.push({ type: 'tactic', topic: r, target: Math.round((tp?.[r]?.mu ?? mu) - 150), wd: t, k: 'wd', why: `Collegato alla debolezza ${t}: stessa idea, altro tema` }); }
        else items.push({ type: 'tactic', topic: t, target: mu - 150, wd: t, k: 'wd', why: `Debolezza confermata: ${w.why || 'tema sotto la tua media'}` });
      }
    }
    if (w.state === 'test') for (let i = w.test?.n || 0; i < WD.testN; i++) items.push({ type: 'tactic', topic: t, target: w.base.d, wd: t, k: 'test', fixed: true, why: `Test di controllo ${i + 1}/${WD.testN}: esercizio mai visto alla difficoltà di partenza` });
    if (w.state === 'verifica' && now >= w.verAt) for (let i = w.ver?.n || 0; i < WD.verN; i++) items.push({ type: 'tactic', topic: t, target: w.base.d, wd: t, k: 'ver', fixed: true, why: `Verifica a distanza ${i + 1}/${WD.verN}: è passata almeno una settimana` });
    if (w.state === 'sospetta') for (let i = 0; i < Math.min(3, n); i++) items.push({ type: 'tactic', topic: t, target: Math.round(tp?.[t]?.mu ?? 900), k: 'meas', why: 'Tema sospetto: servono altre prove per capire se è davvero debole' });
  }
  return items;
}

/* ---------------- Ripetizione: stessa posizione o posizione nuova ---------------- */

/**
 * Per una scheda sbagliata almeno una volta, i ripassi alternano la stessa posizione e una posizione nuova con lo stesso tema:
 * così si distingue il ricordo della posizione dalla comprensione del principio.
 */
export function reviewVariant(card) {
  if (!card || !(card.lapses > 0)) return 'same';
  return (card.h?.length || 0) % 2 === 0 ? 'sibling' : 'same';
}
/** Un esercizio mai visto con un tema in comune e difficoltà vicina (entro 150, poi il più vicino). */
export function pickSibling(pool, topics, d, seen) {
  const c = (pool || []).filter(x => !seen.has(x.id) && (x.topics || []).some(t => (topics || []).includes(t)));
  if (!c.length) return null;
  return c.reduce((b, x) => Math.abs(x.d - d) < Math.abs(b.d - d) ? x : b);
}

/* ---------------- Calcolo profondo ---------------- */

/**
 * Parti di una prova del Processo completo, valutate separatamente.
 * steps = semimosse inserite con ok (giudicate da Stockfish), own = mossa tua; sol = variante di riferimento.
 * - first: la prima mossa è giusta;
 * - line: semimosse corrette prima del primo errore / semimosse inserite (1 se tutta corretta e lunga almeno min(3, soluzione));
 * - def: risposte dell'avversario corrette (le migliori difese) / risposte inserite;
 * - vis: profondità visualizzata senza errori, rispetto alla lunghezza della soluzione (massimo 1);
 * - cand, eval: dalle candidate e dal giudizio finale.
 */
export function calcParts(steps, sol, cand, evalScore) {
  const st = steps || [], fb = st.findIndex(x => !x.ok);
  const good = fb < 0 ? st.length : fb;
  const opp = st.filter(x => !x.own), oppOk = st.filter((x, i) => !x.own && (fb < 0 || i < fb)).length;
  return {
    first: st.length ? (st[0].ok ? 1 : 0) : 0,
    line: fb < 0 ? (st.length >= Math.min(3, sol.length) ? 1 : 0.7) : fb / Math.max(1, st.length) * 0.6,
    def: opp.length ? oppOk / opp.length : null,
    vis: Math.min(1, good / Math.max(1, sol.length)),
    cand, eval: evalScore, plies: good,
  };
}

/* ---------------- Dalle partite: occasioni tattiche ---------------- */

/**
 * Una posizione della tua partita è un'occasione tattica se la mossa migliore vale almeno 20 punti percentuali
 * di probabilità di vittoria più della seconda e porta ad almeno il 60%: una sola mossa cambia la partita.
 * È trovata se hai giocato la migliore o una mossa entro 3 punti.
 * @param {{wBest:number, wSecond:number|null, wPlayed:number|null, played:string, best:string, accept?:string[]}} o probabilità dal punto di vista di chi muove
 */
export function opportunity(o) {
  if (o.wSecond == null || o.wBest < 60 || o.wBest - o.wSecond < 20) return null;
  const found = o.played === o.best || (o.accept || []).includes(o.played) || (o.wPlayed != null && o.wBest - o.wPlayed <= 3);
  return { found };
}

/** Trasferimento: occasioni trovate in partita contro riuscita nei puzzle degli stessi temi. */
export function transferStats(opps, tp) {
  const a = opps || [], n = a.length, found = a.filter(x => x.found).length;
  const by = {};
  for (const o of a) for (const t of (o.topics?.length ? o.topics : ['altro'])) { const x = by[t] || { n: 0, found: 0 }; by[t] = { n: x.n + 1, found: x.found + (o.found ? 1 : 0) }; }
  let pw = 0, ps = 0;
  for (const [t, x] of Object.entries(by)) { const r = tp?.[t]?.recent; if (!r?.length) continue; pw += x.n; ps += x.n * r.filter(v => v >= 0.75).length / r.length; }
  const puzzle = pw ? ps / pw : null, hit = n ? found / n : null;
  const miss = {}; for (const [t, x] of Object.entries(by)) miss[t] = { n: x.n, miss: x.n - x.found };
  return { n, found, hit, low: n ? wilsonLow(found, n) : null, puzzle, ratio: n >= 5 && puzzle ? hit / puzzle : null, by, miss, enough: n >= 5 };
}

/* ---------------- Storico settimanale degli indicatori ---------------- */

export function weekKey(now) {
  const d = new Date(now); d.setHours(12, 0, 0, 0); const wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
/** Salva i valori della settimana (la riga della settimana corrente viene sostituita), al massimo 104 settimane. */
export function cogSnapshot(hist, vals, now) {
  const w = weekKey(now), row = { w, ...Object.fromEntries(Object.entries(vals).filter(([, v]) => v != null).map(([k, v]) => [k, Math.round(v * 1000) / 1000])) };
  return [...(hist || []).filter(x => x.w !== w), row].slice(-104);
}

/* ---------------- Dove si interrompe il calcolo ---------------- */

/** Distribuzione degli errori per mossa del risolutore (1 = prima mossa) e tipi di errore, sugli ultimi 200 tentativi. */
export function breakPoints(alog) {
  const a = (alog || []).slice(-200).filter(x => !x.ok && x.ft !== 'aiuto' && x.ft !== 'rinuncia');
  const at = {}; for (const x of a) { const k = Math.min(x.sk + 1, 4); at[k] = (at[k] || 0) + 1; }
  const types = {}; for (const x of (alog || []).slice(-200)) if (x.ft) types[x.ft] = (types[x.ft] || 0) + 1;
  return { n: a.length, at, types };
}
