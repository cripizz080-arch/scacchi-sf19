import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { gameStatus, canMate } from '../app/src/core/rules.js';
import { Clock, fmt } from '../app/src/core/clock.js';
import { pickMove, engineSetup, goCommand, thinkTime } from '../app/src/engine/strength.js';

// ---------- regole FIDE (chess.js) ----------
test('en passant legale e cattura il pedone giusto', () => {
  const c = new Chess('rnbqkbnr/ppp1p1pp/8/3pPp2/8/8/PPPP1PPP/RNBQKBNR w KQkq f6 0 3');
  const m = c.move('exf6');
  assert.equal(m.flags.includes('e'), true);
  assert.equal(c.get('f5'), undefined);
});
test('en passant vietato se scopre uno scacco sul proprio re', () => {
  // re bianco in a5, torre nera in h5: exd6 e.p. toglierebbe entrambi i pedoni dalla traversa
  const c = new Chess('8/8/8/K2pP2r/8/8/8/7k w - d6 0 1');
  assert.equal(c.moves().includes('exd6'), false);
});
test('arrocco vietato attraverso una casa attaccata', () => {
  const c = new Chess('4k3/8/8/8/8/8/5r2/R3K2R w KQ - 0 1'); // torre nera attacca f1? no: f2 attacca f-colonna
  const c2 = new Chess('4k3/8/8/8/8/8/8/R3K2R w KQ - 0 1');
  assert.equal(c2.moves().includes('O-O'), true);
  const c3 = new Chess('4kr2/8/8/8/8/8/8/R3K2R w KQ - 0 1'); // f1 attaccata dalla torre in f8
  assert.equal(c3.moves().includes('O-O'), false);
  assert.equal(c3.moves().includes('O-O-O'), true);
  assert.ok(c);
});
test('arrocco vietato sotto scacco', () => {
  const c = new Chess('4k3/8/8/8/8/8/8/R3K1qR w KQ - 0 1');
  assert.equal(c.moves().some(m => m.startsWith('O-O')), false);
});
test('promozione con scelta del pezzo, anche catturando', () => {
  const c = new Chess('1n2k3/P7/8/8/8/8/8/4K3 w - - 0 1');
  const promos = c.moves({ verbose: true }).filter(m => m.promotion).map(m => m.san);
  for (const s of ['a8=Q', 'a8=N', 'axb8=Q', 'axb8=R']) assert.ok(promos.some(p => p.replace('+', '') === s), s);
  c.move('axb8=N'); assert.equal(c.get('b8').type, 'n');
});

// ---------- fine partita ----------
test('scacco matto', () => {
  const c = new Chess(); for (const m of ['f3', 'e5', 'g4', 'Qh4#']) c.move(m);
  assert.deepEqual(gameStatus(c), { over: true, result: '0-1', reason: 'Scacco matto', winner: 'b' });
});
test('stallo', () => {
  const c = new Chess('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');
  assert.equal(gameStatus(c).reason, 'Stallo');
});
test('triplice ripetizione', () => {
  const c = new Chess();
  for (const m of ['Nf3', 'Nf6', 'Ng1', 'Ng8', 'Nf3', 'Nf6', 'Ng1', 'Ng8']) c.move(m);
  assert.equal(gameStatus(c).reason, 'Triplice ripetizione');
});
test('regola delle 50 mosse', () => {
  const c = new Chess('4k3/8/8/8/8/8/8/R3K3 w - - 99 80'); c.move('Ra2');
  assert.equal(gameStatus(c).reason, 'Regola delle 50 mosse');
});
test('materiale insufficiente', () => {
  assert.equal(gameStatus(new Chess('4k3/8/8/8/8/8/8/2B1K3 w - - 0 1')).reason, 'Materiale insufficiente');
  assert.equal(gameStatus(new Chess('4k3/8/8/8/8/8/8/2N1K3 b - - 0 1')).reason, 'Materiale insufficiente');
  assert.equal(gameStatus(new Chess('4k3/8/8/8/8/8/8/R3K3 w - - 0 1')).over, false);
});
test('tempo scaduto: vince l’avversario, ma è patta se non può dare matto', () => {
  const c = new Chess('4k3/8/8/8/8/8/8/R3K3 w - - 0 1');
  assert.equal(gameStatus(c, { flag: 'b' }).result, '1-0');
  assert.equal(gameStatus(c, { flag: 'w' }).result, '1/2-1/2'); // il nero ha solo il re
  const c2 = new Chess('4k3/8/8/8/8/8/P7/2n1K3 w - - 0 1'); // cavallo nero, pedone bianco: matto possibile
  assert.equal(canMate(c2, 'b'), true);
  assert.equal(gameStatus(c2, { flag: 'w' }).result, '0-1');
});
test('abbandono e patta d’accordo', () => {
  assert.equal(gameStatus(new Chess(), { resign: 'w' }).result, '0-1');
  assert.equal(gameStatus(new Chess(), { agreed: true }).result, '1/2-1/2');
});

