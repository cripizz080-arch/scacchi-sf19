import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PROFILE_TOPICS, REQUESTED_THEMES, failType, attemptScore, themeUpdate, themeRow, tisScore, calcAccuracy, patternRecognition,
  deepCalc, retention, detectWeak, wdStep, wdItems, wdProgress, WD, reviewVariant, pickSibling, calcParts, opportunity,
  transferStats, cogSnapshot, weekKey, breakPoints, relatedCheck, seedThemes,
} from '../app/src/train/cogn.js';
import { status } from '../app/src/train/model.js';

const DAY = 864e5, T0 = Date.parse('2026-12-01T10:00:00');
// generatore deterministico
function rng(seed) { let s = seed >>> 0; return () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; }; }
const pSolve = (lvl, d) => 1 / (1 + 10 ** ((d - lvl) / 400));
/** Un tentativo simulato di un allievo con livello vero `lvl` su un esercizio di difficoltà d. */
function att(r, t, topic, lvl, d, k = 'new', extra = {}) {
  const ok = r() < pSolve(lvl, d), sm = 2, sk = ok ? 2 : (r() < 0.4 ? 1 : 0);
  const a = { t, id: 'x' + Math.floor(r() * 1e9), tp: [topic], d, ok, sm, sk, ms: 15000, ms1: ok ? 8000 : 12000, k, ...extra };
  a.ft = failType({ ok, sk, wrongMs: 9000 }); a.sc = attemptScore(a); return a;
}

test('i 20 temi richiesti sono tutti coperti dal profilo', () => {
  assert.equal(REQUESTED_THEMES.length, 20);
  for (const [, ts] of REQUESTED_THEMES) for (const t of ts) assert.ok(PROFILE_TOPICS.includes(t), t);
  assert.equal(PROFILE_TOPICS.length, 24);
});

test('tipo di errore ricavato dai fatti del tentativo', () => {
  assert.equal(failType({ ok: true, sk: 2 }), null);
  assert.equal(failType({ ok: false, sk: 0, hint: true }), 'aiuto');
  assert.equal(failType({ ok: false, sk: 1 }), 'calcolo');
  assert.equal(failType({ ok: false, sk: 0, shown: true }), 'rinuncia');
  assert.equal(failType({ ok: false, sk: 0, wrongMs: 2000 }), 'impulsivo');
  assert.equal(failType({ ok: false, sk: 0, wrongMs: 20000 }), 'motivo');
  assert.equal(attemptScore({ ok: false, sk: 1 }), 0.25);
  assert.equal(attemptScore({ ok: true, tutor: true }), 0.6);
});

test('profilo per tema: la stima sale con esercizi difficili risolti, i temi multipli pesano meno', () => {
  let tp = {};
  for (let i = 0; i < 8; i++) tp = themeUpdate(tp, { t: T0 + i * 60000, tp: ['fork'], d: 1400, ok: true, sc: 1, ms: 9000, ms1: 5000 });
  assert.ok(tp.fork.mu > 1250, String(tp.fork.mu));
  assert.equal(tp.fork.fast, 8);
  let a = {}, b = {};
  a = themeUpdate(a, { t: T0, tp: ['skewer'], d: 1000, ok: true, sc: 1 });
  b = themeUpdate(b, { t: T0, tp: ['skewer', 'pin-abs'], d: 1000, ok: true, sc: 1 });
  assert.ok(a.skewer.mu - 1000 > b.skewer.mu - 1000);
  const c = themeUpdate({}, { t: T0, tp: ['xray'], d: 900, ok: true, sc: 1, gap: 3, k: 'sib' });
  assert.deepEqual(c.xray.del, { n: 1, ok: 1 }); assert.deepEqual(c.xray.sib, { n: 1, ok: 1 });
  assert.equal(themeUpdate({}, { t: T0, tp: ['altro'], d: 900, ok: true, sc: 1 }).altro, undefined);
});

