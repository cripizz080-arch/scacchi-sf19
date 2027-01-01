import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Chess } from '../app/chess.js';

const D = JSON.parse(readFileSync(new URL('../app/lab.json', import.meta.url)));
const uo = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const legal = (fen, u) => { const g = new Chess(fen); return g.moves({ verbose: true }).some(m => m.from + m.to + (m.promotion || '') === u || (m.from + m.to === u.slice(0, 4) && !u[4])); };

test('lab.json: abbastanza esercizi e id unici', () => {
  assert.ok(D.cond.length >= 300 && D.cand.length >= 300);
  const ids = [...D.cond, ...D.cand].map(x => x.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('condizioni: FEN legali, mossa legale, pezzi indispensabili coerenti', () => {
  for (const x of D.cond) {
    const g = new Chess(x.fen);
    assert.ok(legal(x.fen, x.m), x.id);
    assert.ok(x.e0 >= 250, 'la combinazione vince davvero: ' + x.id);
    assert.ok(x.ess.length >= 1 && x.irr.length >= 2, x.id);
    for (const e of x.ess) {
      const p = g.get(e.sq); assert.ok(p && p.color + p.type === e.p, x.id + ' ' + e.sq);
      assert.notEqual(p.type, 'k');
      assert.ok(e.em <= 60, 'senza il pezzo non vince più: ' + x.id);
      const f = new Chess(e.fen); assert.equal(f.get(e.sq), undefined); // il pezzo è davvero tolto
      assert.ok(legal(e.fen, x.m), 'la mossa resta legale senza il pezzo: ' + x.id);
      // una sola differenza fra le due posizioni
      const a = x.fen.split(' ')[0], b = e.fen.split(' ')[0];
      const exp = s => s.replace(/\d/g, d => '.'.repeat(+d));
      const diffs = [...exp(a)].filter((c, i) => c !== exp(b)[i]).length;
      assert.equal(diffs, 1, x.id);
    }
    for (const r of x.irr) assert.ok(!x.ess.some(e => e.sq === r.sq));
    // la linea della combinazione si gioca tutta
    const h = new Chess(x.fen); for (const u of x.line) h.move(uo(u));
  }
});

test('candidate: mosse legali, la migliore tranquilla, la trappola forzante e nettamente peggiore', () => {
  for (const x of D.cand) {
    const g = new Chess(x.fen);
    const best = x.opts.find(o => o.best), tempt = x.opts.find(o => o.tempt);
    assert.ok(best && tempt, x.id);
    for (const o of x.opts) assert.ok(legal(x.fen, o.u), x.id + ' ' + o.u);
    const mv = u => g.moves({ verbose: true }).find(m => m.from + m.to + (m.promotion || '') === u || (!u[4] && m.from + m.to === u));
    const b = mv(best.u), t = mv(tempt.u);
    assert.ok(!b.captured && !b.san.includes('+'), 'migliore tranquilla ' + x.id);
    assert.ok(t.captured || t.san.includes('+'), 'trappola forzante ' + x.id);
    assert.ok(!t.promotion || t.promotion === 'q', 'niente sottopromozioni come trappola ' + x.id);
    assert.ok(best.s - tempt.s >= 150, x.id);
    assert.ok(x.ok.includes(best.u) && !x.ok.includes(tempt.u));
    assert.equal(new Set(x.opts.map(o => o.u)).size, x.opts.length);
  }
});
