import { test } from 'node:test';
import assert from 'node:assert/strict';
import { newState, migrate, record, planSession, weakThemes, pick, adjust, calcPlies, summary, closeSession, streak, rankOf, expected, scoreOf, targetFor, openThemes, ORDER, DAY, weekStats, repeatRate } from '../app/v5/coach5.js';

const NOW = Date.UTC(2026, 11, 29, 10);
const themes = ORDER.slice();

test('rating sale con le risposte giuste e scende con quelle sbagliate', () => {
  let s = newState(1000);
  s = record(s, { id: 'a', topic: 'fork', d: 1000, ok: true, ms: 8000, exp: 20000 }, NOW);
  assert.ok(s.mu > 1000);
  const up = s.mu;
  s = record(s, { id: 'b', topic: 'fork', d: 1000, ok: false, ms: 8000 }, NOW + 1000);
  assert.ok(s.mu < up);
  assert.equal(s.th.fork.n, 2);
  assert.ok(s.cards.b, 'l’errore entra nel ripasso');
  assert.ok(!s.cards.a, 'il giusto non entra nel ripasso');
});

test('aiuto e lentezza contano', () => {
  assert.equal(scoreOf({ ok: true, hint: true }), 0);
  assert.equal(scoreOf({ ok: true, ms: 100000, exp: 20000 }), 0.75);
  assert.equal(scoreOf({ ok: true, ms: 10000, exp: 20000 }), 1);
  assert.ok(Math.abs(expected(1000, 1000) - 0.5) < 1e-9);
});

test('programma: ripasso solo se ci sono errori in scadenza, il resto va ai punti deboli', () => {
  const s = newState(1000);
  const p = planSession(s, { min: 20, now: NOW, themes, have: { calc: true, vis: true, threat: true } });
  assert.ok(!p.blocks.some(b => b.k === 'review'));
  const f = p.blocks.find(b => b.k === 'focus');
  assert.equal(f.n, 5 + 4);
  assert.equal(f.themes.length, 2);
  assert.deepEqual(p.blocks.map(b => b.k), ['warm', 'focus', 'calc', 'threat', 'test']);
  const q = planSession(s, { min: 20, now: NOW, themes, have: { calc: true, vis: true, threat: true, lab: true } });
  assert.deepEqual(q.blocks.map(b => b.k), ['warm', 'focus', 'calc', 'threat', 'lab', 'test'], 'il laboratorio entra quando i dati ci sono');
});

test('programma con errori da ripassare', () => {
  let s = newState(1000);
  s = record(s, { id: 'x1', topic: 'pin-abs', d: 900, ok: false, ms: 5000 }, NOW - 2 * DAY);
  const p = planSession(s, { min: 30, now: NOW, themes, have: { calc: true, vis: true, threat: true } });
  assert.equal(p.blocks.find(b => b.k === 'review').n, 1);
  assert.equal(p.min, 30);
});

test('i temi deboli sono quelli sotto il livello', () => {
  let s = newState(1200);
  s.th = { fork: { mu: 1300, n: 20, ok: 18, rec: Array(20).fill(1), last: NOW }, 'pin-abs': { mu: 900, n: 20, ok: 9, rec: Array(20).fill(0), last: NOW },
    mate1: { mu: 1250, n: 20, ok: 17, rec: Array(20).fill(1), last: NOW }, hanging: { mu: 1200, n: 20, ok: 15, rec: Array(20).fill(1), last: NOW } };
  const w = weakThemes(s, themes, NOW, 30);
  assert.equal(w[0].t, 'pin-abs');
  assert.ok(w.findIndex(x => x.t === 'pin-abs') < w.findIndex(x => x.t === 'fork'));
});

test('temi aperti crescono col livello', () => {
  assert.ok(openThemes(newState(700), themes).length < openThemes(newState(1500), themes).length);
});

test('scelta vicino alla difficoltà, senza ripetere', () => {
  const list = Array.from({ length: 50 }, (_, i) => ({ id: 'p' + i, d: 600 + i * 30 }));
  const r = () => 0;
  const x = pick(list, 1000, [], r);
  assert.ok(Math.abs(x.d - 1000) <= 90);
  const y = pick(list, 1000, [x.id], r);
  assert.notEqual(y.id, x.id);
});

test('scala adattiva e calcolo', () => {
  assert.equal(adjust(0, true, true), 35);
  assert.equal(adjust(0, false), -60);
  assert.equal(calcPlies(850), 3);
  assert.equal(calcPlies(1500), 7);
  assert.ok(targetFor(newState(1000), 'warm') < targetFor(newState(1000), 'test'));
});

test('resoconto e chiusura sessione', () => {
  let s = newState(1000);
  const res = [{ k: 'warm', ok: true, ms: 5000, topic: 'fork' }, { k: 'warm', ok: true, ms: 7000, topic: 'fork' }, { k: 'focus', ok: false, ms: 20000, topic: 'pin-abs' }, { k: 'focus', ok: false, ms: 9000, topic: 'pin-abs' }];
  const sum = summary(res, 1000, 1012);
  assert.equal(sum.n, 4); assert.equal(sum.ok, 2); assert.equal(sum.delta, 12);
  assert.equal(sum.best, 'fork'); assert.equal(sum.worst, 'pin-abs');
  s = closeSession(s, { min: 10, sum, mu0: 1000, focus: ['pin-abs'] }, NOW);
  assert.equal(s.sessions.length, 1);
});

test('migrazione dai dati vecchi', () => {
  const s = migrate({ model: { tactics: { mu: 870 } }, played: 300, tstat: { fork: { n: 10, ok: 9 }, nonesiste: { n: 5, ok: 1 } } }, NOW);
  assert.equal(s.mu, 870);
  assert.ok(s.th.fork.mu > 870);
  assert.ok(!s.th.nonesiste);
  assert.equal(newState().mu, migrate(null, NOW).mu);
});

test('serie di giorni e categoria', () => {
  let s = newState(1000);
  s = record(s, { id: 'a', d: 1000, ok: true, ms: 1 }, NOW - DAY);
  s = record(s, { id: 'b', d: 1000, ok: true, ms: 1 }, NOW);
  assert.equal(streak(s, NOW), 2);
  assert.equal(streak(s, NOW + DAY), 2, 'oggi non ancora allenato: la serie resta');
  assert.equal(rankOf(850).n, 'Allievo');
  assert.equal(rankOf(1150).n, 'Agonista');
  assert.ok(weekStats(s, NOW).n >= 1);
  assert.equal(repeatRate(s, NOW), null);
});
