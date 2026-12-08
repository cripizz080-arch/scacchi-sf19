import { test } from 'node:test';
import assert from 'node:assert/strict';
import { analyzeLine, pinKind, between } from '../app/src/learn/detect.js';
import { isolated, doubled, passed, backward, files, outposts, majority, worstPieces } from '../app/src/learn/structure.js';

test('schemi tattici: inchiodature assolute e relative, forchetta, attacco doppio', () => {
  assert.equal(pinKind('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', 'f1b5').kind, 'abs');
  assert.equal(pinKind('k7/8/4q3/3n4/8/8/8/K4B2 w - - 0 1', 'f1c4').kind, 'rel');
  assert.ok(analyzeLine('4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', ['f1b5']).topics.includes('pin-abs'));
  assert.ok(analyzeLine('r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', ['b5c7']).topics.includes('fork'));
  assert.ok(analyzeLine('r7/7k/8/8/8/8/8/1K2Q3 w - - 0 1', ['e1e4']).topics.includes('double'));
  assert.deepEqual(between('a1', 'd4'), ['b2', 'c3']); assert.equal(between('a1', 'b3'), null);
});
test('matto in più mosse, traversa, scacco di scoperta, linee illegali', () => {
  const r = analyzeLine('1r4k1/5ppp/8/8/8/8/4R3/4R1K1 w - - 0 1', ['e2e8', 'b8e8', 'e1e8']);
  assert.ok(r.topics.includes('mate-n') && r.topics.includes('backrank'));
  assert.ok(analyzeLine('3k4/8/8/8/3N1q2/8/8/3RK3 w - - 0 1', ['d4e6']).topics.some(t => t === 'disc-check' || t === 'double-check'));
  assert.ok(analyzeLine('4k3/8/8/8/8/8/8/4K3 w - - 0 1', ['e1e5']).facts.illegal);
});
test('eliminazione del difensore: si cattura il pezzo che difendeva', () => {
  // la torre bianca cattura il cavallo che difende la torre in a8; il re riprende? no: poi l'alfiere prende in a8
  const fen = 'r5k1/8/1n6/8/8/8/6B1/1R4K1 w - - 0 1';
  const r = analyzeLine(fen, ['b1b6', 'g8g7', 'g2a8']);
  assert.ok(r.topics.includes('removal'), JSON.stringify(r));
});
test('struttura pedonale e fattori strategici', () => {
  const fen = '4k3/p1p5/8/3P4/8/1P6/1P4P1/4K3 w - - 0 1';
  assert.deepEqual(doubled(fen, 'w'), ['b2', 'b3']);
  assert.deepEqual(isolated(fen, 'w'), ['b2', 'b3', 'd5', 'g2']);   // i pedoni b doppiati sono anche isolati
  assert.deepEqual(passed(fen, 'w'), ['g2']);
  assert.deepEqual(files(fen, 'w').open, ['e', 'f', 'h']);
  assert.ok(files(fen, 'w').semi.includes('a') && files(fen, 'w').semi.includes('c'));
  assert.equal(majority(fen, 'w'), 'donna');
  // avamposto classico: d5 per il Bianco con pedone e4, senza pedoni neri su c ed e davanti
  assert.ok(outposts('4k3/pp3ppp/3p4/8/4P3/8/PPP2PPP/4K3 w - - 0 1', 'w').includes('d5'));
  assert.ok(!outposts('4k3/pp2pppp/3p4/8/4P3/8/PPP2PPP/4K3 w - - 0 1', 'w').includes('d5'));
  // pedone arretrato: d6 nero con pedoni c ed e avanzati, casa d5 controllata dal pedone bianco e4
  assert.ok(backward('4k3/8/3p4/2p1p3/4P3/8/8/4K3 b - - 0 1', 'b').includes('d6'));
  // pezzo peggiore: torre in a1 e cavallo in g1 con 3 mosse contro le 8 dell'alfiere
  assert.deepEqual(worstPieces('4k3/8/8/8/8/1P1P4/PBP5/R3K1N1 w - - 0 1', 'w'), ['a1', 'g1']);
});
import { Chess } from '../app/chess.js';
import { LESSONS, SUBJECTS, TRAPS, lessonProgress, TOPIC_LESSON, CAUSE_LESSON } from '../app/src/learn/curriculum.js';
import { caroKann, drillPositions, judgeRepMove, nodeAt, addLine, removeAt, emptyTree, opponentReply, leaves, CK_LINES } from '../app/src/learn/repertoire.js';
import { explainError, encyclopedia } from '../app/src/learn/mentor.js';
import { describe, miniPosition, attackersQuestion, checksQuestion, nextMental } from '../app/src/learn/mental.js';
import { weeklyReport } from '../app/src/train/report.js';

