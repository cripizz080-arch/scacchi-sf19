// Verifica con Stockfish: ogni mossa del Nero nel repertorio Caro-Kann e ogni soluzione delle trappole.
import { spawn } from 'child_process';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const { CK_LINES } = await import(S + '/app/src/learn/repertoire.js');
const { TRAPS } = await import(S + '/app/src/learn/curriculum.js');
const eng = spawn(process.execPath, [S + '/pkg/stockfish-19.0.1/package/bin/stockfish-19-lite-single.js']);
let buf = '', waiter = null, lines = {};
eng.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
  if (l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)) { const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1], sc = l.match(/ score (cp|mate) (-?\d+)/); if (sc) lines[mp] = { s: sc[1] === 'cp' ? { cp: +sc[2] } : { mate: +sc[2] }, pv: l.split(' pv ')[1].split(' ') }; }
  if (waiter && /^bestmove/.test(l)) { const w = waiter; waiter = null; w(); } } });
const send = c => eng.stdin.write(c + '\n');
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
async function judge(fen, u) { send('setoption name MultiPV value 1'); lines = {}; let d = new Promise(r => { waiter = r; }); send('position fen ' + fen); send('go depth 16'); await d; const best = lines[1];
  lines = {}; d = new Promise(r => { waiter = r; }); send('position fen ' + fen); send('go depth 16 searchmoves ' + u); await d; return { loss: cp(best.s) - cp(lines[1].s), best: best.pv[0], ev: best.s }; }
send('uci'); await new Promise(r => setTimeout(r, 500)); send('setoption name Hash value 64');
let worst = 0; const issues = [];
for (const v of CK_LINES) { const g = new Chess(); for (const m of v.moves.split(' ')) { const fen = g.fen(); const mv = g.move(m); if (mv.color === 'b') { const j = await judge(fen, mv.from + mv.to + (mv.promotion || '')); worst = Math.max(worst, j.loss); if (j.loss > 60) issues.push(`${v.name}: ${mv.san} perde ${j.loss} cp (meglio ${j.best})`); } } }
for (const t of TRAPS) { const g = new Chess(); for (const m of t.moves.split(' ')) g.move(m); const first = t.solution.split(' ')[0]; const fen = g.fen(); const mv = new Chess(fen).move(first); const j = await judge(fen, mv.from + mv.to);
  console.log('trappola', t.id, first, 'perdita', j.loss, 'migliore', j.best, JSON.stringify(j.ev)); if (j.loss > 30) issues.push(`${t.id}: ${first} non è la migliore (${j.best})`); }
console.log('repertorio: perdita massima di una mossa nera', worst, 'cp'); console.log('problemi:', issues.length ? issues : 'nessuno'); process.exit(0);
