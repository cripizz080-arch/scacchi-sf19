import { test } from 'node:test';
import assert from 'node:assert/strict';
import { motifsOf } from '../app/src/train/motifs.js';

test('forchetta di cavallo su re e donna', () => {
  assert.ok(motifsOf('q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5c7').includes('fork'));      // Cc7+ attacca re e donna
  assert.ok(!motifsOf('q3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', 'b5d4').includes('fork'));
});
test('inchiodatura: alfiere inchioda il cavallo al re', () => {
  assert.ok(motifsOf('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5').includes('pin'));
});
test('infilata: torre dà scacco al re e prende la donna dietro', () => {
  assert.ok(motifsOf('8/8/8/8/q2k4/8/8/4K2R w - - 0 1', 'h1h4').includes('skewer'));
});
test('attacco di scoperta: il cavallo si sposta e la torre attacca la donna', () => {
  assert.ok(motifsOf('3q2k1/8/8/8/8/8/3N4/3RK3 w - - 0 1', 'd2f3').includes('discovered'));
});
test('scacco doppio', () => {
  // il cavallo dà scacco e scopre la torre sulla colonna e
  assert.ok(motifsOf('4k3/8/8/8/4N3/8/8/4R1K1 w - - 0 1', 'e4f6').includes('doubleCheck'));
});
test('matto sulla traversa', () => {
  const m = motifsOf('6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', 'a1a8');
  assert.ok(m.includes('mate') && m.includes('backrank'));
});
test('mossa tranquilla: nessun motivo', () => {
  assert.deepEqual(motifsOf('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1', 'e2e4'), []);
});
