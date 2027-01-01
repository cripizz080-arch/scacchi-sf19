// Generatore offline del Laboratorio pattern, verificato con Stockfish 19 (motore completo).
// Uso: node build/genlab.mjs <shard> <nShard> <out.json> [maxCond] [maxCand]
//  - "cond": combinazioni note (puzzle Lichess già verificati) in cui si misura, pezzo per pezzo,
//    quali pezzi sono indispensabili (tolti, la prima mossa della combinazione non vince più)
//    e quali sono irrilevanti (tolti, la combinazione vince ancora ed è ancora la mossa migliore).
//  - "cand": posizioni in cui la mossa migliore è tranquilla e una mossa forzante allettante
//    (scacco o cattura) è nettamente peggiore. Nessuna posizione è inventata: ogni FEN viene dai dati
//    dell'app o da una modifica di un solo pezzo, controllata da chess.js e valutata dal motore.
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../app/chess.js';

const [shard = 0, nShard = 1, out = 'lab.json', maxCond = 400, maxCand = 400] = process.argv.slice(2).map((x, i) => i === 2 ? x : +x);
const SF = process.env.SF || '/tmp/claude-0/s/912492531653/scratchpad/sf/stockfish-19-single.js';
const DEPTH = +process.env.DEPTH || 13;

class Engine {
  constructor() {
    this.p = spawn('node', [SF], { stdio: ['pipe', 'pipe', 'ignore'] });
    this.buf = ''; this.wait = null; this.lines = [];
    this.p.stdout.on('data', d => {
      this.buf += d; let i;
      while ((i = this.buf.indexOf('\n')) >= 0) { const l = this.buf.slice(0, i).trim(); this.buf = this.buf.slice(i + 1); this.on(l); }
    });
  }
  on(l) {
    if (l.startsWith('info') && / pv /.test(l) && / score /.test(l)) this.lines.push(l);
    if (this.wait && this.wait.test(l)) { const w = this.wait; this.wait = null; w.res(l); }
  }
  cmd(c) { this.p.stdin.write(c + '\n'); }
  until(re) { return new Promise(res => { this.wait = { test: l => re.test(l), res }; }); }
  async init() { this.cmd('uci'); await this.until(/^uciok/); this.cmd('setoption name Hash value 64'); this.cmd('isready'); await this.until(/^readyok/); }
  /** @returns {Promise<{best:string, lines:{mpv:number, s:number, pv:string[]}[]}>} punteggi dal punto di vista di chi muove */
  async go(fen, { depth = DEPTH, multipv = 1, moves = null } = {}) {
    this.lines = [];
    this.cmd(`setoption name MultiPV value ${multipv}`);
    this.cmd(`position fen ${fen}`);
    this.cmd(`go depth ${depth}${moves ? ' searchmoves ' + moves.join(' ') : ''}`);
    const bm = await this.until(/^bestmove/);
    const by = new Map();
    for (const l of this.lines) {
      const d = +(/ depth (\d+)/.exec(l) || [])[1], mpv = +((/ multipv (\d+)/.exec(l) || [0, 1])[1]);
      const m = / score (cp|mate) (-?\d+)/.exec(l); if (!m) continue;
      const s = m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 10000 - +m[2] * 10 : -10000 - +m[2] * 10);
      const pv = l.split(' pv ')[1].trim().split(' ');
      const prev = by.get(mpv); if (!prev || d >= prev.d) by.set(mpv, { d, mpv, s, pv });
    }
    const lines = [...by.values()].sort((a, b) => a.mpv - b.mpv);
    if (!lines.length) { // partita finita: matto (chi muove perde) o stallo
      const g = new Chess(fen);
      if (g.isCheckmate()) lines.push({ d: 0, mpv: 1, s: -10000, pv: [] }); else if (g.isGameOver()) lines.push({ d: 0, mpv: 1, s: 0, pv: [] });
    }
    return { best: bm.split(' ')[1], lines };
  }
  quit() { this.cmd('quit'); setTimeout(() => this.p.kill(), 200); }
}

