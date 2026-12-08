// Varianti forzate da calcolare dal diagramma: ogni mossa di chi risolve è l'unica buona,
// l'avversario risponde con la difesa migliore. Uso: node gen_lines.mjs <worker> <nworkers> <minuti> <uscita.jsonl>
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const [wid = '0', nw = '1', minutes = '10', out = S + '/build/lines-0.jsonl'] = process.argv.slice(2);
const deadline = Date.now() + (+minutes) * 60000;
const eng = spawn(process.execPath, [S + '/pkg/stockfish-19.0.1/package/bin/stockfish-19-lite-single.js']);
let buf = '', waiter = null, lines = {};
eng.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); onLine(l); } });
function onLine(l) {
  if (l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)) {
    const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1], sc = l.match(/ score (cp|mate) (-?\d+)/);
    if (sc) lines[mp] = { s: sc[1] === 'cp' ? { cp: +sc[2] } : { mate: +sc[2] }, pv: l.split(' pv ')[1].split(' ') };
  }
  if (waiter && /^bestmove/.test(l)) { const w = waiter; waiter = null; w(); }
}
const send = c => eng.stdin.write(c + '\n');
async function search(fen, multipv, depth = 14) {
  send(`setoption name MultiPV value ${multipv}`); lines = {};
  const done = new Promise(r => { waiter = r; });
  send('position fen ' + fen); send(`go depth ${depth}`); await done;
  return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]);
}
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
send('uci'); await new Promise(r => { const f = d => { if (String(d).includes('uciok')) { eng.stdout.off('data', f); r(); } }; eng.stdout.on('data', f); });
send('setoption name Hash value 32');
const rd = f => JSON.parse(fs.readFileSync(S + '/app/' + f, 'utf8'));
const starts = [];
for (const p of rd('puzzles.json')) { const c = new Chess(p.fen); try { c.move({ from: p.moves[0].slice(0, 2), to: p.moves[0].slice(2, 4), promotion: p.moves[0][4] }); starts.push(c.fen()); } catch {} }
for (const m of rd('motifs.json')) starts.push(m.fen);
for (const d of rd('drills.json')) if (d.kind !== 'save') starts.push(d.fen);
for (const t of rd('calc.json')) starts.push(t.show);
const mine = starts.filter((_, i) => i % +nw === +wid); if (process.env.REV) mine.reverse();
const uniq = r => { if (r.length < 2) return r.length === 1; const a = cp(r[0].s), b = cp(r[1].s);
  if (r[0].s.mate > 0) return !(r[1].s.mate > 0) ; return a - b >= 150 && a >= 150; };
let made = 0;
for (const fen of mine) {
  if (Date.now() > deadline) break;
  const g = new Chess(fen), side = g.turn(), line = [];
  let r = await search(fen, 2); if (!uniq(r)) continue;
  let lastGood = 0, final = null;
  while (line.length < 9) {
    const u = r[0].pv[0]; const mv = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); line.push(u);
    if (g.isGameOver()) { lastGood = line.length; final = r[0].s; break; }
    const opp = await search(g.fen(), 1); if (!opp.length) break;
    const ou = opp[0].pv[0]; g.move({ from: ou.slice(0, 2), to: ou.slice(2, 4), promotion: ou[4] }); line.push(ou);
    lastGood = line.length - 1; final = r[0].s;
    if (g.isGameOver()) break;
    r = await search(g.fen(), 2); if (!uniq(r)) break;
    const lm = mv; if (!lm.captured && !/[+#]/.test(lm.san) && !/[+#]/.test(r[0] && '')) { /* mossa tranquilla unica: si continua */ }
  }
  const L = line.slice(0, lastGood); if (L.length < 3) continue;
  const end = new Chess(fen); for (const u of L) end.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  const mate = end.isCheckmate();
  if (!mate && !(final && cp(final) >= 250)) continue;
  fs.appendFileSync(out, JSON.stringify({ fen, line: L, plies: L.length, mate, side }) + '\n'); made++;
}
console.log('fatti', made); process.exit(0);
