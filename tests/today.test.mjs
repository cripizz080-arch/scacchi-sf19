import test from 'node:test';
import assert from 'node:assert/strict';
import { errCategory, catOf, errMix, pwStep, PW, topWeak, todayPlan, missionsToday, weekGoals, repeatRate, calcTime, logAcc, milestones, TCOST } from '../app/src/train/today.js';

const DAY = 864e5, NOW = Date.UTC(2026, 11, 9, 12);

test('errCategory: i cinque tipi di errore richiesti', () => {
  assert.equal(errCategory({ ok: true, sk: 0, sm: 2 }), null);
  assert.equal(errCategory({ ok: false, sk: 0, sm: 2, wrongMs: 12000 }), 'motivo');
  assert.equal(errCategory({ ok: false, sk: 1, sm: 3, wrongMs: 20000 }), 'calcolo');
  assert.equal(errCategory({ ok: false, sk: 2, sm: 3 }), 'conclusione', 'tutta la combinazione tranne l’ultima mossa');
  assert.equal(errCategory({ ok: false, sk: 1, sm: 2 }), 'conclusione');
  assert.equal(errCategory({ ok: false, sk: 0, sm: 2, wrongMs: 9000, hangs: true }), 'minaccia');
  assert.equal(errCategory({ ok: false, sk: 0, sm: 1, wrongMs: 2500 }), 'impulsivo');
  assert.equal(errCategory({ ok: false, sk: 0, sm: 1, wrongMs: 8000, forcing: true }), 'impulsivo', 'scacco o cattura giocati senza verificare');
  assert.equal(errCategory({ ok: false, sk: 0, sm: 1, wrongMs: 15000, forcing: true }), 'motivo');
  assert.equal(errCategory({ ok: false, hint: true, sk: 0, sm: 1 }), 'aiuto');
  assert.equal(errCategory({ ok: false, shown: true, sk: 0, sm: 1 }), 'rinuncia');
});

test('catOf: compatibile con i tentativi registrati dalla 3.8 (solo ft)', () => {
  assert.equal(catOf({ ok: false, ft: 'calcolo' }), 'calcolo');
  assert.equal(catOf({ ok: false, ft: 'rinuncia' }), null);
  assert.equal(catOf({ ok: false, ft: 'motivo', ec: 'minaccia' }), 'minaccia');
  assert.equal(catOf({ ok: true, ec: 'minaccia' }), null);
});

function alogWith(n, cat, k, start = NOW - 10 * DAY, step = 3600e3) {
  const out = [];
  for (let i = 0; i < n; i++) out.push({ t: start + i * step, ok: i >= k, ec: i < k ? cat : undefined, tp: ['fork'], sm: 2, sk: 0 });
  return out.sort(() => 0);
}

test('pwStep: un tipo di errore frequente diventa una debolezza con obiettivo misurabile', () => {
  const a = alogWith(30, 'minaccia', 6);
  const { pw, events } = pwStep({}, a, NOW);
  assert.ok(pw.minaccia, 'rilevata');
  assert.equal(pw.minaccia.state, 'allenamento');
  assert.equal(pw.minaccia.base, +(6 / 30).toFixed(3));
  assert.equal(pw.minaccia.target, +(0.1).toFixed(3));
  assert.deepEqual(events[0], ['minaccia', 'rilevata']);
});

test('pwStep: pochi dati o errori sparsi non bastano', () => {
  assert.deepEqual(pwStep({}, alogWith(15, 'minaccia', 6), NOW).pw, {}, 'meno di 20 tentativi');
  const a = [...alogWith(10, 'minaccia', 3), ...alogWith(10, 'calcolo', 3, NOW - 5 * DAY), ...alogWith(10, 'motivo', 3, NOW - 3 * DAY)];
  assert.ok(!pwStep({}, a, NOW).pw.minaccia, 'un terzo degli errori, sotto la soglia del 35%');
});

