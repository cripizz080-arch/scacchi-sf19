import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { judge, updateRating, pickPuzzle, solverColor, randomSquare, ENDGAMES, puzzleId } from '../app/src/train/puzzles.js';

test('mossa giusta, sbagliata, e matto alternativo accettato', () => {
  const fen = '6k1/5ppp/8/8/8/8/8/R5KR w - - 0 1'; // Ra8# e Rh8+?? non è matto
  assert.equal(judge(fen, 'a1a8', 'a1a8'), 'correct');
  assert.equal(judge(fen, 'a1a8', 'h1h7'), 'wrong');
  const fen2 = '6k1/5ppp/8/8/8/8/8/RR4K1 w - - 0 1'; // sia Ra8# sia Rb8#
  assert.equal(judge(fen2, 'a1a8', 'b1b8'), 'correct');
  assert.equal(judge(fen, 'a1a8', 'a1a2', ['a1a2']), 'correct');
  assert.equal(judge(fen, 'a1a8', 'zzzz'), 'wrong');
});
test('punteggio: sale se risolvi, scende se sbagli, di più contro puzzle facili', () => {
  assert.ok(updateRating(1200, 1200, true) > 1200);
  assert.ok(updateRating(1200, 1200, false) < 1200);
  assert.ok(1200 - updateRating(1200, 800, false) > 1200 - updateRating(1200, 1600, false));
  assert.equal(updateRating(400, 2000, false), 400);
});
test('scelta del puzzle vicino al punteggio, senza ripetere', () => {
  const list = [{ fen: 'a w', moves: ['x'], rating: 800 }, { fen: 'b w', moves: ['y'], rating: 1250 }, { fen: 'c w', moves: ['z'], rating: 2000 }];
  assert.equal(pickPuzzle(list, 1200, new Set()).rating, 1250);
  assert.equal(pickPuzzle(list, 1200, new Set([puzzleId(list[1])])).rating !== 1250, true);
});
test('colore di chi risolve', () => {
  assert.equal(solverColor({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', moves: [] }), 'b');
  assert.equal(solverColor({ fen: '8/8/8/8/8/8/8/8 w - - 0 1', moves: [], setup: false }), 'w');
});
test('coordinate: case valide e diverse dalla precedente', () => {
  for (let i = 0; i < 200; i++) { const s = randomSquare(Math.random, 'e4'); assert.match(s, /^[a-h][1-8]$/); assert.notEqual(s, 'e4'); }
});
test('esercizi di finale: posizioni legali', () => {
  for (const e of ENDGAMES) { const g = new Chess(e.fen); assert.equal(g.isGameOver(), false, e.id); assert.ok(g.moves().length > 0, e.id); }
});
