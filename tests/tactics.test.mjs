import { test } from 'node:test';
import assert from 'node:assert/strict';
import { topicUpdate, weakness, weakTopics, tacticPlan, woodpeckerSet, cycleSummary } from '../app/src/train/tactics.js';

test('statistiche per tema e debolezza', () => {
  let s; for (const ok of [1, 0, 0, 1, 0]) s = topicUpdate(s, !!ok, 20000);
  assert.equal(s.n, 5); assert.equal(s.ok, 2); assert.equal(s.ms, 20000);
  const good = { n: 20, ok: 19, recent: Array(15).fill(1) };
  assert.ok(weakness(s) > weakness(good));
  assert.equal(weakTopics({ fork: s, pin: good }, ['pin', 'fork'])[0].t, 'fork');
  // senza dati: prima i fondamentali
  assert.deepEqual(weakTopics({}, ['interference', 'fork', 'mate1']).map(x => x.t), ['mate1', 'fork', 'interference']);
});
test('sessione tattica: ripassi, temi deboli, sopra il livello, calcolo; temi intercalati', () => {
  const p = tacticPlan({ minutes: 30, due: 20, topics: ['fork', 'pin-abs', 'skewer', 'backrank'], tstat: { fork: { n: 10, ok: 3, recent: [0, 0, 1, 0, 0, 1, 0, 0, 0, 1] } }, mu: 1000 });
  assert.ok(p.length >= 18 && p.length <= 24, String(p.length));
  assert.ok(p.filter(x => x.type === 'review').length <= Math.round(p.length * 0.35));
  assert.equal(p.filter(x => x.topic === 'fork').length >= 4, true);
  assert.ok(p.some(x => x.type === 'line') && p.some(x => x.type === 'tacmix' && x.target > 1000));
  for (let i = 1; i < p.length; i++) if (p[i].topic && p[i].topic === p[i - 1].topic) assert.fail('stesso tema di fila');
  assert.ok(!tacticPlan({ minutes: 10, due: 0, topics: ['fork'], tstat: {}, mu: 900 }).some(x => x.type === 'line'));
});
test('Woodpecker: set vario alla difficoltà giusta e confronto fra cicli', () => {
  const pool = []; for (const t of ['fork', 'pin-abs', 'skewer']) for (let i = 0; i < 40; i++) pool.push({ id: t + i, d: 700 + i * 20, topics: [t] });
  const set = woodpeckerSet(pool, 30, 1000, () => 0.4);
  assert.equal(set.length, 30); assert.equal(new Set(set.map(x => x.id)).size, 30);
  assert.equal(new Set(set.slice(0, 3).map(x => x.topics[0])).size, 3);
  assert.ok(set.every(x => Math.abs(x.d - 900) <= 250));
  const c1 = cycleSummary(Array(30).fill(0).map((_, i) => ({ ok: i % 5 !== 0, ms: 40000 })));
  assert.equal(c1.advice, 'repeat'); assert.ok(Math.abs(c1.acc - 0.8) < 1e-9);
  const c2 = cycleSummary(Array(30).fill(0).map(() => ({ ok: true, ms: 20000 })), c1);
  assert.equal(c2.advice, 'harder'); assert.equal(c2.speedup, 2);
  assert.equal(cycleSummary([{ ok: false, ms: 1 }, { ok: true, ms: 1 }, { ok: false, ms: 1 }]).advice, 'repeat-slow');
});
import { TACTIC_THEORY, TACTIC_NAMES, xpFor, levelOf, stars, missions } from '../app/src/train/tactics.js';
test('teoria minima, punti, livelli, stelle, missioni', () => {
  for (const k of Object.keys(TACTIC_NAMES)) assert.ok(TACTIC_THEORY[k]?.length === 2, k);
  assert.equal(xpFor(1200, true, false), 12); assert.equal(xpFor(1200, true, true), 6); assert.equal(xpFor(400, true, false), 5); assert.equal(xpFor(1200, false), 1);
  assert.deepEqual(levelOf(0), { lv: 1, into: 0, need: 100 }); assert.equal(levelOf(100).lv, 2); assert.equal(levelOf(214).lv, 2); assert.equal(levelOf(215).lv, 3);
  assert.equal(stars({ n: 5, ok: 5 }), 0);
  assert.equal(stars({ n: 10, ok: 7, recent: Array(10).fill(1).map((x, i) => i < 7 ? 1 : 0) }), 1);
  assert.equal(stars({ n: 20, ok: 17, recent: Array(15).fill(1).map((x, i) => i < 12 ? 1 : 0) }), 2);
  assert.equal(stars({ n: 40, ok: 38, ms: 20000, recent: Array(15).fill(1) }), 3);
  assert.equal(stars({ n: 40, ok: 38, ms: 60000, recent: Array(15).fill(1) }), 2);   // senza velocità niente terza stella
  const m = missions({ today: 25, goal: 20, tacToday: false, due: 3, wpToday: 0 });
  assert.equal(m[0].done, true); assert.equal(m[1].done, false); assert.equal(m[2].id, 'rev');
  assert.equal(missions({ today: 0, goal: 20, tacToday: true, due: 0, wpToday: 12 })[2].done, true);
});

