// Stockfish 19 (completo, NNUE) in Node per la generazione e la verifica offline degli esercizi.
import { spawn } from 'node:child_process';
import { Chess } from '../app/chess.js';

export const SF = process.env.SF || '/tmp/claude-0/s/912492531653/scratchpad/sf/stockfish-19-single.js';
export const DEPTH = +process.env.DEPTH || 13;

export class Engine {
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

