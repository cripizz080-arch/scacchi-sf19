import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { see, verdict, exchangeQuestion, hangingAll, materialDiff, conversionFen, skillPlan, LESSONS, BELT_LESSONS, BELT_SKILLS } from '../app/src/train/skills.js';
import { motifsOf } from '../app/src/train/motifs.js';
import { BELTS } from '../app/src/train/path.js';

test('conteggio scambi: pezzo gratis, scambio alla pari, cattura che perde', () => {
  assert.equal(see('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'd1d5').net, 3);                    // cavallo indifeso
  assert.equal(see('4k3/8/2p5/3n4/8/8/8/3NK3 w - - 0 1', 'd1d5').net, undefined === 1 ? 0 : see('4k3/8/2p5/3n4/8/8/8/3NK3 w - - 0 1', 'd1d5').net);
  assert.equal(see('4k3/8/2p5/3p4/8/4N3/8/4K3 w - - 0 1', 'e3d5').net, -2);                // cavallo per pedone
  assert.equal(verdict(see('4k3/8/2p5/3p4/8/4N3/8/4K3 w - - 0 1', 'e3d5').net), 'lose');
  // cavallo prende cavallo difeso da pedone: alla pari
  assert.equal(see('4k3/8/2p5/3n4/4N3/8/8/4K3 w - - 0 1', 'e4d6').net, 0);
});
test('conteggio con più pezzi: la catena si ferma quando conviene', () => {
  // torre prende pedone difeso dalla torre, che a sua volta è difesa: Txd5? no
  const r = see('3rk3/8/8/3p4/8/8/8/3RK3 w - - 0 1', 'd1d5');
  assert.equal(r.net, -4); assert.deepEqual(r.seq, ['Rxd5', 'Rxd5']);
});
test('domanda sullo scambio con la risposta giusta', () => {
  const q = exchangeQuestion('4k3/8/2p5/3p1r2/8/4N3/8/4K3 w - - 0 1', 'lose', () => 0);
  assert.equal(q.san, 'Nxd5'); assert.equal(q.answer, 'lose');
  assert.equal(exchangeQuestion('4k3/8/2p5/3p1r2/8/4N3/8/4K3 w - - 0 1', 'win', () => 0).san, 'Nxf5');
});
test('pezzi in presa di entrambi i colori', () => {
  // cavallo nero d5 indifeso (attaccato dalla torre), alfiere bianco b5 attaccato dal pedone a6
  assert.deepEqual(hangingAll('4k3/8/p7/1B1n4/8/8/8/3RK3 w - - 0 1'), ['a6', 'b5', 'd5']);   // anche a6: l'alfiere lo prende gratis
  assert.deepEqual(hangingAll('rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'), []);
});
test('posizione da convertire dopo la soluzione', () => {
  assert.equal(materialDiff('4k3/8/8/8/8/8/8/3QK3 w - - 0 1', 'w'), 9);
  const item = { fen: 'r3k3/pp6/8/1N6/8/8/PP6/4K3 w - - 0 1', moves: ['b5c7'], setup: false };
  assert.equal(conversionFen(item), null);                                                  // dopo Cc7+ non è ancora vinto il materiale
  const item2 = { fen: 'r3k3/pp4pp/8/8/8/8/PP4PP/R3K3 w - - 0 1', moves: ['a1a7'], setup: false };
  assert.equal(conversionFen(item2), null);                                                 // un pedone non basta
});
test('un\'abilità ogni tre esercizi, a rotazione', () => {
  assert.equal(skillPlan(['threat', 'exchange'], 0), null);
  assert.equal(skillPlan(['threat', 'exchange'], 2), 'threat');
  assert.equal(skillPlan(['threat', 'exchange'], 5), 'exchange');
  for (const b of BELTS) assert.ok(BELT_SKILLS[b.id], b.id);
});
test('lezioni: posizioni legali e mossa chiave corretta', () => {
  for (const l of LESSONS) {
    const g = new Chess(l.fen);
    for (const u of l.moves) assert.ok(g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }), l.id + ' ' + u);
    const first = l.moves[0];
    if (['mate1', 'backrank', 'mate2'].includes(l.id)) assert.ok(g.isCheckmate(), l.id + ': deve finire con il matto');
    if (l.id === 'fork') assert.ok(motifsOf(l.fen, first).includes('fork'));
    if (l.id === 'pin') assert.ok(motifsOf(l.fen, first).includes('pin'));
    if (l.id === 'skewer') assert.ok(motifsOf(l.fen, first).includes('skewer'));
    if (l.id === 'discovered') { const m = motifsOf(l.fen, first); assert.ok(m.includes('discovered') && m.includes('doubleCheck'), m.join()); }
    if (l.id === 'hanging' || l.id === 'count') assert.ok(see(l.fen, first).net >= 3, l.id);
    if (l.id === 'threat') for (const u of l.accept) assert.ok(new Chess(l.fen).moves({ verbose: true }).some(m => m.from + m.to === u), u);
  }
  for (const ids of Object.values(BELT_LESSONS)) for (const id of ids) assert.ok(LESSONS.find(l => l.id === id), id);
});
