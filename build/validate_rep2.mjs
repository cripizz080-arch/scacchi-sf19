import { spawn } from 'child_process';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const R = await import(S + '/app/src/learn/repertoire.js');
const eng = spawn(process.execPath, [S + '/pkg/stockfish-19.0.1/package/bin/stockfish-19-lite-single.js']);
let buf = '', waiter = null, lines = {};
eng.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
  if (l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)) { const sc = l.match(/ score (cp|mate) (-?\d+)/); if (sc) lines[1] = { s: sc[1] === 'cp' ? { cp: +sc[2] } : { mate: +sc[2] }, pv: l.split(' pv ')[1].split(' ') }; }
  if (waiter && /^bestmove/.test(l)) { const w = waiter; waiter = null; w(); } } });
const send = c => eng.stdin.write(c + '\n');
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
async function go(fen, extra = '') { lines = {}; const d = new Promise(r => { waiter = r; }); send('position fen ' + fen); send('go depth 16' + extra); await d; return lines[1]; }
send('uci'); await new Promise(r => setTimeout(r, 500)); send('setoption name Hash value 64');
const done = new Map();
for (const [list, color] of [[R.WHITE_E4, 'w'], [R.BLACK_D4, 'b']]) {
  let worst = 0; const issues = [];
  for (const v of list) { const { sans } = R.parseAnnotated(v.moves); const g = new Chess();
    for (const m of sans) { const fen = g.fen(); const mv = g.move(m); if (mv.color !== color) continue; const key = fen + mv.san; if (done.has(key)) continue;
      const b = await go(fen), p = await go(fen, ' searchmoves ' + mv.from + mv.to + (mv.promotion || '')); const loss = cp(b.s) - cp(p.s); done.set(key, loss);
      worst = Math.max(worst, loss); if (loss > 60) issues.push(`${v.name}: ${mv.san} perde ${loss} cp (Stockfish: ${b.pv[0]})`); } }
  console.log(color === 'w' ? 'BIANCO' : 'NERO', 'perdita massima', worst, 'cp; problemi:', issues.length ? issues : 'nessuno');
}
process.exit(0);
