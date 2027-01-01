// Controllo indipendente di lab.json: rivaluta un campione a profondità maggiore con Stockfish 19.
// Uso: node build/verify_lab.mjs [campione=60] [profondità=18]
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { Chess } from '../app/chess.js';

const [N = 60, DEPTH = 18] = process.argv.slice(2).map(Number);
const SF = process.env.SF || '/tmp/claude-0/s/912492531653/scratchpad/sf/stockfish-19-single.js';
const D = JSON.parse(readFileSync(new URL('../app/lab.json', import.meta.url)));
const p = spawn('node', [SF], { stdio: ['pipe', 'pipe', 'ignore'] });
let buf = '', wait = null, last = null;
p.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); if (/ score /.test(l) && / multipv 1 /.test(l)) last = l; if (wait && wait.re.test(l)) { const w = wait; wait = null; w.res(l); } } });
const until = re => new Promise(res => { wait = { re, res }; });
const cmd = c => p.stdin.write(c + '\n');
async function score(fen) { // dal punto di vista di chi muove
  const g = new Chess(fen); if (g.isCheckmate()) return -10000; if (g.isGameOver()) return 0;
  last = null; cmd(`position fen ${fen}`); cmd(`go depth ${DEPTH}`); await until(/^bestmove/);
  const m = / score (cp|mate) (-?\d+)/.exec(last); return m[1] === 'cp' ? +m[2] : (+m[2] > 0 ? 10000 : -10000);
}
const after = (fen, u) => { const g = new Chess(fen); g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); return g.fen(); };
const pick = (a, n) => a.map(x => [Math.sin(a.indexOf(x) * 12.9898) % 1, x]).sort((x, y) => x[0] - y[0]).slice(0, n).map(x => x[1]);

cmd('uci'); await until(/^uciok/); cmd('setoption name Hash value 128'); cmd('isready'); await until(/^readyok/);
let ok = 0, tot = 0; const bad = [];
for (const x of pick(D.cond, N / 2)) {
  tot++;
  const e0 = -(await score(after(x.fen, x.m)));
  const e = x.ess[0]; const em = -(await score(after(e.fen, x.m)));
  const good = e0 >= 200 && em <= 100;
  if (good) ok++; else bad.push(`${x.id} vince=${e0} senza ${e.sq}=${em}`);
}
for (const x of pick(D.cand, N / 2)) {
  tot++;
  const best = x.opts.find(o => o.best), tempt = x.opts.find(o => o.tempt);
  const sb = -(await score(after(x.fen, best.u))), st = -(await score(after(x.fen, tempt.u)));
  const good = sb - st >= 100;
  if (good) ok++; else bad.push(`${x.id} migliore=${sb} trappola=${st}`);
}
console.log(`confermati ${ok}/${tot} a profondità ${DEPTH}`); if (bad.length) console.log(bad.join('\n'));
cmd('quit'); setTimeout(() => process.exit(0), 300);