test('una serie fortunata non diventa competenza consolidata', () => {
  let tp = {}; const log = [];
  for (let i = 0; i < 5; i++) { const a = { t: T0 + i * 1000, tp: ['overload'], d: 900, ok: true, sc: 1, ms: 9000 }; log.push(a); tp = themeUpdate(tp, a); }
  const row = themeRow('overload', tp.overload, log, [], T0 + DAY);
  assert.equal(row.lucky, true);
  assert.notEqual(row.status, 'acquisita');
  // consolidata: tante prove, giorni diversi, verifica superata
  let tp2 = {}; const log2 = [];
  for (let i = 0; i < 16; i++) { const a = { t: T0 + Math.floor(i / 6) * DAY + i * 1000, tp: ['fork'], d: 900, ok: i !== 3, sc: i !== 3 ? 1 : 0, ms: 9000, k: i === 15 ? 'ver' : 'new' }; log2.push(a); tp2 = themeUpdate(tp2, a); }
  assert.equal(status(tp2.fork, T0 + 3 * DAY), 'acquisita');
  assert.equal(themeRow('fork', tp2.fork, log2, [], T0 + 3 * DAY).lucky, false);
});

test('intelligenza tattica: media pesata per la precisione, nulla con meno di 3 temi', () => {
  assert.equal(tisScore({ fork: { mu: 1000, rd: 100, n: 6 } }, T0), null);
  const tp = { fork: { mu: 1200, rd: 60, n: 30, last: T0 }, skewer: { mu: 800, rd: 200, n: 6, last: T0 }, 'pin-abs': { mu: 1000, rd: 100, n: 10, last: T0 } };
  const s = tisScore(tp, T0);
  assert.ok(s.v > 1100 && s.v < 1200, String(s.v));   // pesa di più il tema misurato meglio
  assert.equal(s.themes, 3);
});

test('indicatori di calcolo e riconoscimento con le loro soglie minime', () => {
  const log = Array.from({ length: 12 }, (_, i) => ({ sm: 3, sk: i < 6 ? 3 : 1, ms1: i % 2 ? 5000 : 15000, ok: i < 6 }));
  assert.ok(Math.abs(calcAccuracy(log).v - (6 * 3 + 6 * 1) / 36) < 1e-9);
  assert.equal(calcAccuracy(log.slice(0, 9)), null);
  assert.equal(patternRecognition(log), null);           // meno di 20
  const pr = patternRecognition([...log, ...log]);
  assert.equal(pr.v, 0.5);
});

test('ritenzione e comprensione del principio sono separate', () => {
  const log = [
    ...Array.from({ length: 6 }, () => ({ gap: 3, ok: true, k: 'rev' })),
    ...Array.from({ length: 6 }, (_, i) => ({ k: 'sib', ok: i < 2 })),
  ];
  const r = retention(log);
  assert.equal(r.ret.v, 1); assert.ok(Math.abs(r.prin.v - 1 / 3) < 1e-9);
});

test('calcolo profondo: le parti sono valutate separatamente', () => {
  const steps = [{ own: true, ok: true }, { own: false, ok: true }, { own: true, ok: true }, { own: false, ok: false }, { own: true, ok: true }];
  const p = calcParts(steps, ['a', 'b', 'c', 'd', 'e'], 1, 0.4);
  assert.equal(p.first, 1); assert.equal(p.def, 0.5); assert.equal(p.plies, 3); assert.ok(Math.abs(p.vis - 0.6) < 1e-9);
  assert.ok(p.line < 0.6);
  const bad = calcParts([{ own: true, ok: false }], ['a', 'b', 'c'], 0, 0);
  assert.equal(bad.first, 0); assert.equal(bad.def, null);
  assert.equal(deepCalc([p, p]), null);
  assert.ok(deepCalc([p, p, p]).v > 0.5);
});