import { intStep, intRetry, intTakeRetry, intPickTopic, INT_MIN } from '../app/src/train/tactics.js';
test('intensivo: la scala converge all’85% di risposte giuste', () => {
  // simulazione: il giocatore ha forza 1000; la probabilità di risolvere scende con la difficoltà (logistica)
  let t = 700, ok = 0, n = 0, seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 6000; i++) { const p = 1 / (1 + Math.pow(10, (t - 1000) / 400)); const r = rnd() < p; t = intStep(t, r, 30000); if (i > 1000) { n++; ok += r; } }
  const acc = ok / n; assert.ok(acc > 0.8 && acc < 0.9, 'accuratezza ' + acc);
  assert.equal(intStep(INT_MIN, false, 1000), INT_MIN);
  assert.ok(intStep(1000, true, 5000) > intStep(1000, true, 60000));
});
test('intensivo: gli errori tornano dopo 3 e poi dopo 6, al massimo due volte', () => {
  let q = intRetry([], 'x', 10, 0); assert.deepEqual(q[0], { it: 'x', due: 13, tries: 1 });
  assert.equal(intTakeRetry(q, 12).item, null);
  const r = intTakeRetry(q, 13); assert.equal(r.item.it, 'x'); assert.equal(r.queue.length, 0);
  q = intRetry([], 'x', 13, 1); assert.equal(q[0].due, 19);
  assert.equal(intRetry([], 'x', 20, 2).length, 0);
});
test('intensivo: temi mai ripetuti di fila e tutti raggiungibili', () => {
  const topics = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], weak = ['a', 'b', 'c', 'd', 'e', 'f'];
  let last = null; const seen = new Set();
  for (let i = 0; i < 400; i++) { const t = intPickTopic(weak, topics, last); assert.notEqual(t, last); seen.add(t); last = t; }
  assert.equal(seen.size, topics.length);
});
test('missioni con l’intensivo', () => {
  const m = missions({ today: 0, goal: 20, tacToday: false, due: 0, wpToday: 0, intGoal: 100, intToday: 100 });
  assert.equal(m[0].id, 'int'); assert.equal(m[0].done, true);
});