// ---------- orologio ----------
test('orologio: scala il tempo, aggiunge l’incremento, segnala la bandierina', () => {
  const k = new Clock(180000, 2000);
  k.start('w', 0);
  assert.equal(k.remaining('w', 5000), 175000);
  k.press(5000);                       // il bianco ha usato 5 s, +2 s di incremento
  assert.equal(k.remaining('w', 9000), 177000);
  assert.equal(k.remaining('b', 9000), 176000);
  assert.equal(k.flagged(9000), null);
  assert.equal(k.flagged(180000 + 5000 + 1), 'b');
  k.stop(10000); assert.equal(k.remaining('b', 999999), 175000);
});
test('orologio senza tempo', () => {
  const k = new Clock(null); k.start('w', 0); k.press(10);
  assert.equal(k.remaining('w', 50), null); assert.equal(k.flagged(1e9), null); assert.equal(k.turn, 'b');
});
test('formato del tempo', () => {
  assert.equal(fmt(185000), '3:05'); assert.equal(fmt(9400), '0:09.4'); assert.equal(fmt(3720000), '1:02:00');
});

// ---------- forza del motore ----------
const lines = [{ s: { cp: 50 }, pv: ['e2e4'] }, { s: { cp: 20 }, pv: ['d2d4'] }, { s: { cp: -300 }, pv: ['g2g4'] }];
const seeded = seed => () => (seed = (seed * 16807) % 2147483647) / 2147483647;
function freq(elo) {
  const r = seeded(42), n = {}; for (let i = 0; i < 4000; i++) { const m = pickMove(lines, elo, r, ['e2e4', 'd2d4', 'g2g4', 'a2a3']); n[m] = (n[m] || 0) + 1; }
  return n;
}
test('livelli alti giocano sempre la mossa migliore', () => {
  assert.deepEqual(freq(1500), { e2e4: 4000 });
  assert.deepEqual(engineSetup(1500), ['setoption name UCI_LimitStrength value true', 'setoption name UCI_Elo value 1500', 'setoption name MultiPV value 1']);
  assert.equal(engineSetup(3200)[0], 'setoption name UCI_LimitStrength value false');
});
test('livelli bassi sbagliano di più dei livelli medi', () => {
  const lo = freq(400), mid = freq(1300);
  const bad = f => (f.g2g4 || 0) + (f.a2a3 || 0);
  assert.ok(bad(lo) > bad(mid) * 2, `400: ${bad(lo)} · 1300: ${bad(mid)}`);
  assert.ok(lo.e2e4 < mid.e2e4);
  assert.match(goCommand(400, 3000), /^go depth 1 movetime 1500$/);
});
test('tempi di riflessione realistici', () => {
  const r = seeded(7);
  assert.ok(thinkTime({ legal: 1, rng: r }) < 600);
  const t = thinkTime({ remainingMs: 60000, incMs: 0, legal: 30, ply: 30, rng: r });
  assert.ok(t > 300 && t < 9000, String(t));
  assert.ok(thinkTime({ remainingMs: 3000, legal: 30, ply: 30, rng: r }) <= 450);
});
