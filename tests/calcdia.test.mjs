import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { playLine, numbered, trackPiece, material, visQuestion, nextVisLevel, VIS_STEPS, nextLineLevel, commonPrefix, lineVerdict, linePair, fenAfter } from '../app/src/train/calcdia.js';
const START = new Chess().fen();
const RUY = ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6', 'd7c6'];

test('linea numerata come sui libri', () => {
  assert.equal(numbered(START, ['e2e4', 'e7e5', 'g1f3']), '1. e4 e5 2. Nf3');
  assert.equal(numbered('rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1', ['e7e5', 'g1f3']), '1… e5 2. Nf3');
  assert.equal(playLine(START, ['e2e5']), null);
});
test('seguire un pezzo: si muove, viene catturato, arrocca', () => {
  assert.equal(trackPiece(START, RUY, 'g1'), 'f3');
  assert.equal(trackPiece(START, RUY, 'f1'), null);              // l'alfiere finisce catturato in c6
  assert.equal(trackPiece(START, RUY, 'd7'), 'c6');
  assert.equal(trackPiece(START, ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'f8c5', 'e1g1'], 'h1'), 'f1');
  assert.equal(trackPiece('4k3/8/8/8/3p4/8/4P3/4K3 w - - 0 1', ['e2e4', 'd4e3'], 'e2'), null);   // en passant
});
test('materiale', () => { assert.equal(material(fenAfter(START, RUY)), 0); assert.equal(material(fenAfter(START, RUY.slice(0, 7))), 3); });
test('domande sulla posizione finale: risposte vere', () => {
  for (let i = 0; i < 40; i++) {
    let seed = i + 1; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (const k of ['where', 'what', 'legal', 'material']) {
      const q = visQuestion(START, RUY, rnd, k); assert.ok(q, k);
      const end = new Chess(fenAfter(START, RUY));
      if (k === 'where') assert.equal(end.get(q.answer)?.color + end.get(q.answer)?.type, q.piece);
      if (k === 'what') { const p = end.get(q.sq); assert.equal(q.choices[q.answer], p ? p.color + p.type : ''); }
      if (k === 'legal') { const ok = end.moves({ verbose: true }).some(m => m.from === q.move.from && m.to === q.move.to); assert.equal(q.answer, ok ? 0 : 1); }
      if (k === 'material') assert.equal(q.answer, 1);
    }
  }
  assert.equal(visQuestion(START, ['e2e4', 'e7e5'], Math.random, 'material'), null);   // senza catture non si chiede
});
test('livelli', () => {
  assert.equal(nextVisLevel(0, false), 0); assert.equal(nextVisLevel(VIS_STEPS.length - 1, true), VIS_STEPS.length - 1); assert.equal(nextVisLevel(2, true), 3);
  let s = {}; for (let i = 0; i < 3; i++) s = nextLineLevel(s, true); assert.equal(s.lvl, 1);
  s = nextLineLevel(s, false); s = nextLineLevel(s, false); assert.equal(s.lvl, 0);
});
test('esito del calcolo completo', () => {
  const fen = '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1';
  assert.equal(commonPrefix(['a', 'b', 'c'], ['a', 'b', 'x']), 2);
  assert.ok(lineVerdict(fen, [{ u: 'a1a8', own: true, ok: true }], ['a1a8']).ok);
  const sol = ['e2e4', 'e7e5', 'g1f3'];
  assert.equal(lineVerdict(START, [{ u: 'e2e4', own: true, ok: true }], sol).complete, false);
  assert.equal(lineVerdict(START, [{ u: 'e2e4', own: true, ok: true }, { u: 'e7e5', own: false, ok: false }, { u: 'g1f3', own: true, ok: true }], sol).firstBad, 1);
});
test('scegli la linea: una buona e una chiaramente peggiore', () => {
  const rows = [{ s: { cp: 300 }, pv: ['a', 'b', 'c', 'd'] }, { s: { cp: 250 }, pv: ['e', 'f', 'g', 'h'] }, { s: { cp: 20 }, pv: ['i', 'j', 'k', 'l'] }];
  const p = linePair(rows, 4, () => 0.9); assert.equal(p.better, 0); assert.equal(p.b.pv[0], 'i');
  assert.equal(linePair(rows, 4, () => 0.1).better, 1);
  assert.equal(linePair(rows.slice(0, 2), 4), null);
  assert.equal(linePair([{ s: { cp: 1450 }, pv: ['a', 'b', 'c', 'd'] }, { s: { cp: 1085 }, pv: ['e', 'f', 'g', 'h'] }], 4), null);   // entrambe vincenti: domanda inutile
});
