// Verifica che ogni esercizio di Tattica sia davvero tattico: una sola mossa vincente (>= +2 o matto)
// e la seconda mossa migliore nettamente peggiore. Uso: node audit_tac.mjs <worker> <nworkers>
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const [wid = '0', nw = '1'] = process.argv.slice(2);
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
async function search(fen, multipv, depth) {
  send(`setoption name MultiPV value ${multipv}`); lines = {};
  const done = new Promise(r => { waiter = r; });
  send('position fen ' + fen); send(`go depth ${depth}`); await done;
  return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]);
}
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
send('uci'); await new Promise(r => { const f = d => { if (String(d).includes('uciok')) { eng.stdout.off('data', f); r(); } }; eng.stdout.on('data', f); });
send('setoption name Hash value 32');
const learn = JSON.parse(fs.readFileSync(S + '/app/learn.json', 'utf8'));
const seen = new Map();
for (const [t, arr] of Object.entries(learn.tactic)) for (const x of arr) { if (!seen.has(x.fen)) seen.set(x.fen, x); }
const all = [...seen.values()].filter((_, k) => k % +nw === +wid);
const out = fs.createWriteStream(`${S}/build/audit-${wid}.jsonl`);
for (const x of all) {
  const r = await search(x.fen, 2, 14);
  const b = r[0] ? cp(r[0].s) : -99999, s2 = r[1] ? cp(r[1].s) : -99999;
  const first = r[0]?.pv?.[0], sol = x.moves[0];
  out.write(JSON.stringify({ fen: x.fen, sol, best: first, b, s2, sameBest: first === sol || (x.accept || []).includes(first) }) + '\n');
}
out.end(); eng.kill(); process.exit(0);