test('pwStep: obiettivo raggiunto → verifica dopo 7 giorni → superata (o ricaduta)', () => {
  const pw0 = { minaccia: { state: 'allenamento', at: NOW - 20 * DAY, from: NOW - 20 * DAY, base: 0.2, target: 0.1 } };
  const good = alogWith(PW.trainN, 'minaccia', 1, NOW - 15 * DAY);
  let r = pwStep(pw0, good, NOW - 14 * DAY + PW.trainN * 3600e3);
  assert.equal(r.pw.minaccia.state, 'verifica');
  const verAt = r.pw.minaccia.verAt;
  const later = [...good, ...alogWith(PW.verN, 'minaccia', 1, verAt + DAY)];
  r = pwStep(r.pw, later, verAt + 2 * DAY);
  assert.equal(r.pw.minaccia.state, 'superata');
  const bad = [...good, ...alogWith(PW.verN, 'minaccia', 8, verAt + DAY)];
  const r2 = pwStep({ minaccia: { ...pw0.minaccia, state: 'verifica', verAt } }, bad, verAt + 2 * DAY);
  assert.equal(r2.pw.minaccia.state, 'allenamento');
  assert.equal(r2.pw.minaccia.rounds, 1);
});

test('pwStep: probabilità di dichiarare superata per caso una debolezza invariata', () => {
  // abitudine invariata: 20% di errori di quel tipo; serve ≤ 10% su 30 e poi su 20 esercizi
  let pass = 0; const N = 4000; let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < N; i++) {
    let k1 = 0; for (let j = 0; j < PW.trainN; j++) if (rnd() < 0.2) k1++;
    let k2 = 0; for (let j = 0; j < PW.verN; j++) if (rnd() < 0.2) k2++;
    if (k1 / PW.trainN <= 0.1 && k2 / PW.verN <= 0.1) pass++;
  }
  assert.ok(pass / N < 0.03, 'superata per caso: ' + (pass / N));
});

const S = () => ({
  tp: { fork: { mu: 800, rd: 70, n: 30, ok: 12, recent: [] }, pin: { mu: 1100, rd: 60, n: 30, ok: 25, recent: [] } },
  wd: { fork: { state: 'allenamento', at: NOW - 3 * DAY, confirmedAt: NOW - 3 * DAY, base: { mu: 760, gap: 300, d: 760 }, trained: 5, why: 'sotto la media' },
        overload: { state: 'verifica', verAt: NOW + 3 * DAY, base: { mu: 700, gap: 200, d: 700 } } },
  pw: { minaccia: { state: 'allenamento', from: NOW - DAY, base: 0.2, target: 0.1, cur: 0.15, n: 10 } },
  model: { threats: { mu: 700, rd: 60, n: 20, ok: 8, recent: [0, 0, 1, 0, 0, 1, 0, 0, 0, 1], days: [1, 2], last: NOW - DAY } },
});

test('topWeak: al massimo 5, ognuna con livello, obiettivo, verifica e peso', () => {
  const w = topWeak(S(), NOW, { threats: 1000 });
  assert.ok(w.length >= 3 && w.length <= 5);
  for (const x of w) { assert.ok(x.goal && x.verify && x.level?.txt, x.id); assert.ok(x.weight > 0 && x.weight <= 1); }
  const f = w.find(x => x.id === 't:fork'), o = w.find(x => x.id === 't:overload');
  assert.ok(f.progress > 0 && f.progress < 1, 'progresso sul distacco');
  assert.ok(o.weight < f.weight, 'in attesa della verifica pesa poco');
  assert.ok(w.find(x => x.id === 'e:minaccia'), 'debolezza di processo');
  assert.ok(w.find(x => x.id === 's:threats'), 'competenza sotto obiettivo');
});

test('topWeak: il peso cala quando il tema migliora', () => {
  const s1 = S(), s2 = S(); s2.tp.fork.mu = 1000;
  const a = topWeak(s1, NOW).find(x => x.id === 't:fork'), b = topWeak(s2, NOW).find(x => x.id === 't:fork');
  assert.ok(b.weight < a.weight, `${b.weight} < ${a.weight}`);
});