const uci = m => m.from + m.to + (m.promotion || '');
const obj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
function legalFen(fen) {
  // posizione valida: un re per parte, chi non muove non è sotto scacco, nessun pedone in prima/ottava
  try {
    const g = new Chess(fen);
    const b = g.board().flat().filter(Boolean);
    if (b.filter(p => p.type === 'k' && p.color === 'w').length !== 1 || b.filter(p => p.type === 'k' && p.color === 'b').length !== 1) return null;
    if (b.some(p => p.type === 'p' && (p.square[1] === '1' || p.square[1] === '8'))) return null;
    const t = fen.split(' '); t[1] = t[1] === 'w' ? 'b' : 'w'; t[3] = '-';
    if (new Chess(t.join(' ')).inCheck()) return null;
    return g;
  } catch { return null; }
}
function without(fen, sq) {
  const g = new Chess(fen); g.remove(sq);
  const t = g.fen().split(' ');
  // i diritti di arrocco devono restare coerenti con torri e re
  let c = t[2]; const has = (s, ty, co) => { const p = g.get(s); return p && p.type === ty && p.color === co; };
  if (!has('e1', 'k', 'w')) c = c.replace(/[KQ]/g, ''); if (!has('h1', 'r', 'w')) c = c.replace('K', ''); if (!has('a1', 'r', 'w')) c = c.replace('Q', '');
  if (!has('e8', 'k', 'b')) c = c.replace(/[kq]/g, ''); if (!has('h8', 'r', 'b')) c = c.replace('k', ''); if (!has('a8', 'r', 'b')) c = c.replace('q', '');
  t[2] = c || '-'; t[3] = '-';
  return t.join(' ');
}
const after = (fen, u) => { const g = new Chess(fen); g.move(obj(u)); return g.fen(); };

const L = JSON.parse(readFileSync(new URL('../app/learn.json', import.meta.url)));
const topicsOf = new Map();
for (const [t, list] of Object.entries(L.tactic)) for (const it of list) { if (!topicsOf.has(it.id)) topicsOf.set(it.id, new Set()); topicsOf.get(it.id).add(t); }

