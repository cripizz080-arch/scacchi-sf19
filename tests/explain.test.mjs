import { test } from 'node:test';
import assert from 'node:assert/strict';
import { moveIdeas, evalShift, standing, hanging } from '../app/src/review/explain.js';
import { Chess } from '../app/chess.js';

const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
test('apertura: centro e sviluppo', () => {
  assert.deepEqual(moveIdeas(START, 'e2e4', 1), ['prende spazio al centro']);
  assert.deepEqual(moveIdeas(START, 'g1f3', 1), ['sviluppa il cavallo']);
});
test('arrocco', () => {
  assert.equal(moveIdeas('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 20', 'e1g1', 39)[0], 'arrocca e mette il re al sicuro');
});
test('forchetta di cavallo', () => {
  // Cf7: attacca donna d8 e torre h8
  const fen = 'r1bqk2r/pppp1ppp/2n2n2/2b1p1N1/2B1P3/8/PPPP1PPP/RNBQK2R w KQkq - 6 5';
  const ideas = moveIdeas(fen, 'g5f7', 9);
  assert.ok(ideas.some(s => s.startsWith('cattura il pedone')), ideas.join(' | '));
  assert.ok(ideas.some(s => /attacca due pezzi/.test(s)), ideas.join(' | '));
});
test('cattura di un pezzo indifeso', () => {
  const ideas = moveIdeas('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 30', 'd1d5', 59);
  assert.equal(ideas[0], 'cattura il cavallo indifeso');
  assert.equal(moveIdeas('4k3/8/8/3r4/8/8/8/3RK3 w - - 0 30', 'd1d5', 59)[0], 'cattura la torre indifesa');
});
test('mettere in salvo un pezzo attaccato', () => {
  // alfiere bianco in c4 attaccato dal pedone b5
  const ideas = moveIdeas('4k3/8/8/1p6/2B5/8/8/4K3 w - - 0 30', 'c4d3', 59);
  assert.ok(ideas.includes('mette in salvo l’alfiere'), ideas.join(' | '));
});
test('matto', () => {
  assert.deepEqual(moveIdeas('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', 'a1a8', 41), ['dà scacco matto']);
});
test('mossa illegale: nessuna idea', () => {
  assert.deepEqual(moveIdeas(START, 'e2e5', 1), []);
});
test('pezzi in presa', () => {
  assert.deepEqual(hanging(new Chess('4k3/8/8/3n4/8/8/8/3RK3 b - - 0 1'), 'b'), { d5: 'n' });
});
test('cambio di valutazione a parole', () => {
  assert.equal(standing(50), 'equilibrio');
  assert.equal(evalShift(50, 52), '');
  assert.equal(evalShift(80, 20), 'La partita passa da netto vantaggio del Bianco a netto vantaggio del Nero.');
  assert.equal(evalShift(50, 95), 'La partita passa da una posizione in equilibrio a vincente per il Bianco.');
});
