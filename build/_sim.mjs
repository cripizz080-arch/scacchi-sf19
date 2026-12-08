// Simulazione: un allievo con livelli veri noti si allena con il sistema. Le stime devono avvicinarsi ai livelli veri
// e l'allenatore deve dedicare più tempo al punto debole. (Verifica degli algoritmi, non dati dell'utente.)
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { applyResult, skillsOf, estimate } from '../app/src/train/model.js';
import { planSession } from '../app/src/train/session.js';
import { beltTargets } from '../app/src/train/path.js';

test('simulazione: le stime convergono e il punto debole riceve più allenamento', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const TRUE = { tactics: 1100, patterns: 1050, threats: 700, defense: 800, visualization: 900, calculation: 950, evaluation: 1000, strategy: 1000, candidates: 950, prophylaxis: 750, advantage: 1000, endgame: 1000, opening: 1000 };
  let model = {}; const share = {}; let now = Date.UTC(2026, 0, 1, 18);
  const TASK_EX = t => { const b = t.split(':')[0]; return b === 'puzzle' || b === 'motif' ? { kind: 'fork' } : b === 'drill' ? { kind: t.includes('save') ? 'save' : 'mate1' } : { task: b }; };
  for (let day = 0; day < 30; day++, now += 864e5) {
    const plan = planSession({ minutes: 25, now, cards: {}, model, gameItems: [], targets: beltTargets('gialla'), rng: rnd });
    for (const it of plan) {
      const ex = TASK_EX(it.type), sk = skillsOf(ex);
      // probabilità di successo: media pesata dei livelli veri delle competenze coinvolte contro la difficoltà
      const w = Object.values(sk).reduce((a, b) => a + b, 0), lvl = Object.entries(sk).reduce((a, [k, v]) => a + TRUE[k] * v, 0) / w;
      const d = it.target ?? 900, ok = rnd() < 1 / (1 + Math.pow(10, (d - lvl) / 400));
      model = applyResult(model, ex, { score: ok ? 1 : 0, d, now });
      for (const k of Object.keys(sk)) share[k] = (share[k] || 0) + sk[k];
    }
  }
  const err = k => Math.abs(estimate(model[k], now).mu - TRUE[k]);
  console.log(JSON.stringify(Object.fromEntries(Object.keys(TRUE).filter(k=>model[k]).map(k=>[k,[TRUE[k],estimate(model[k],now).mu,estimate(model[k],now).rd]]))), JSON.stringify(Object.fromEntries(Object.entries(share).map(([k,v])=>[k,Math.round(v)]))));
  for (const k of ["tactics", "threats", "visualization"]) assert.ok(err(k) < 200, `${k}: stima ${estimate(model[k], now).mu}, vero ${TRUE[k]}`);
  assert.ok(estimate(model.threats, now).mu < estimate(model.tactics, now).mu, 'ordine delle competenze rispettato');
  assert.ok(share.threats > share.tactics, `minacce ${share.threats.toFixed(1)} vs tattica ${share.tactics.toFixed(1)}`);
  assert.ok(estimate(model.threats, now).rd < 120, 'incertezza ridotta dopo un mese');
});
