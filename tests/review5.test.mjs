// Revisione automatica, diagnosi delle debolezze, piano personale (moduli puri, valutazioni del motore simulate).
import test from 'node:test';
import assert from 'node:assert/strict';
import { Chess } from '../app/chess.js';
import { pliesOf, reviewGame, summarize, gamesFromPgn, lineTopics } from '../app/v5/review5.js';
import { profile, filterGames, confidence, weaknesses, cardsFromGame, transfer, gameBias, wilsonLow } from '../app/v5/diagnose.js';
import { buildPlan, sessionFor, tierPool, tierTarget, TIERS } from '../app/v5/plan5.js';

const ply = (fen, uci) => { const g = new Chess(fen); const m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); return { fen, uci, san: m.san, after: g.fen(), clk: null }; };

test('PGN: posizioni, orologi e controllo del tempo', () => {
  const P = pliesOf('[Event "x"]\n[TimeControl "300+2"]\n\n1. e4 {[%clk 0:04:58]} 1... e5 {[%clk 0:04:59.1]} 2. Nf3 {[%clk 0:04:50]} 2... Nc6 {[%clk 0:04:40]} *');
  assert.equal(P.plies.length, 4); assert.equal(P.plies[0].uci, 'e2e4'); assert.equal(P.plies[2].clk, 290); assert.equal(P.base, 300); assert.equal(P.inc, 2);
  assert.equal(pliesOf('non è un pgn'), null);
});

test('forchetta mancata: occasione non sfruttata ed errore tattico "forchetta non vista"', () => {
  const fen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1';
  const p = ply(fen, 'e1e2');
  const ev = [[{ s: { cp: 480 }, pv: ['b5c7', 'e8d7', 'c7a8'] }, { s: { cp: 0 }, pv: ['e1d2'] }], [{ s: { cp: 0 }, pv: ['a8a5'] }]];
  const [x] = reviewGame([p], ev, 'w');
  assert.equal(x.cls, 'blun');
  assert.ok(x.opp && !x.opp.taken && x.opp.topics.includes('fork'));
  assert.equal(x.err.cat, 'tactic'); assert.equal(x.err.sub, 'missed-fork');
  assert.equal(x.fen, fen); assert.deepEqual(x.pv.slice(0, 1), ['b5c7']);
});

test('forchetta sfruttata: occasione presa, nessun errore', () => {
  const fen = 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1';
  const ev = [[{ s: { cp: 480 }, pv: ['b5c7', 'e8d7', 'c7a8'] }, { s: { cp: 0 }, pv: ['e1d2'] }], [{ s: { cp: -470 }, pv: ['e8d7'] }]];
  const [x] = reviewGame([ply(fen, 'b5c7')], ev, 'w');
  assert.equal(x.cls, 'best'); assert.ok(x.opp.taken); assert.equal(x.err, undefined);
});

test('pezzo lasciato in presa', () => {
  const fen = '3rk3/8/8/8/8/8/8/Q3K3 w - - 0 1';
  const ev = [[{ s: { cp: 880 }, pv: ['a1a4'] }, { s: { cp: 870 }, pv: ['a1b1'] }], [{ s: { cp: 880 }, pv: ['d8d4', 'e1e2'] }]];
  const [x] = reviewGame([ply(fen, 'a1d4')], ev, 'w');
  assert.equal(x.err.cat, 'tactic'); assert.equal(x.err.sub, 'hanging');
});

test('partita già persa: nessun errore contato; mosse dell\'avversario ignorate', () => {
  const fen = '3rk3/8/8/8/8/8/8/Q3K3 w - - 0 1';
  const ev = [[{ s: { cp: -900 }, pv: ['a1a4'] }], [{ s: { cp: 1500 }, pv: ['d8d4'] }]];
  const [x] = reviewGame([ply(fen, 'a1d4')], ev, 'w');
  assert.ok(x.lost); assert.equal(x.err, undefined);
  assert.equal(reviewGame([ply(fen, 'a1d4')], ev, 'b').length, 0);
});

