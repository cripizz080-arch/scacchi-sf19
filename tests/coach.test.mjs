import { test } from 'node:test';
import assert from 'node:assert/strict';
import { schedule, successRate, targetRating, themeWeight, weakThemes, nextTask, nextBlindMs, INTERVALS } from '../app/src/train/coach.js';
import { puzzleId } from '../app/src/train/puzzles.js';

const DAY = 864e5;
test('ripetizione spaziata: 1, 3, 7, 21, 60 giorni, si riparte se sbagli', () => {
  assert.equal(schedule(undefined, true, 0), null);               // nuovo e risolto: niente ripasso
  let e = schedule(undefined, false, 0); assert.deepEqual(e, { box: 0, due: 1 * DAY });
  for (let i = 1; i < INTERVALS.length; i++) { e = schedule(e, true, 0); assert.equal(e.due, INTERVALS[i] * DAY); }
  assert.equal(schedule(e, true, 0), null);                       // imparato
  assert.deepEqual(schedule({ box: 3 }, false, 0), { box: 0, due: DAY });
});
test('difficoltà mirata all\'85%', () => {
  assert.equal(targetRating(1500, []), 1240);
  assert.ok(targetRating(1500, Array(20).fill(1)) > 1240);       // tutto giusto: più difficile
  assert.ok(targetRating(1500, [1, 0, 0, 1, 0, 0, 1, 0]) < 1240); // troppi errori: più facile
  assert.equal(successRate([1, 1, 0]), null);
  assert.equal(successRate([1, 1, 1, 1, 0]), 0.8);
});
test('i temi deboli pesano di più', () => {
  assert.ok(themeWeight({ ok: 1, n: 10 }) > themeWeight({ ok: 9, n: 10 }));
  assert.ok(themeWeight(undefined) >= 1);
  assert.deepEqual(weakThemes({ fork: { ok: 2, n: 8 }, mate: { ok: 9, n: 10 }, hanging: { ok: 3, n: 6 } }), ['fork', 'hanging']);
});
const P = (fen, rating, themes) => ({ fen: fen + ' w - - 0 1', moves: ['a1a2', 'a3a4'], rating, themes });
const puzzles = [P('a', 1000, ['fork']), P('b', 1050, ['mate']), P('c', 1100, ['hanging']), P('d', 1800, ['fork'])];
const base = { now: 10 * DAY, srs: {}, puzzles, mistakes: [], seen: new Set(), rating: 1300, recent: [], th: {}, lastTheme: null, count: 0, rng: () => 0.5 };
test('prima i ripassi in scadenza, poi i tuoi errori, poi i puzzle nuovi', () => {
  const id = puzzleId(puzzles[3]);
  assert.equal(nextTask({ ...base, srs: { [id]: { box: 0, due: 9 * DAY } } }).kind, 'review');
  assert.equal(nextTask({ ...base, srs: { [id]: { box: 0, due: 11 * DAY } } }).kind, 'new'); // non ancora in scadenza
  const mistake = { fen: 'z w - - 0 1', moves: ['e2e4'], setup: false, rating: 0 };
  assert.equal(nextTask({ ...base, mistakes: [mistake] }).kind, 'mistake');
  assert.equal(nextTask({ ...base, mistakes: [mistake], seen: new Set([puzzleId(mistake)]) }).kind, 'new');
});
test('puzzle nuovo vicino alla difficoltà giusta e di tema diverso dal precedente', () => {
  const t = nextTask(base);
  assert.ok(Math.abs(t.puzzle.rating - targetRating(1300, [])) <= 120);
  for (let i = 0; i < 30; i++) {
    const r = nextTask({ ...base, lastTheme: 'fork', rng: Math.random });
    assert.notEqual(r.puzzle.themes[0], 'fork');
  }
});
test('visualizzazione una volta su cinque', () => {
  assert.equal(nextTask({ ...base, count: 4 }).kind, 'blind');
  assert.equal(nextTask({ ...base, count: 3 }).kind, 'new');
  assert.equal(nextBlindMs(8000, true), 7000); assert.equal(nextBlindMs(2000, true), 2000); assert.equal(nextBlindMs(14000, false), 15000);
});

test('fondamentali: uno su due sotto 1100, a rotazione matto / cattura / salva', async () => {
  const { drillEvery } = await import('../app/src/train/coach.js');
  assert.equal(drillEvery(850), 2); assert.equal(drillEvery(1300), 3); assert.equal(drillEvery(1800), 6);
  const D = (k, f) => ({ kind: k, fen: f + ' w - - 0 1', moves: ['a1a2'], setup: false, rating: 700 });
  const drills = [D('mate1', 'm'), D('free', 'f'), D('save', 's')];
  const c = { ...base, rating: 850, drills };
  assert.equal(nextTask({ ...c, count: 1 }).kind, 'drill');
  assert.equal(nextTask({ ...c, count: 1 }).puzzle.kind, 'mate1');
  assert.equal(nextTask({ ...c, count: 3 }).puzzle.kind, 'free');
  assert.equal(nextTask({ ...c, count: 5 }).puzzle.kind, 'save');
  assert.equal(nextTask({ ...c, count: 2 }).kind, 'new');
});

test('cintura: due esercizi su tre dai suoi temi, a rotazione', () => {
  const F = (k, f) => ({ kind: k, fen: f + ' w - - 0 1', moves: ['a1a2'], setup: false, rating: 900 });
  const focus = [F('fork', 'a'), F('pin', 'b'), F('skewer', 'c')];
  const c = { ...base, focus };
  assert.equal(nextTask({ ...c, count: 0 }).kind, 'new');
  const k1 = nextTask({ ...c, count: 1 }), k2 = nextTask({ ...c, count: 2 });
  assert.equal(k1.kind, 'focus'); assert.equal(k2.kind, 'focus');
  assert.notEqual(k1.puzzle.kind, k2.puzzle.kind);
});

test('cintura: il tema cambia di ciclo in ciclo anche se la posizione nel ciclo è la stessa', () => {
  const F = (k, f) => ({ kind: k, fen: f + ' w - - 0 1', moves: ['a1a2'], setup: false, rating: 900 });
  const focus = [F('mate1', 'a'), F('free', 'b'), F('save', 'c')];
  const kinds = [1, 4, 7].map(n => nextTask({ ...base, focus, count: n }).puzzle.kind);
  assert.equal(new Set(kinds).size, 3, kinds.join());
});
