import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { sacrifice, brilliantCheck } from '../app/src/review/brilliant.js';
import { errorKind, swing } from '../app/src/review/errtype.js';
import { logAttempt, weeklyStats, weekStart } from '../app/src/train/weekly.js';
import { gameProfile } from '../app/src/train/profile.js';
import { tournamentPlan, phaseFor, timeBudget, CADENCES, daysBetween } from '../app/src/train/tournament.js';

const after = moves => { const c = new Chess(); for (const m of moves.split(' ')) c.move(m); return c.fen(); };
const LEGAL = after('e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6');

test('brillante: il sacrificio di donna di Légal sì, catture e scambi no', () => {
  const s = sacrifice(LEGAL, 'f3e5'); assert.ok(s && s.value >= 5 && s.piece === 'q', JSON.stringify(s));
  assert.ok(brilliantCheck({ fenBefore: LEGAL, uci: 'f3e5', isBest: true, loss: 0, wb: 70, waC: 90, secondWin: 55 }));
  assert.equal(sacrifice('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', 'd1d5'), null);                       // pezzo gratis
  assert.equal(sacrifice(after('e4 e5 Nf3 Nc6 Bb5 a6'), 'b5c6'), null);                               // scambio alla pari
  assert.equal(brilliantCheck({ fenBefore: LEGAL, uci: 'f3e5', isBest: true, loss: 0, wb: 99, waC: 99, secondWin: 98 }), null);   // vinceva comunque
  assert.equal(brilliantCheck({ fenBefore: LEGAL, uci: 'f3e5', isBest: false, loss: 6, wb: 70, waC: 64 }), null);                 // non è la migliore
  assert.equal(brilliantCheck({ fenBefore: LEGAL, uci: 'f3e5', isBest: true, loss: 0, wb: 40, waC: 45 }), null);                  // si resta peggio
});
test('tipo di errore: calcolo o strategia', () => {
  const it = after('e4 e5 Nf3 Nc6');
  assert.equal(errorKind({ fen: it, played: 'f3g5', bestPv: ['f1c4'], replyPv: ['d8g5'] }).code, 'hangs');
  const st = errorKind({ fen: new Chess().fen(), played: 'a2a3', bestPv: ['e2e4', 'e7e5', 'g1f3', 'b8c6'], replyPv: ['e7e5', 'e2e4'] });
  assert.equal(st.kind, 'strategy');
  const fk = errorKind({ fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', played: 'e1e2', bestPv: ['b5c7', 'e8d7', 'c7a8'], replyPv: ['a8a1'] });
  assert.equal(fk.code, 'missedTactic'); assert.ok(fk.motifs.includes('fork'));
  assert.equal(errorKind({ fen: new Chess().fen(), played: 'a2a3', bestPv: ['e2e4'], bestMate: true }).kind, 'calc');
  assert.equal(swing('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', ['b5c7', 'e8d7', 'c7a8'], 'w').gain, 5);
});
test('statistiche settimanali: errori per motivo, tendenza, ostinati', () => {
  const now = new Date(2026, 10, 28, 12).getTime(), W = 7 * 864e5;
  let log = [];
  for (let w = 0; w < 4; w++) log = logAttempt(log, ['fork'], false, now - w * W);
  log = logAttempt(log, ['fork', 'pin'], true, now); log = logAttempt(log, ['pin'], false, now - W);
  log = logAttempt(log, ['fork'], false, now, 'game'); log = logAttempt(log, ['nonsense'], false, now);
  const s = weeklyStats(log, now);
  const fork = s.rows.find(r => r.m === 'fork');
  assert.equal(fork.err, 2); assert.equal(fork.n, 2); assert.equal(fork.games, 1); assert.equal(fork.trend, 'up');
  assert.equal(s.rows.find(r => r.m === 'pin').trend, 'down');
  assert.deepEqual(s.stubborn, ['fork']);
  assert.ok(!s.rows.some(r => r.m === 'nonsense'));
  assert.equal(new Date(weekStart(now)).getDay(), 1);
});
test('profilo dalle partite', () => {
  const p = gameProfile([{ kind: 'calc', code: 'hangs', phase: 'mid', motifs: [] }, { kind: 'calc', code: 'hangs', phase: 'mid', motifs: [] },
    { kind: 'calc', code: 'missedTactic', phase: 'mid', motifs: ['fork'] }, { kind: 'strategy', code: 'positional', phase: 'end', motifs: [] }], 2);
  assert.equal(p.calc, 3); assert.equal(p.strategy, 1); assert.equal(p.perGame, 2);
  assert.equal(p.skills[0], 'threat'); assert.deepEqual(p.kinds, ['fork']); assert.ok(p.plan.length <= 3);
  assert.equal(gameProfile([], 0).plan.length, 0);
});
test('programma per il torneo', () => {
  assert.equal(phaseFor(0), 'gara'); assert.equal(phaseFor(2), 'scarico'); assert.equal(phaseFor(10), 'specifica'); assert.equal(phaseFor(30), 'base');
  const plan = tournamentPlan('2026-11-28', '2027-01-09', 45);
  assert.equal(plan.length, daysBetween('2026-11-28', '2027-01-09') + 1);
  assert.equal(plan[plan.length - 1].phase, 'gara'); assert.equal(plan[0].phase, 'base');
  for (const d of plan) assert.ok(d.tasks.length >= 1, d.date);
  assert.ok(plan.some(d => d.tasks.some(t => t.act === 'tour-slow')));
  assert.equal(tournamentPlan('2026-11-28', '2026-11-01', 45).length, 0);
  const b = timeBudget(CADENCES[0]); assert.ok(b.opening >= 8 && b.middle > 1 && b.reserve > 0); assert.equal(b.text.length, 4);
});