test('riassunto e importazione PGN multipla senza doppioni', () => {
  const s = summarize([{ loss: 0, cls: 'best' }, { loss: 0.35, cls: 'blun' }]);
  assert.equal(s.cnt.blun, 1); assert.ok(s.acc > 40 && s.acc < 70);
  const one = '[Event "A"]\n[White "Io"]\n[Black "Lui"]\n[Result "1-0"]\n[Date "2026.10.01"]\n\n1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7# 1-0';
  const gs = gamesFromPgn(one + '\n\n' + one + '\n\n' + one.replace('"A"', '"B"').replace('Nf6 4. Qxf7#', 'g6 4. Qf3'), 'w');
  assert.equal(gs.length, 2, 'la stessa partita incollata due volte conta una volta');
  assert.equal(gs[0].res, 'W'); assert.equal(gs[0].opp.name, 'Lui'); assert.equal(gs[0].end, Date.parse('2026-10-01'));
});

// partite finte già analizzate per la diagnosi
const mk = (id, tc, moves, extra = {}) => ({ id, tc, me: 'w', end: Date.UTC(2026, 10, 1) + id.length * 1e6, rated: true, res: 'L', opp: { name: 'x', rating: 900 }, an: { moves }, ...extra });
const oppFork = taken => ({ k: 10, loss: taken ? 0 : 0.4, cls: taken ? 'best' : 'blun', ph: 'mid', opp: { topics: ['fork'], taken }, fen: taken ? undefined : 'f', best: 'b5c7', pv: ['b5c7', 'e8d7', 'c7a8'] });
const errHang = () => ({ k: 20, loss: 0.5, cls: 'blun', ph: 'mid', err: { cat: 'tactic', sub: 'hanging', topics: [], cause: 'minaccia', code: 'hangs' }, fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', best: 'b5c7', pv: ['b5c7', 'e8d7', 'c7a8'], san: 'Ke2' });
const quiet = () => ({ k: 2, loss: 0.01, cls: 'good', ph: 'open' });

test('diagnosi: niente occasioni = niente giudizio; mancate/occasioni con confidenza', () => {
  const none = profile([mk('g1', 'rapid', [quiet(), quiet()])]);
  assert.equal(none.weak.length, 0);
  const games = ['a', 'bb', 'ccc', 'dddd'].map(id => mk(id, 'rapid', [oppFork(false), oppFork(id === 'a'), quiet()]));
  const P = profile(games);
  assert.equal(P.byTopic.fork.opp, 8); assert.equal(P.byTopic.fork.miss, 7);
  const w = P.weak.find(x => x.id === 'topic:fork');
  assert.ok(w); assert.equal(w.conf.k, 'alta'); assert.equal(w.opps, 8);
  assert.deepEqual(confidence(2, 1).k, 'bassa'); assert.deepEqual(confidence(3, 2).k, 'media');
  assert.ok(wilsonLow(1, 2) < 0.5 && wilsonLow(9, 10) > 0.5);
});

test('diagnosi: cadenze separate e filtri', () => {
  const gs = [mk('r1', 'rapid', [errHang()]), mk('b1', 'blitz', [errHang()], { me: 'b', res: 'W', opp: { name: 'Pippo', rating: 1500 } })];
  assert.equal(filterGames(gs, { tc: 'rapid' }).length, 1);
  assert.equal(filterGames(gs, { color: 'b' }).length, 1);
  assert.equal(filterGames(gs, { res: 'W' }).length, 1);
  assert.equal(filterGames(gs, { opp: 'pip' }).length, 1);
  assert.equal(filterGames(gs, { eloMin: 1000 }).length, 1);
  assert.equal(profile(filterGames(gs, { tc: 'blitz' })).games, 1);
});

test('ipotesi decisionale solo con più osservazioni in più partite', () => {
  const cand = { k: 4, loss: 0.25, cls: 'mist', ph: 'mid', err: { cat: 'calc', sub: 'wrong-candidate', topics: [], cause: 'candidate' } };
  assert.ok(!profile([mk('a', 'rapid', [cand, cand, cand])]).weak.some(w => w.kind === 'hyp'), 'una sola partita non basta');
  assert.ok(profile(['a', 'bb', 'ccc'].map(id => mk(id, 'rapid', [cand]))).weak.some(w => w.kind === 'hyp'));
});

test('esercizi dalle partite: origine collegata alla debolezza, nessun doppione', () => {
  const g = mk('cc:1', 'rapid', [errHang()], { opp: { name: 'Rossi' } });
  const st = { mu: 1000, cards: {} };
  const r = cardsFromGame(g, st, 1e12);
  assert.equal(r.n, 1);
  const c = Object.values(r.cards)[0];
  assert.equal(c.src.origin.g, 'cc:1'); assert.equal(c.src.origin.opp, 'Rossi'); assert.equal(c.src.origin.w, 'sub:tactic:hanging');
  assert.equal(c.src.moves.length % 2, 1, 'la linea finisce con una mossa di chi risolve');
  assert.equal(cardsFromGame(g, { mu: 1000, cards: r.cards }).n, 0);
});

test('trasferimento e bonus per la sessione automatica', () => {
  const gs = [mk('a', 'rapid', [oppFork(false), oppFork(false)], { end: 100 }), mk('b', 'rapid', [oppFork(true), oppFork(true)], { end: 300 })];
  const t = transfer(gs, 'fork', 200);
  assert.deepEqual(t.before, { o: 2, m: 2 }); assert.deepEqual(t.after, { o: 2, m: 0 });
  const P = profile(['a', 'bb', 'ccc', 'dddd'].map(id => mk(id, 'rapid', [oppFork(false), oppFork(false)])));
  assert.ok(gameBias(P).fork > 0);
});

test('piano: solo diagnosi con confidenza almeno media, ogni priorità motivata e con obiettivo', () => {
  const P = profile(['a', 'bb', 'ccc', 'dddd'].map(id => mk(id, 'rapid', [oppFork(false), oppFork(false), errHang()])));
  const low = profile([mk('z', 'rapid', [errHang(), errHang()])]);
  const st = { mu: 1000, th: { fork: { n: 6, ok: 3, mu: 900 } }, cards: {} };
  const plan = buildPlan(P, st, { themeName: t => t, weakThemes: [], labWeak: [] });
  assert.ok(plan.length >= 1 && plan.length <= 5);
  for (const p of plan) { assert.ok(p.why.length > 10); assert.ok(p.goal.text); assert.ok(p.conf.v >= 2); }
  assert.equal(plan[0].src, 'partite');
  assert.equal(buildPlan(low, st, { themeName: t => t }).length, 0, 'confidenza bassa: solo da osservare');
  const s = sessionFor(plan[0], { min: 20, haveHard: true, gameCards: 2 });
  assert.equal(s.blocks[0].k, 'review'); assert.equal(s.blocks[0].origin, plan[0].id);
  assert.equal(s.blocks[s.blocks.length - 1].k, 'test');
  assert.ok(s.pri.title);
});

test('Sfida avanzata: fasce sopra il livello, complessità minima, allargamento se servono', () => {
  const pool = Array.from({ length: 400 }, (_, i) => ({ id: 'p' + i, d: 900 + i * 5, cx: i % 9 }));
  for (const t of Object.keys(TIERS)) {
    const l = tierPool(pool, 1000, t);
    assert.ok(l.length > 0);
    assert.ok(l.every(x => x.cx >= TIERS[t].minCx));
    assert.ok(tierTarget(1000, t) > 1000 + TIERS[t].gap[0]);
  }
  assert.ok(tierPool(pool, 1000, 'adv').every(x => x.d >= 1000));
});

test('motivi di una linea: matto in una e pezzo non difeso', () => {
  assert.deepEqual(lineTopics('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1', ['a1a8']), ['mate1']);
  assert.ok(lineTopics('4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', ['d1d5']).includes('hanging'));
});