async function genCond(e, list) {
  const res = [];
  for (const it of list) {
    if (res.length >= maxCond) break;
    const m = it.moves[0], g0 = legalFen(it.fen); if (!g0) continue;
    const n = g0.board().flat().filter(Boolean).length; if (n < 7 || n > 22) continue;
    const a0 = await e.go(after(it.fen, m));
    const E0 = -(a0.lines[0]?.s ?? 0); if (E0 < 250) continue; // la combinazione deve vincere davvero
    const mFrom = m.slice(0, 2), mTo = m.slice(2, 4);
    const ess = [], irr = [];
    for (const p of g0.board().flat().filter(Boolean)) {
      if (p.type === 'k' || p.square === mFrom || p.square === mTo) continue;
      const f = without(it.fen, p.square), g = legalFen(f); if (!g) continue;
      try { if (!g.moves({ verbose: true }).some(x => uci(x) === m || uci(x).slice(0, 4) === m.slice(0, 4))) continue; } catch { continue; }
      const am = await e.go(after(f, m));
      const Em = -(am.lines[0]?.s ?? 0);
      if (Em <= 60) { ess.push({ sq: p.square, p: p.color + p.type, em: Em, pv: am.lines[0]?.pv.slice(0, 6) || [], fen: f }); continue; }
      if (Em >= 250) {
        const b = await e.go(f);
        if (b.best.slice(0, 4) === m.slice(0, 4) || (b.lines[0].s - Em) <= 40) irr.push({ sq: p.square, p: p.color + p.type });
      }
    }
    if (ess.length && irr.length >= 2) {
      res.push({ id: 'C' + it.id, kind: 'cond', fen: it.fen, m, line: it.moves, topic: it._t, topics: [...topicsOf.get(it.id)], d: it.d, e0: E0, ess, irr });
      process.stderr.write(`cond ${res.length} ${it.id} ess=${ess.length} irr=${irr.length}\n`);
    }
  }
  return res;
}

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
async function genCand(e, pool) {
  const res = [];
  for (const src of pool) {
    if (res.length >= maxCand) break;
    const g = legalFen(src.fen); if (!g) continue;
    const legal = g.moves({ verbose: true }); if (legal.length < 8) continue;
    const top = await e.go(src.fen, { multipv: 3 });
    const best = top.lines[0]; if (!best || Math.abs(best.s) > 1500) continue;
    const bm = legal.find(x => uci(x) === best.pv[0]); if (!bm) continue;
    if (bm.captured || bm.san.includes('+')) continue; // la migliore dev'essere tranquilla
    const near = top.lines.filter(l => best.s - l.s <= 40).map(l => l.pv[0]);
    // mosse forzanti allettanti: scacchi e catture, prima quelle che prendono di più
    const forcing = legal.filter(x => (x.captured || x.san.includes('+')) && (!x.promotion || x.promotion === 'q') && !near.includes(uci(x)))
      .sort((a, b) => (VAL[b.captured] || 0.5) - (VAL[a.captured] || 0.5)).slice(0, 3);
    if (!forcing.length) continue;
    let tempt = null;
    for (const f of forcing) {
      const r = await e.go(src.fen, { moves: [uci(f)], depth: DEPTH - 1 });
      const s = r.lines[0]?.s; if (s == null) continue;
      if (best.s - s >= 150) { tempt = { u: uci(f), s, pv: r.lines[0].pv.slice(0, 6) }; break; }
      if (best.s - s < 60) { tempt = null; break; } // una forzante quasi buona quanto la migliore: posizione ambigua
    }
    if (!tempt) continue;
    const third = top.lines.find(l => l.pv[0] !== best.pv[0] && l.pv[0] !== tempt.u && best.s - l.s >= 60);
    const opts = [{ u: best.pv[0], s: best.s, pv: best.pv.slice(0, 6), best: true }, { u: tempt.u, s: tempt.s, pv: tempt.pv, tempt: true }];
    if (third) opts.push({ u: third.pv[0], s: third.s, pv: third.pv.slice(0, 6) });
    const gap = best.s - tempt.s;
    const d = Math.round(Math.max(600, Math.min(2200, (src.d || 1300) + (third ? 60 : 0) + (300 - Math.min(gap, 300)) * 1.2 - 100)));
    res.push({ id: 'Q' + src.id, kind: 'cand', fen: src.fen, opts, ok: near, d, topic: 'cand' });
    process.stderr.write(`cand ${res.length} gap=${gap}\n`);
  }
  return res;
}

// ---- avvio ----
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const tac = [];
for (const [t, list] of Object.entries(L.tactic)) for (const it of list) if (it.moves.length >= 3) tac.push({ ...it, _t: t });
// ordine stabile ma mescolato, e temi bilanciati (a turno)
const byT = {}; for (const it of tac.sort((a, b) => hash(a.id) - hash(b.id))) (byT[it._t] ||= []).push(it);
const mixed = []; for (let k = 0; mixed.length < tac.length; k++) for (const t of Object.keys(byT)) if (byT[t][k]) mixed.push(byT[t][k]);
const seen = new Set(); const condList = mixed.filter(it => !seen.has(it.id) && seen.add(it.id)).filter((_, i) => i % nShard === shard);

const pool = [];
for (const it of L.strategy.quiet) pool.push({ id: 'S' + hash(it.fen), fen: it.fen, d: 1300 });
for (const it of mixed) { // posizione a metà combinazione, dopo la risposta dell'avversario
  if (it.moves.length >= 5) { try { pool.push({ id: it.id + 'b', fen: after(after(it.fen, it.moves[0]), it.moves[1]), d: it.d }); } catch { } }
}
const candPool = pool.sort((a, b) => hash(a.id) - hash(b.id)).filter((_, i) => i % nShard === shard);

const e = new Engine(); await e.init();
const cond = await genCond(e, condList);
const cand = await genCand(e, candPool);
e.quit();
writeFileSync(out, JSON.stringify({ cond, cand }));
console.log('done', shard, cond.length, cand.length);
