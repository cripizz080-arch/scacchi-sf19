import { test } from 'node:test';
import assert from 'node:assert/strict';
import { gradeAttempt, review, newCard, retrievability, dueCards, migrateOldSrs, measuredRetention, needsPrep, DAY } from '../app/src/train/srs.js';
import { updateSkill, newSkill, status, estimate, skillsOf, applyResult, wilsonLow, needScore, seedFromLegacy, stability, reach } from '../app/src/train/model.js';
import { planSession, interleave, sessionSummary } from '../app/src/train/session.js';
import { beltTargets, beltReadiness, examSetFresh, examPassed, recheckDue, BELTS } from '../app/src/train/path.js';
import { errorCause } from '../app/src/review/errtype.js';
import { Chess } from '../app/chess.js';

const T0 = Date.UTC(2026, 10, 1, 9);
test('voto: la velocità non basta per "facile", serve la sicurezza; aiuti e tentativi contano', () => {
  assert.equal(gradeAttempt({ ok: false }), 1);
  assert.equal(gradeAttempt({ ok: true, hint: true }), 1);
  assert.equal(gradeAttempt({ ok: true, attempts: 2 }), 2);
  assert.equal(gradeAttempt({ ok: true, ms: 5000, expected: 20000 }), 3);              // veloce ma senza sicurezza dichiarata
  assert.equal(gradeAttempt({ ok: true, ms: 5000, expected: 20000, conf: 'sure' }), 4);
  assert.equal(gradeAttempt({ ok: true, ms: 5000, expected: 20000, conf: 'guess' }), 2); // tirato a indovinare
  assert.equal(gradeAttempt({ ok: true, ms: 80000, expected: 20000 }), 2);
});
test('intervalli dinamici: crescono con i successi, più se facile e se il ricordo era sbiadito; crollano con un errore', () => {
  let c = review(newCard('x'), 3, T0); assert.ok(c.due - T0 >= 3.5 * DAY && c.due - T0 <= 4.5 * DAY);
  const good = review(c, 3, c.due), easy = review(c, 4, c.due), hard = review(c, 2, c.due);
  assert.ok(easy.S > good.S && good.S > hard.S && hard.S > c.S, `${hard.S} ${good.S} ${easy.S}`);
  const late = review(c, 3, c.due + 10 * DAY);                                            // ripasso in ritardo riuscito: più stabile
  assert.ok(late.S > good.S);
  const lapse = review(good, 1, good.due); assert.ok(lapse.S < good.S * 0.3 + 1e-9); assert.equal(lapse.due - good.due, 10 * 6e4);
  assert.ok(retrievability(good, good.last + good.S * DAY) > 0.88 && retrievability(good, good.last + good.S * DAY) < 0.92);
  // sequenza realistica: quattro successi portano oltre 3 settimane
  let k = review(newCard('y'), 3, T0); for (let i = 0; i < 4; i++) k = review(k, 3, k.due); assert.ok(k.S > 21, String(k.S));
});
test('preparatori dopo due errori di fila; ripassi ordinati dal più dimenticato', () => {
  let c = review(newCard('z'), 1, T0); c = review(c, 1, c.due); assert.ok(c.prep && needsPrep(c));
  const a = { ...review(newCard('a'), 3, T0) }, b = { ...review(newCard('b'), 3, T0 - 20 * DAY) };
  const due = dueCards({ a, b }, T0 + 30 * DAY); assert.equal(due[0].id, 'b');
});
test('migrazione dal vecchio ripasso a scatole e ritenzione misurata', () => {
  const m = migrateOldSrs({ p1: { box: 2, due: T0 + DAY, p: { fen: 'x' } } });
  assert.equal(m.p1.S, 7); assert.equal(m.p1.due, T0 + DAY); assert.equal(m.p1.p.fen, 'x');
  let c = review(newCard('r'), 3, T0); c = review(c, 3, c.due); c = review(c, 1, c.due);
  const r = measuredRetention({ r: c }); assert.equal(r.n, 2); assert.equal(r.k, 1);
});
test('competenze: stima con incertezza, correzione per il caso, stato acquisito solo con prove e verifica', () => {
  let s = newSkill();
  for (let i = 0; i < 12; i++) s = updateSkill(s, { score: 1, d: 1000, now: T0 + i * DAY / 2 });
  assert.ok(s.mu > 1150 && s.rd < 200, `${s.mu} ${s.rd}`);
  assert.equal(status(s, T0 + 6 * DAY), 'da verificare');
  const v = updateSkill(s, { score: 1, d: s.mu + 150, now: T0 + 7 * DAY, verify: true }); assert.equal(status(v, T0 + 7 * DAY), 'acquisita');
  // indovinare a caso su 2 opzioni: 12 risposte giuste valgono molto meno
  let g = newSkill(); for (let i = 0; i < 12; i++) g = updateSkill(g, { score: 1, d: 1000, chance: 0.5, now: T0 + i * DAY / 2 });
  assert.ok(g.mu - 1000 < (s.mu - 1000) * 0.7, `${g.mu} vs ${s.mu}`);
  // regressione
  let r = v; for (let i = 0; i < 6; i++) r = updateSkill(r, { score: 0, d: 900, now: T0 + (10 + i) * DAY }); assert.equal(status(r, T0 + 16 * DAY), 'in regressione');
  const e = estimate(s, T0 + 6 * DAY); assert.ok(e.lo < e.mu && e.hi > e.mu);
  assert.ok(estimate(s, T0 + 200 * DAY).rd > estimate(s, T0 + 6 * DAY).rd);   // l'inattività aumenta l'incertezza
  assert.ok(wilsonLow(10, 10) < 1 && wilsonLow(10, 10) > 0.75);
  assert.ok(stability(s) > 0.9); assert.equal(reach(s), 1000);
});
test('esercizio -> competenze, priorità e semina dai vecchi dati', () => {
  assert.ok(skillsOf({ kind: 'fork' }).tactics === 1); assert.ok(skillsOf({ task: 'vis' }).visualization === 1);
  const m = applyResult({}, { task: 'line' }, { score: 1, d: 1000, now: T0 }); assert.ok(m.calculation && m.visualization);
  const weak = { ...newSkill(), mu: 700, rd: 80, n: 20, last: T0 }, strong = { ...newSkill(), mu: 1300, rd: 80, n: 20, last: T0 };
  assert.ok(needScore(weak, 1000, T0) > needScore(strong, 1000, T0));
  const seed = seedFromLegacy({ fork: { ok: 8, n: 10 } }, {}, T0); assert.ok(seed.tactics.mu > 900 && seed.tactics.rd >= 160);
});
test('sessione: ripassi, partite, punti deboli, verifica; durata rispettata; intercalata', () => {
  const cards = {}; for (let i = 0; i < 30; i++) cards['c' + i] = { ...review(newCard('c' + i, { kind: 'fork' }), 3, T0 - 10 * DAY) };
  const model = { threats: { ...newSkill(), mu: 600, rd: 70, n: 30, recent: Array(12).fill(0.5), last: T0, days: [1, 2] },
    tactics: { ...newSkill(), mu: 1400, rd: 60, n: 40, recent: Array(12).fill(1), last: T0, days: [1, 2, 3], lastVerify: 0 } };
  for (const len of [12, 25, 45]) {
    const p = planSession({ minutes: len, now: T0, cards, model, gameItems: [{ kind: 'game', why: 'x' }], targets: beltTargets('gialla'), rng: () => 0.5 });
    const min = p.reduce((a, x) => a + x.min, 0);
    assert.ok(min <= len + 3 && min >= len * 0.6, `${len}: ${min}`);
    assert.ok(p.some(x => x.type === 'review') && p.some(x => x.type === 'game'));
    assert.ok(p.some(x => x.skill === 'threats'), 'punto debole presente');
    assert.ok(p.some(x => x.verify && x.skill === 'tactics'), 'verifica della competenza "acquisita"');
    for (let i = 2; i < p.length; i++) assert.ok(!(p[i].type === 'review' && p[i - 1].type === 'review' && p[i - 2].type === 'review') || p.slice(i).every(x => x.type === 'review'));
    if (len < 30) assert.ok(!p.some(x => ['convert', 'ends', 'think', 'guess'].includes(x.type)));
    const per = {}; for (const x of p.filter(x => x.type !== 'review')) per[x.type] = (per[x.type] || 0) + 1;
    assert.ok(Object.values(per).every(n => n <= Math.max(2, Math.round(len / 10) + 1)), JSON.stringify(per));
  }
  const sm = sessionSummary([{ type: 'review', score: 1, skills: ['tactics'], ms: 60000 }, { type: 'vis', score: 0, skills: ['visualization'], ms: 30000 }]);
  assert.equal(sm.reviews.k, 1); assert.equal(sm.ok, 1);
});
test('cinture: requisiti misurati, esame con esercizi mai visti e massimo un errore per tema', () => {
  const est = st => ({ mu: st?.mu ?? 1000, rd: st?.rd ?? 350 });
  assert.equal(beltReadiness({}, 'gialla', est).ready, false);
  const good = { tactics: { mu: 1000, rd: 60, n: 30 }, patterns: { mu: 1000, rd: 60, n: 30 }, threats: { mu: 900, rd: 60, n: 30 } };
  assert.equal(beltReadiness(good, 'gialla', est).ready, true);
  assert.equal(beltReadiness({ ...good, threats: { mu: 900, rd: 200, n: 30 } }, 'gialla', est).ready, false);   // troppo incerto
  const items = []; for (const k of ['fork', 'pin', 'skewer']) for (let i = 0; i < 10; i++) items.push({ id: k + i, kind: k });
  const set = examSetFresh(items, BELTS[1], new Set(['fork0', 'fork1']), () => 0.3);
  assert.equal(set.length, 15); assert.ok(!set.some(x => x.id === 'fork0'));
  assert.equal(new Set(set.slice(0, 3).map(x => x.examTheme)).size, 3);
  assert.equal(examPassed([{ ok: false, theme: 'fork' }, { ok: false, theme: 'fork' }, { ok: true, theme: 'pin' }]).passed, false);
  assert.equal(examPassed([{ ok: false, theme: 'fork' }, { ok: false, theme: 'pin' }, { ok: true, theme: 'pin' }]).passed, true);
  assert.equal(recheckDue({ belt: 2, exams: [{ passed: true, at: T0 }] }, T0 + 31 * DAY), true);
  assert.equal(recheckDue({ belt: 2, exams: [{ passed: true, at: T0 }] }, T0 + 5 * DAY), false);
});
test('cause degli errori: nove categorie con indizi', () => {
  const after = ms => { const c = new Chess(); for (const m of ms.split(' ')) c.move(m); return c.fen(); };
  const it = after('e4 e5 Nf3 Nc6');
  assert.equal(errorCause({ fen: it, played: 'f3g5', bestPv: ['f1c4'], replyPv: ['d8g5'] }).cause, 'minaccia');
  assert.equal(errorCause({ fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', played: 'e1e2', bestPv: ['b5c7', 'e8d7', 'c7a8'], replyPv: [] }).cause, 'tattico');
  const start = new Chess().fen();
  assert.equal(errorCause({ fen: start, played: 'a2a3', bestPv: ['e2e4', 'e7e5'], replyPv: ['e7e5'], phase: 'open' }).cause, 'apertura');
  assert.equal(errorCause({ fen: start, played: 'a2a3', bestPv: ['e2e4', 'e7e5'], replyPv: ['e7e5'], phase: 'mid', wb: 20 }).cause, 'difensivo');
  assert.equal(errorCause({ fen: start, played: 'a2a3', bestPv: ['e2e4', 'e7e5'], replyPv: ['e7e5'], phase: 'end' }).cause, 'finale');
  assert.equal(errorCause({ fen: start, played: 'a2a3', bestPv: ['e2e4', 'e7e5'], replyPv: ['e7e5'], phase: 'mid' }).cause, 'strategico');
  const e = errorCause({ fen: start, played: 'a2a3', bestPv: ['e2e4'], replyPv: ['e7e5'], phase: 'mid' }); assert.ok(e.evidence.length >= 1);
});