test('accademia: lezioni complete e coerenti, trappole che finiscono davvero come dichiarato', () => {
  const ids = new Set();
  for (const l of LESSONS) {
    assert.ok(!ids.has(l.id), l.id); ids.add(l.id);
    assert.ok(SUBJECTS.some(s => s.id === l.subject), l.id);
    assert.ok(l.theory.length >= 2 && l.goal && l.principle && l.title, l.id);
    assert.ok(l.sets || l.struct || l.strategy || l.opening || l.tasks || l.traps, l.id + ': nessuna fonte di esercizi');
  }
  for (const id of [...Object.values(TOPIC_LESSON), ...Object.values(CAUSE_LESSON)].filter(Boolean)) assert.ok(ids.has(id), id);
  for (const t of TRAPS) { const g = new Chess(); for (const m of t.moves.split(' ')) g.move(m); for (const m of t.solution.split(' ')) g.move(m);
    if (t.solution.endsWith('#')) assert.ok(g.isCheckmate(), t.id); }
  const p = lessonProgress(LESSONS[0], { theory: 1, example: 1, guided: 4, solo: 1 }); assert.equal(p.done, 3); assert.equal(p.complete, false);
});
test('repertorio Caro-Kann: legale, allenabile, giudizio delle mosse, modifica', () => {
  const r = caroKann(); assert.equal(leaves(r.tree).length, CK_LINES.length);
  const d = drillPositions(r.tree, 'b'); assert.ok(d.length >= 30);
  assert.equal(d[0].san, 'c6');
  assert.equal(judgeRepMove(r.tree, ['e2e4'], 'c7c6').kind, 'main');
  assert.equal(judgeRepMove(r.tree, ['e2e4'], 'e7e5').kind, 'out');
  const t = emptyTree(); assert.ok(addLine(t, ['e4', 'c6'])); assert.equal(addLine(t, ['e4', 'e4']), false);
  assert.ok(addLine(t, ['e4', 'c5'])); assert.equal(nodeAt(t, ['e2e4']).children.length, 2);
  assert.ok(removeAt(t, ['e2e4', 'c7c5'])); assert.equal(nodeAt(t, ['e2e4']).children.length, 1);
  const root = nodeAt(r.tree, ['e2e4', 'c7c6']); const rep = opponentReply(root, () => 0, () => 0); assert.ok(rep && rep.san);
});
test('maestro: spiegazione con mossa giocata, migliore, minaccia, idea, principio, lezione ed esercizi', () => {
  const g = new Chess(); for (const m of 'e4 e5 Nf3 Nc6'.split(' ')) g.move(m);
  const x = explainError({ fen: g.fen(), played: 'f3g5', bestPv: ['f1c4', 'f8c5'], replyPv: ['d8g5'], wb: 52, wa: 20, cause: 'minaccia' });
  assert.equal(x.playedSan, 'Ng5'); assert.equal(x.bestSan, 'Bc4');
  assert.ok(x.threat && x.threat.includes('Qxg5'), x.threat);
  assert.ok(x.why.includes('52%') && x.why.includes('20%'));
  assert.ok(x.reasoning.length >= 2 && x.principle && x.lesson === 'c-opp');
  const fk = explainError({ fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', played: 'e1e2', bestPv: ['b5c7', 'e8d7', 'c7a8'], replyPv: [], wb: 95, wa: 50, cause: 'tattico' });
  assert.ok(fk.topics.includes('fork') && fk.lesson === 't-fork' && fk.drill.topic === 'fork');
  const now = Date.UTC(2026, 10, 1), D = 864e5;
  const enc = encyclopedia([{ cause: 'minaccia', topics: [], when: now - 5 * D }, { cause: 'minaccia', topics: [], when: now - 40 * D }, { cause: 'minaccia', topics: [], when: now - 45 * D }, { cause: 'tattico', topics: ['fork'], when: now - 2 * D }], { recent: 2, before: 2 }, now);
  const m = enc.find(e => e.key === 'causa:minaccia'); assert.equal(m.n, 3); assert.equal(m.trend, 'migliora');
  assert.equal(enc.find(e => e.key === 'schema:fork').trend, 'nuovo');
});
test('scacchiera mentale: descrizione, posizioni ridotte legali, domande con risposta vera', () => {
  const f = 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQK2R w KQkq - 4 4';
  assert.ok(describe(f).startsWith('Bianco: Re e1, Donna d1'));
  let seed = 3; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 20; i++) { const m = miniPosition(f, 4, rnd); assert.ok(m); assert.equal(new Chess(m).board().flat().filter(Boolean).length, 6); }
  const q = attackersQuestion(f, rnd); const g = new Chess(f); assert.deepEqual([...g.attackers(q.sq, q.color)].sort(), q.answer);
  assert.equal(checksQuestion(f).yes, true);                 // Axf7+
  assert.equal(nextMental(0, false), 0); assert.equal(nextMental(2, true), 3);
});
test('rapporto settimanale: numeri dai dati registrati, piano di 7 giorni', () => {
  const now = new Date(2026, 10, 27, 12).getTime(), D = 864e5;
  const dk = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
  const s = { time: { [dk(now)]: 30 * 60000, [dk(now - 7 * D)]: 10 * 60000 }, days: { [dk(now)]: { n: 12 } }, mlog: [{ t: now, m: 'fork', ok: false }, { t: now, m: 'fork', ok: false }, { t: now, m: 'pin', ok: true }], model: {}, mhist: [] };
  const r = weeklyReport(s, now);
  assert.equal(r.minutes, 30); assert.equal(r.minutesPrev, 10); assert.equal(r.exercises, 12);
  assert.ok(Math.abs(r.success - 1 / 3) < 1e-9); assert.equal(r.repeated[0].m, 'fork'); assert.equal(r.plan.length, 7);
  assert.ok(r.answers.improved.includes('incertezza'));
});
import { whiteE4, blackD4, parseAnnotated } from '../app/src/learn/repertoire.js';
test('repertori pronti: varianti legali e note sulle mosse giuste', () => {
  const p = parseAnnotated('e4 {centro} e5 Nf3 {sviluppo}');
  assert.deepEqual(p.sans, ['e4', 'e5', 'Nf3']); assert.equal(p.notes[0], 'centro'); assert.equal(p.notes[2], 'sviluppo');
  const w = whiteE4(), b = blackD4();
  assert.equal(drillPositions(w.tree, 'w')[0].san, 'e4');
  assert.ok(drillPositions(b.tree, 'b').some(d => d.san === 'c6'));
  assert.ok(leaves(w.tree).length >= 10 && leaves(b.tree).length >= 8);
  assert.ok(nodeAt(w.tree, ['e2e4', 'c7c5']).children[0].note.includes('Alapin'));
});
