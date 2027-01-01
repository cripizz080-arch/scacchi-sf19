import test from 'node:test';
import assert from 'node:assert/strict';
import * as L from '../app/v5/lab5.js';

const DAY = 864e5, T0 = Date.UTC(2027, 0, 1, 10);
const base = () => ({ mu: 1100, cards: {}, log: [], days: {}, seen: [], lab: L.newLab() });

test('record aggiorna cella, fiducia e ripasso', () => {
  let st = base();
  st = L.record(st, { kind: 'fp', pattern: 'fork', id: 'a', d: 1100, ok: false, ms: 9000, conf: 3, chosen: 'double' }, T0, st.mu);
  const c = st.lab.cells['fork|ric'];
  assert.equal(c.n, 1); assert.ok(c.mu < 1000);
  assert.equal(st.lab.confus.fork.double, 1);
  assert.ok(st.cards.a, 'un errore entra nel ripasso');
  assert.equal(st.lab.hab.sure.n, 1); assert.equal(st.lab.hab.sure.k, 1);
  assert.equal(st.log.at(-1).topic, 'lab:fp');
  assert.equal(st.lab.first.n, 1);
});

test('la padronanza richiede posizioni e giorni diversi', () => {
  let st = base();
  for (let i = 0; i < 6; i++) st = L.record(st, { kind: 'cond', pattern: 'pin-abs', id: 'same', d: 1000, ok: true, ms: 5000 }, T0 + i * 1000, st.mu);
  assert.notEqual(L.mastery(st.lab.cells['pin-abs|cond'], T0).s, 'consolidato', 'la stessa posizione ripetuta non basta');
  for (let i = 0; i < 5; i++) st = L.record(st, { kind: 'cond', pattern: 'pin-abs', id: 'p' + i, d: 1000, ok: true, ms: 5000 }, T0 + i * DAY, st.mu);
  assert.equal(L.mastery(st.lab.cells['pin-abs|cond'], T0 + 5 * DAY).s, 'consolidato');
  st = L.record(st, { kind: 'cond', pattern: 'pin-abs', id: 'p9', d: 1000, ok: false, ms: 5000 }, T0 + 6 * DAY, st.mu);
  assert.equal(L.mastery(st.lab.cells['pin-abs|cond'], T0 + 6 * DAY).s, 'da verificare', 'un errore dopo la padronanza chiede una verifica');
});

test('calibrazione: sovrastima rilevata', () => {
  let st = base();
  for (let i = 0; i < 20; i++) st = L.record(st, { kind: 'works', pattern: 'fork', id: 'w' + i, d: 1000, ok: i % 2 === 0, ms: 4000, conf: 3, truth: true, said: i % 2 === 0 }, T0 + i, st.mu);
  const c = L.calibration(st.lab);
  assert.equal(c.n, 20); assert.ok(c.over > 0.4, 'sicuro al 95% ma giusto al 50%');
  const m = L.metrics(st, T0 + 100).find(x => x.k === 'cal');
  assert.match(m.extra, /sovrastim/);
});

test('abitudini: compaiono solo con abbastanza osservazioni', () => {
  let st = base();
  for (let i = 0; i < 5; i++) st = L.record(st, { kind: 'cand', pattern: 'cand', id: 'c' + i, d: 1000, ok: false, ms: 4000, tempted: true }, T0 + i, st.mu);
  assert.equal(L.habits(st.lab).find(h => h.k === 'anchor').flag, false);
  for (let i = 5; i < 10; i++) st = L.record(st, { kind: 'cand', pattern: 'cand', id: 'c' + i, d: 1000, ok: false, ms: 4000, tempted: true }, T0 + i, st.mu);
  assert.equal(L.habits(st.lab).find(h => h.k === 'anchor').flag, true);
  st = L.observe(st, { type: 'line', len: 5, ok: false, failAt: 2 });
  assert.equal(st.lab.hab.closure.k, 1);
});

test('planKinds alterna i tipi e privilegia le abitudini segnalate', () => {
  let st = base();
  for (let i = 0; i < 10; i++) st = L.record(st, { kind: 'cand', pattern: 'cand', id: 'c' + i, d: 1000, ok: false, ms: 4000, tempted: true }, T0 + i, st.mu);
  const have = Object.fromEntries(Object.keys(L.KINDS).map(k => [k, true]));
  let s = 12345; const rnd = () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; };
  const seq = L.planKinds(st, 200, have, rnd);
  for (let i = 1; i < seq.length; i++) assert.notEqual(seq[i], seq[i - 1]);
  const count = k => seq.filter(x => x === k).length;
  assert.ok(count('cand') > count('mem'), 'più candidate quando la fissazione è segnalata');
  assert.deepEqual(L.planKinds(st, 3, { ...have, fp: false }, rnd, 'fp'), []);
});

test('fpOptions: il motivo vero, nessun tema escluso, alternative diverse', () => {
  const lab = L.newLab(); lab.confus.fork = { 'disc-check': 3 };
  const o = L.fpOptions(lab, 'fork', ['double'], 1200, () => 0.5);
  assert.equal(o.length, 4); assert.ok(o.includes('fork')); assert.ok(!o.includes('double'));
  assert.ok(o.includes('disc-check'), 'usa le confusioni passate'); assert.equal(new Set(o).size, 4);
});

test('metriche: 12 voci, tutte etichettate', () => {
  const m = L.metrics(base(), T0);
  assert.equal(m.length, 12);
  for (const x of m) { assert.ok(['misura', 'stima'].includes(x.kind)); assert.ok(x.def); }
});