import { comboMult, fireUpdate, fireState, chestRoll, ACHIEVEMENTS, newAchievements, weekXp, tired } from '../app/src/train/tactics.js';
test('combo', () => { assert.equal(comboMult(0), 1); assert.equal(comboMult(5), 1.5); assert.equal(comboMult(10), 2); assert.equal(comboMult(25), 3); });
test('fuoco: giorni consecutivi, scudi, spegnimento', () => {
  let f = fireUpdate(null, '2026-12-01'); assert.equal(f.n, 1);
  assert.equal(fireUpdate(f, '2026-12-01').n, 1);
  for (let d = 2; d <= 7; d++) f = fireUpdate(f, `2026-12-0${d}`);
  assert.equal(f.n, 7); assert.equal(f.freezes, 1); assert.ok(f.gained);
  assert.equal(fireState(f, '2026-12-08').state, 'todo');
  assert.equal(fireState(f, '2026-12-09').state, 'shield');
  const g = fireUpdate(f, '2026-12-09'); assert.equal(g.n, 8); assert.equal(g.freezes, 0); assert.ok(g.used);
  assert.equal(fireUpdate(g, '2026-12-12').n, 1); assert.equal(fireUpdate(g, '2026-12-12').best, 8);
  assert.equal(fireState(g, '2026-12-12').state, 'off');
});
test('forziere', () => {
  assert.equal(chestRoll(() => 0.1).kind, 'boost'); assert.equal(chestRoll(() => 0.3, 0).kind, 'shield');
  assert.equal(chestRoll(() => 0.3, 2).kind, 'xp'); const x = chestRoll(() => 0.9); assert.ok(x.xp >= 50 && x.xp <= 150);
});
test('trofei e settimana', () => {
  assert.equal(new Set(ACHIEVEMENTS.map(a => a.id)).size, ACHIEVEMENTS.length);
  assert.deepEqual(newAchievements({ intTotal: 150, intBest: 3 }), ['p100']);
  assert.deepEqual(newAchievements({ intTotal: 150, ach: { p100: 1 } }), []);
  const w = weekXp({ '2026-12-07': 100, '2026-12-08': 50, '2026-12-01': 70, '2026-11-20': 999 }, '2026-12-08');
  assert.deepEqual(w, { cur: 150, prev: 70 });
  assert.equal(tired(Array(25).fill(1)), false); assert.equal(tired([...Array(15).fill(1), ...Array(10).fill(0)]), true);
});

import { QUESTS, dailyQuests, questValue, LEAGUES, ghostRank, leagueUpdate, fireRepair, BOARD_THEMES } from '../app/src/train/tactics.js';
test('missioni del giorno', () => {
  const a = dailyQuests('2026-12-08'); assert.equal(a.length, 3); assert.equal(new Set(a.map(q => q.k)).size, 3);
  assert.deepEqual(dailyQuests('2026-12-08'), a);
  const all = new Set(); for (let d = 1; d <= 28; d++) dailyQuests(`2026-11-${String(d).padStart(2, '0')}`).forEach(q => all.add(q.id)); assert.ok(all.size >= 8);
  const acc = QUESTS.find(q => q.k === 'acc'); assert.equal(questValue(acc, { n: 24, ok: 24 }), 0); assert.equal(questValue(acc, { n: 30, ok: 26 }), 1);
  assert.equal(questValue(QUESTS[0], { ok: 99 }), 30);
});
test('lega contro te stesso', () => {
  const xp = { '2026-12-07': 100, '2026-11-30': 50, '2026-12-01': 500, '2026-11-23': 120 };
  const g = ghostRank(xp, '2026-12-07'); assert.equal(g.rank, 2); assert.equal(g.rows.length, 5);
  let lg = leagueUpdate(null, {}, '2026-11-30'); assert.equal(lg.tier, 0);
  lg = leagueUpdate(lg, { '2026-11-30': 300, '2026-11-24': 100 }, '2026-12-07'); assert.equal(lg.tier, 1); assert.equal(lg.moved, 1);
  assert.equal(leagueUpdate(lg, {}, '2026-12-08').moved, 0);
  const dn = leagueUpdate({ tier: 3, week: lg.week }, { '2026-12-01': 10, '2026-11-24': 100, '2026-11-17': 90, '2026-11-10': 80, '2026-11-03': 70 }, '2026-12-14'); assert.equal(dn.tier, 2);
  assert.equal(LEAGUES.length, 8);
});
test('riparazione del fuoco', () => {
  const f = fireUpdate({ n: 9, last: '2026-12-05', freezes: 0, best: 9 }, '2026-12-07'); assert.equal(f.n, 1); assert.equal(f.lost, 9);
  assert.equal(fireRepair(f, '2026-12-07', 15, 10), null);
  const r = fireRepair(f, '2026-12-07', 20, 10); assert.equal(r.n, 10); assert.equal(r.lost, 0);
  assert.equal(fireUpdate({ n: 9, last: '2026-12-02', freezes: 0, best: 9 }, '2026-12-07').lost, 0);
  assert.ok(BOARD_THEMES.every((t, i) => !i || t.lv > BOARD_THEMES[i - 1].lv));
});
