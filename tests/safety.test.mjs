import { test } from 'node:test';
import assert from 'node:assert/strict';
import { safetyCheck } from '../app/src/train/safety.js';

const types = (fen, uci) => safetyCheck(fen, uci).map(i => i.type);

test('mossa sicura: nessun avviso', () => {
  assert.deepEqual(types('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4'), []);
});
test('lascia un matto in 1 (matto del barbiere evitabile)', () => {
  // dopo 1.e4 e5 2.Bc4 Nc6 3.Qh5: il Nero gioca Nf6?? no: Cf6 para; qui 3...Nb4?? permette Qxf7#
  const fen = 'r1bqkbnr/pppp1ppp/2n5/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 3 3';
  assert.equal(types(fen, 'c6b4')[0], 'allowsMate');
  assert.deepEqual(types(fen, 'g7g6'), []);
});
test('lascia un pezzo in presa', () => {
  // il cavallo bianco va in d5 dove lo prende il pedone e6
  const fen = 'rnbqkbnr/pppp1ppp/4p3/8/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 2';
  assert.ok(types(fen, 'c3d5').includes('hangs'));
  assert.ok(!types(fen, 'e2e4').includes('hangs'));
});
test('scambio alla pari non è "in presa"', () => {
  // Cxd5 cattura un cavallo e viene ripreso: scambio, nessun avviso di pezzo in presa
  const fen = 'rnbqkb1r/pppppppp/8/3n4/8/2N5/PPPPPPPP/R1BQKBNR w KQkq - 0 3';
  assert.ok(!types(fen, 'c3d5').includes('hangs'));
});
test('matto in 1 non visto', () => {
  const fen = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
  assert.ok(types(fen, 'g1f1').includes('missedMate'));
  assert.deepEqual(types(fen, 'a1a8'), []);
});
test('pezzo gratis non preso', () => {
  const fen = '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1';
  const r = safetyCheck(fen, 'e1e2');
  assert.equal(r[0].type, 'missedFree'); assert.equal(r[0].uci, 'd1d5');
  assert.deepEqual(types(fen, 'd1d5'), []);
});
