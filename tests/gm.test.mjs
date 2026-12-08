import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { MASTER_GAMES, gameMoves, guessPoints, evalBucket, candidatesScore, reconstructScore, topCause, twinOf, CAUSES } from '../app/src/train/gm.js';

test('partite dei maestri: tutte legali e finite con lo scacco matto del vincitore', () => {
  for (const g of MASTER_GAMES) {
    const mv = gameMoves(g);
    assert.ok(mv, g.id + ': mossa illegale');
    const c = new Chess(); for (const m of mv) c.move(m.san);
    assert.ok(c.isCheckmate(), g.id + ': non finisce con il matto');
    assert.equal(mv[mv.length - 1].color, g.side, g.id);
  }
});
test('punti delle mosse indovinate', () => {
  assert.equal(guessPoints(true, 0), 3); assert.equal(guessPoints(false, 5), 3); assert.equal(guessPoints(false, 30), 2);
  assert.equal(guessPoints(false, 100), 1); assert.equal(guessPoints(false, 400), 0);
});
test('valutazione a parole', () => {
  assert.equal(evalBucket({ cp: 0 }), 2); assert.equal(evalBucket({ cp: 150 }), 3); assert.equal(evalBucket({ cp: -500 }), 0);
  assert.equal(evalBucket({ mate: 3 }), 4); assert.equal(evalBucket({ mate: -2 }), 0);
});
test('mosse candidate', () => {
  assert.deepEqual(candidatesScore(['e2e4', 'd2d4'], ['d2d4', 'c2c4', 'g1f3']), { found: 1, bestFound: true, ok: true });
  assert.equal(candidatesScore(['a2a3'], ['d2d4', 'c2c4', 'g1f3']).ok, false);
});
test('ricostruzione a memoria', () => {
  const fen = '4k3/8/8/8/8/8/4P3/4K3 w - - 0 1';
  assert.equal(reconstructScore(fen, { e8: 'bk', e2: 'wp', e1: 'wk' }).pct, 100);
  const r = reconstructScore(fen, { e8: 'bk', e1: 'wk', d2: 'wp' });
  assert.equal(r.correct, 2); assert.deepEqual(r.missing, ['e2']); assert.deepEqual(r.wrong, ['d2']); assert.equal(r.ok, false);
});
test('causa principale e abilità collegata', () => {
  assert.equal(topCause({ threat: 3, rush: 5 }).skill, 'cands');
  assert.equal(topCause({}), null);
  assert.equal(CAUSES.length, 6);
});
test('esercizi gemelli: lo schema che è mancato', () => {
  assert.equal(twinOf('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8'), 'mate1');
  assert.equal(twinOf('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7'), 'fork');
  assert.equal(twinOf('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'd1d5'), 'free');
  assert.equal(twinOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4'), 'threat');
});
