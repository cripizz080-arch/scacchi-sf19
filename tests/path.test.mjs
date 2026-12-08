import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BELTS, EXAM, beltProgress, examSet, finishExam, recordDay, todayCount, streak, history, ladderLevel, ladderWin, dayKey } from '../app/src/train/path.js';

const DAY = 864e5, NOW = new Date(2026, 10, 28, 15).getTime();
test('cintura bianca: avanzamento dai fondamentali risolti', () => {
  const s = { belt: 0, th: { mate1: { ok: 20, n: 25 }, hanging: { ok: 25, n: 26 }, defend: { ok: 10, n: 14 } } };
  const p = beltProgress(s);
  assert.equal(p.belt.id, 'bianca'); assert.equal(p.done, 55); assert.equal(p.ready, false);
  s.th.defend.ok = 15; assert.equal(beltProgress(s).ready, true);
});
test('esame: passa con al massimo 2 errori e la nuova cintura parte da zero', () => {
  const s = { belt: 0, th: { fork: { ok: 7, n: 9 }, mate1: { ok: 60, n: 60 } } };
  const r = finishExam(s, 2);
  assert.equal(r.passed, true); assert.equal(r.s.belt, 1);
  assert.equal(beltProgress(r.s).done, 0);                 // le 7 forchette già fatte non contano
  assert.equal(finishExam(s, 3).passed, false); assert.equal(finishExam(s, 3).s.belt, 0);
});
test('esame: 15 esercizi dei temi della cintura', () => {
  const items = Array.from({ length: 40 }, (_, i) => ({ id: 'x' + i, kind: ['fork', 'pin', 'mate1', 'skewer'][i % 4], rating: 900 }));
  const set = examSet(items, BELTS[1], new Set());
  assert.equal(set.length, EXAM.n);
  assert.ok(set.every(p => ['fork', 'pin', 'skewer'].includes(p.kind)));
});
test('cintura blu: finali + Stockfish 1200', () => {
  const s = { belt: 4, ends: { kq: 1, kr: 1, kp: 1, kpd: 1, lucena: 1 }, ladderBest: 1100 };
  assert.equal(beltProgress(s).complete, false);
  assert.equal(beltProgress({ ...s, ladderBest: 1200 }).complete, true);
});
test('obiettivo del giorno e serie di giorni', () => {
  let s = {};
  for (let d = 3; d >= 1; d--) for (let i = 0; i < 20; i++) s = recordDay(s, NOW - d * DAY, 900 + d);
  assert.equal(streak(s, NOW), 3);                          // oggi non ancora raggiunto: conta fino a ieri
  for (let i = 0; i < 20; i++) s = recordDay(s, NOW, 950);
  assert.equal(todayCount(s, NOW), 20); assert.equal(streak(s, NOW), 4);
  assert.equal(streak(s, NOW + 2 * DAY), 0);                // saltato un giorno: serie interrotta
  assert.deepEqual(history(s).map(h => h.r), [903, 902, 901, 950]);
  assert.equal(dayKey(NOW), '2026-11-28');
});
test('Scala: si parte poco sopra il punteggio e si sale di 100', () => {
  assert.equal(ladderLevel({ rating: 850 }), 900);
  const s = ladderWin({ rating: 850 });
  assert.equal(s.ladder, 1000); assert.equal(s.ladderBest, 900);
});