test('ripassi: stessa posizione e posizione nuova alternate dopo un errore', () => {
  assert.equal(reviewVariant({ lapses: 0, h: [1, 2] }), 'same');
  assert.equal(reviewVariant({ lapses: 1, h: [1] }), 'same');
  assert.equal(reviewVariant({ lapses: 1, h: [1, 2] }), 'sibling');
  const pool = [{ id: 'a', d: 900, topics: ['fork'] }, { id: 'b', d: 1300, topics: ['fork'] }, { id: 'c', d: 950, topics: ['pin-abs'] }, { id: 'd', d: 1000, topics: ['fork', 'double'] }];
  assert.equal(pickSibling(pool, ['fork'], 950, new Set(['a'])).id, 'd');
  assert.equal(pickSibling(pool, ['xray'], 950, new Set()), null);
});

test('occasioni tattiche nelle partite e indice di trasferimento', () => {
  assert.equal(opportunity({ wBest: 80, wSecond: 70, played: 'a', best: 'b' }), null);       // non è un'occasione unica
  assert.equal(opportunity({ wBest: 55, wSecond: 20, played: 'a', best: 'b' }), null);       // non porta in vantaggio
  assert.deepEqual(opportunity({ wBest: 85, wSecond: 50, played: 'b', best: 'b' }), { found: true });
  assert.deepEqual(opportunity({ wBest: 85, wSecond: 50, wPlayed: 30, played: 'x', best: 'b' }), { found: false });
  const tp = { fork: { recent: [1, 1, 1, 1, 0.25, 1, 1, 1] } };
  const opps = [...Array(4).fill({ topics: ['fork'], found: false }), ...Array(2).fill({ topics: ['fork'], found: true })];
  const s = transferStats(opps, tp);
  assert.equal(s.n, 6); assert.ok(Math.abs(s.hit - 1 / 3) < 1e-9); assert.ok(Math.abs(s.puzzle - 7 / 8) < 1e-9);
  assert.ok(s.ratio < 0.5); assert.deepEqual(s.miss.fork, { n: 6, miss: 4 });
  assert.equal(transferStats(opps.slice(0, 3), tp).ratio, null);
});

/* ---- Rilevatore delle debolezze, con allievi simulati ---- */

function simulate(levels, nAtt, seed) {
  const r = rng(seed); let tp = {}; const log = [];
  for (let i = 0; i < nAtt; i++) {
    const t = PROFILE_TOPICS[Math.floor(r() * PROFILE_TOPICS.length)], est = tp[t]?.mu ?? 1000;
    const a = att(r, T0 + Math.floor(i / 60) * DAY + i * 20000, t, levels[t], Math.round(est - 150 + (r() - 0.5) * 200));
    log.push(a); tp = themeUpdate(tp, a);
  }
  return { tp, log, now: T0 + Math.ceil(nAtt / 60) * DAY };
}

test('rileva una debolezza vera (sovraccarico 750 contro 1100 negli altri temi)', () => {
  const lv = Object.fromEntries(PROFILE_TOPICS.map(t => [t, 1100])); lv.overload = 750;
  let hits = 0;
  for (let s = 1; s <= 10; s++) { const { tp, now } = simulate(lv, 900, s); const w = detectWeak(tp, now); if (w.some(x => x.t === 'overload' && x.level === 'confermata')) hits++; }
  assert.ok(hits >= 8, `rilevata in ${hits}/10`);
});

test('pochi falsi allarmi quando tutti i temi sono allo stesso livello', () => {
  const lv = Object.fromEntries(PROFILE_TOPICS.map(t => [t, 1000]));
  let falsi = 0;
  for (let s = 1; s <= 20; s++) { const { tp, now } = simulate(lv, 900, 100 + s); falsi += detectWeak(tp, now).filter(x => x.level === 'confermata').length; }
  assert.ok(falsi / 20 < 0.6, `in media ${falsi / 20} temi confermati per allievo, su 24`);
});

