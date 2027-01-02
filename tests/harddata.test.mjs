// Sfida avanzata: ogni puzzle di hard.json è legale, ha una soluzione giocabile e la verifica di Stockfish 19 registrata.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../app/chess.js';
const H = JSON.parse(readFileSync(new URL('../app/hard.json', import.meta.url)));
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
test('hard.json: posizioni e linee legali, soglie rispettate', () => {
  assert.ok(H.length >= 2000);
  const ids = new Set();
  for (const x of H) {
    assert.ok(!ids.has(x.id)); ids.add(x.id);
    assert.ok(x.d >= 1850 && x.moves.length >= 3 && x.moves.length % 2 === 1, x.id);
    assert.ok(x.v && x.v.depth >= 14 && x.v.s >= 200, x.id);
    const g = new Chess(x.fen);
    for (const a of x.accept) assert.ok(new Chess(x.fen).move(mv(a)), x.id);
    for (const u of x.moves) assert.ok(g.move(mv(u)), x.id + ' ' + u);
  }
});