test('todayPlan: rispetta il tempo, mette prima i ripassi, contiene debolezze e processo', () => {
  const weak = topWeak(S(), NOW, { threats: 1000 });
  for (const m of [10, 20, 30, 45, 60]) {
    const p = todayPlan({ minutes: m, mu: 900, due: 4, gameN: 2, weak, acc: 0.8, recentN: 20, topics: ['fork', 'pin'] });
    const tot = p.reduce((a, x) => a + x.min, 0);
    assert.ok(tot <= m + 1.6 && tot >= m * 0.75, `${m} minuti: ${tot.toFixed(1)}`);
    assert.equal(p[0].type, 'review');
    assert.ok(p.some(x => x.wk === 't:fork'), 'debolezza principale presente');
    if (m >= 25) assert.ok(p.some(x => x.type === 'think'), 'calcolo profondo');
    if (m >= 20) assert.ok(p.some(x => x.type === 'trap'), 'trappola');
    if (m >= 45) assert.ok(p.some(x => x.type === 'pause'), 'pausa suggerita');
    for (const x of p) assert.ok(x.why, 'ogni voce dice perché');
  }
});

test('todayPlan: difficoltà adattiva e sessione di sola tattica', () => {
  const weak = topWeak(S(), NOW);
  const easy = todayPlan({ minutes: 20, mu: 900, weak, acc: 0.5, recentN: 20 }).filter(x => x.type === 'tacmix');
  const hard = todayPlan({ minutes: 20, mu: 900, weak, acc: 0.9, recentN: 20 }).filter(x => x.type === 'tacmix');
  assert.ok(Math.max(...easy.map(x => x.target)) < Math.max(...hard.map(x => x.target)));
  const t = todayPlan({ minutes: 30, mu: 900, weak, tacOnly: true });
  assert.ok(t.every(x => ['review', 'tactic', 'tacmix', 'game', 'trap', 'defense', 'line'].includes(x.type)), t.map(x => x.type).join());
});

test('todayPlan: senza dati funziona lo stesso', () => {
  const p = todayPlan({ minutes: 20 });
  assert.ok(p.length >= 8);
  assert.ok(p.every(x => TCOST[x.type] != null));
});

test('missionsToday: tre missioni legate alle debolezze, deterministiche', () => {
  const weak = topWeak(S(), NOW);
  const today = Array.from({ length: 8 }, (_, i) => ({ t: NOW, tp: ['fork'], ok: i < 6 }));
  const m = missionsToday({ weak, today, due: 5, minutes: 30 });
  assert.equal(m.length, 3);
  assert.ok(m[0].n.includes('Forchetta') && m[0].done);
  assert.deepEqual(missionsToday({ weak, today, due: 5, minutes: 30 }), m);
});

test('weekGoals: tempo realistico dalla mediana delle settimane precedenti', () => {
  assert.equal(weekGoals({ pastWeeks: [] }).find(g => g.id === 'min').of, 90);
  assert.equal(weekGoals({ pastWeeks: [100, 120, 200, 0] }).find(g => g.id === 'min').of, 130);
  assert.equal(weekGoals({ pastWeeks: [1000, 1200, 900] }).find(g => g.id === 'min').of, 420);
});

test('misure: errori ripetuti, tempo di calcolo, precisione', () => {
  const a = [...Array.from({ length: 10 }, (_, i) => ({ t: NOW - DAY, k: 'rev', ok: i < 7 })), ...Array.from({ length: 6 }, (_, i) => ({ t: NOW - DAY, k: 'new', ok: true, sm: 2, ms: 10000 + i * 1000 }))];
  assert.equal(repeatRate(a, NOW).v, 0.3);
  assert.equal(calcTime(a, NOW).ms, 13000);
  assert.equal(logAcc([{ t: NOW, ok: true }], NOW).v, null, 'sotto 5 prove non si calcola');
});

test('traguardi: solo competenze dimostrate', () => {
  const m = milestones({ cons: 1, wdDone: 0, pwDone: 0, deepGood: 2, defN: 25, defAcc: 0.72, found: 0 });
  assert.deepEqual(m.filter(x => x.ok).map(x => x.id), ['cons1', 'def']);
});

test('errMix conta solo i tipi classificati', () => {
  const m = errMix([{ t: NOW, ok: false, ec: 'calcolo' }, { t: NOW, ok: false, ft: 'aiuto' }, { t: NOW, ok: true }], NOW);
  assert.equal(m.n, 3); assert.equal(m.err, 1); assert.equal(m.by.calcolo, 1);
});