test('le occasioni mancate in partita rendono sospetto un tema', () => {
  const lv = Object.fromEntries(PROFILE_TOPICS.map(t => [t, 1000]));
  const { tp, now } = simulate(lv, 600, 7);
  const w = detectWeak(tp, now, { fork: { n: 4, miss: 3 } });
  assert.ok(w.some(x => x.t === 'fork' && x.level === 'sospetta' && /partite/.test(x.why)));
});

test('debolezza: rilevamento, allenamento, test, verifica a distanza, superata', () => {
  const tp = Object.fromEntries(PROFILE_TOPICS.slice(0, 6).map(t => [t, { mu: 1100, rd: 60, n: 40, last: T0, recent: [] }]));
  tp.overload = { mu: 800, rd: 60, n: 30, last: T0, recent: [] };
  let now = T0, { wd, events } = wdStep({}, tp, [], now);
  assert.equal(wd.overload.state, 'allenamento'); assert.deepEqual(events[0], ['overload', 'confermata']);
  assert.equal(wd.overload.base.d, 800);
  const items = wdItems(wd, tp, now, 6);
  assert.ok(items.filter(x => x.topic === 'overload').length >= 4 && items.some(x => x.topic !== 'overload'));
  // 25 esercizi mirati in due giorni
  const log = []; for (let i = 0; i < 25; i++) log.push({ t: now + 1000 + i, tp: ['overload'], k: 'wd', ok: true });
  ({ wd } = wdStep(wd, tp, log, now + DAY)); assert.equal(wd.overload.state, 'allenamento');   // troppo presto
  now += 2 * DAY; tp.overload = { ...tp.overload, mu: 1000 };
  ({ wd } = wdStep(wd, tp, log, now)); assert.equal(wd.overload.state, 'test');
  const tests = wdItems(wd, tp, now, 6).filter(x => x.k === 'test');
  assert.equal(tests.length, WD.testN); assert.ok(tests.every(x => x.target === 800 && x.fixed));
  for (let i = 0; i < 10; i++) log.push({ t: now + 10 + i, tp: ['overload'], k: 'test', ok: i < 8 });
  ({ wd } = wdStep(wd, tp, log, now + 100)); assert.equal(wd.overload.state, 'verifica');
  assert.equal(wdItems(wd, tp, now + DAY, 6).filter(x => x.k === 'ver').length, 0);   // non prima di una settimana
  now += 8 * DAY;
  for (let i = 0; i < 6; i++) log.push({ t: now + i, tp: ['overload'], k: 'ver', ok: i !== 2 });
  ({ wd, events } = wdStep(wd, tp, log, now + 10)); assert.equal(wd.overload.state, 'superata'); assert.deepEqual(events.at(-1), ['overload', 'superata']);
  assert.ok(Math.abs(wdProgress('overload', wd.overload, tp) - Math.min(1, 200 / wd.overload.base.gap)) < 1e-9);
});

test('debolezza: test non superato torna all’allenamento; ricaduta dopo la verifica', () => {
  const tp = Object.fromEntries(PROFILE_TOPICS.slice(0, 6).map(t => [t, { mu: 1100, rd: 60, n: 40, last: T0, recent: [] }]));
  tp.xray = { mu: 800, rd: 60, n: 30, last: T0, recent: [] };
  let { wd } = wdStep({}, tp, [], T0); const log = [];
  for (let i = 0; i < 25; i++) log.push({ t: T0 + 1 + i, tp: ['xray'], k: 'wd', ok: true });
  ({ wd } = wdStep(wd, tp, log, T0 + 3 * DAY)); assert.equal(wd.xray.state, 'test');
  for (let i = 0; i < 10; i++) log.push({ t: T0 + 3 * DAY + 1 + i, tp: ['xray'], k: 'test', ok: i < 5 });
  ({ wd } = wdStep(wd, tp, log, T0 + 3 * DAY + 100)); assert.equal(wd.xray.state, 'allenamento'); assert.equal(wd.xray.rounds, 1);
});

test('una debolezza che non migliora quasi mai risulta superata (simulazione)', () => {
  // allievo che resta a 800 sul tema: il percorso test + verifica deve fermarlo quasi sempre
  let passed = 0;
  for (let s = 1; s <= 200; s++) {
    const r = rng(s); let okT = 0, okV = 0;
    for (let i = 0; i < WD.testN; i++) if (r() < pSolve(800, 800)) okT++;
    for (let i = 0; i < WD.verN; i++) if (r() < pSolve(800, 800)) okV++;
    if (okT >= WD.testPass && okV >= WD.verPass) passed++;
  }
  assert.ok(passed / 200 < 0.06, `superata per caso ${passed}/200`);
  // allievo migliorato davvero (+300 sul tema): passa spesso
  let good = 0;
  for (let s = 1; s <= 200; s++) {
    const r = rng(1000 + s); let okT = 0, okV = 0;
    for (let i = 0; i < WD.testN; i++) if (r() < pSolve(1100, 800)) okT++;
    for (let i = 0; i < WD.verN; i++) if (r() < pSolve(1100, 800)) okV++;
    if (okT >= WD.testPass && okV >= WD.verPass) good++;
  }
  assert.ok(good / 200 > 0.5, `superata ${good}/200`);
});

test('al massimo 2 debolezze in allenamento insieme, le altre restano sospette', () => {
  const tp = Object.fromEntries(PROFILE_TOPICS.slice(0, 8).map(t => [t, { mu: 1200, rd: 50, n: 40, last: T0, recent: [] }]));
  for (const t of ['overload', 'xray', 'clearance']) tp[t] = { mu: 800, rd: 50, n: 30, last: T0, recent: [] };
  const { wd } = wdStep({}, tp, [], T0);
  assert.equal(Object.values(wd).filter(w => w.state === 'allenamento').length, 2);
  assert.equal(Object.values(wd).filter(w => w.state === 'sospetta').length, 1);
  assert.ok(relatedCheck('overload', tp, T0).length >= 2);
});

test('storico settimanale e punti di interruzione del calcolo', () => {
  const h = cogSnapshot(cogSnapshot([], { tis: 1000 }, T0), { tis: 1010, calc: 0.5 }, T0 + 3600e3);
  assert.equal(h.length, 1); assert.equal(h[0].tis, 1010);
  assert.equal(weekKey(Date.parse('2026-12-03T10:00:00')), '2026-11-30');
  const b = breakPoints([{ ok: false, sk: 0, ft: 'motivo' }, { ok: false, sk: 1, ft: 'calcolo' }, { ok: false, sk: 1, ft: 'calcolo' }, { ok: true, sk: 2 }]);
  assert.deepEqual(b.at, { 1: 1, 2: 2 }); assert.equal(b.types.calcolo, 2);
});

test('stima iniziale dai vecchi contatori: ordine giusto, incertezza alta, nessuna debolezza confermata', () => {
  const tstat = { fork: { n: 40, ok: 34, recent: [1,1,1,1,1,1,1,1,1,1,1,1,0,1,1] }, overload: { n: 20, ok: 6, recent: [0,0,1,0,0,1,0,0,1,0,0,0,1,0,0] }, skewer: { n: 30, ok: 21, recent: [1,0,1,1,1,0,1,1,1,0,1,1,1,0,1] }, altro: { n: 5, ok: 1 } };
  const tp = seedThemes(tstat, 1000, T0);
  assert.ok(tp.fork.mu > tp.skewer.mu && tp.skewer.mu > tp.overload.mu);
  assert.equal(tp.altro, undefined); assert.equal(tp.fork.rd, 200); assert.equal(tp.fork.n, 10);
  assert.ok(!detectWeak(tp, T0).some(x => x.level === 'confermata'));
  assert.deepEqual(seedThemes({}, 1000, T0), {});
});
