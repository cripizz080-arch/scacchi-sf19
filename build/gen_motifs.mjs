// Generatore di esercizi fondamentali (livello principiante): matto in 1, cattura il pezzo gratis, salva il tuo pezzo.
// Uso: node gen_drills.mjs <worker> <minuti> <uscita.jsonl>
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const { hanging } = await import(S + '/app/src/review/explain.js');
const [wid = '0', minutes = '10', out = S + '/build/drills-0.jsonl'] = process.argv.slice(2);
const deadline = Date.now() + (+minutes) * 60000;
let seed = (+wid + 3) * 104729 + Date.now() % 997;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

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
async function search(fen, go, multipv) {
  send(`setoption name MultiPV value ${multipv}`); lines = {};
  const done = new Promise(r => { waiter = r; });
  send('position fen ' + fen); send(go); await done;
  return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]);
}
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
send('uci'); await new Promise(r => { const f = d => { if (String(d).includes('uciok')) { eng.stdout.off('data', f); r(); } }; eng.stdout.on('data', f); });
send('setoption name Hash value 16');
const openings = Object.keys(JSON.parse(fs.readFileSync(S + '/app/openings.json', 'utf8'))).map(k => k + ' KQkq - 0 1');
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const uci = m => m.from + m.to + (m.promotion || '');
const { motifsOf } = await import(S + '/app/src/train/motifs.js');
const counts = { mate2: 0, fork: 0, pin: 0, skewer: 0, discovered: 0, doubleCheck: 0, backrank: 0 };
const RATING = { mate2: 950, backrank: 850, fork: 950, pin: 1050, skewer: 1050, discovered: 1100, doubleCheck: 1150 };
const emit = d => { fs.appendFileSync(out, JSON.stringify(d) + '\n'); counts[d.kind]++; };
const seen = new Set();
const capOk = k => ['skewer', 'doubleCheck'].includes(k) || counts[k] <= Math.min(counts.mate2, counts.fork, counts.pin, counts.discovered, counts.backrank) + 80;
async function tryDrills(g) {
  const fen = g.fen(), key = fen.split(' ').slice(0, 2).join(' ');
  if (seen.has(key)) return; seen.add(key);
  const legal = g.moves({ verbose: true });
  // matto sulla traversa in 1
  for (const m of legal) {
    const x = new Chess(fen); x.move(m);
    if (x.isCheckmate() && motifsOf(fen, uci(m)).includes('backrank') && capOk('backrank')) {
      const mates = legal.filter(z => { const y = new Chess(fen); y.move(z); return y.isCheckmate(); }).map(uci);
      emit({ kind: 'backrank', fen, moves: [uci(m)], accept: mates, setup: false, rating: RATING.backrank + Math.round(rnd() * 150) }); return;
    }
  }
  const ls = await search(fen, 'go depth 10', 2);
  if (!ls.length) return;
  const b = ls[0], s2 = ls[1];
  // matto in 2: unico, linea completa che finisce con lo scacco matto
  if (b.s.mate === 2 && !(s2 && s2.s.mate > 0 && s2.s.mate <= 2) && b.pv.length >= 3 && capOk('mate2')) {
    const x = new Chess(fen); let ok = true;
    for (const u of b.pv.slice(0, 3)) { try { x.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { ok = false; break; } }
    if (ok && x.isCheckmate()) { emit({ kind: 'mate2', fen, moves: b.pv.slice(0, 3), setup: false, rating: RATING.mate2 + Math.round(rnd() * 200) }); return; }
  }
  // colpo tattico unico e vincente, classificato per motivo
  if (!s2 || b.s.mate !== undefined) return;
  const v1 = cp(b.s), v2 = cp(s2.s);
  if (v1 < 200 || v1 > 1500 || v1 - v2 < 150) return;
  const motifs = motifsOf(fen, b.pv[0]);
  const kind = ['doubleCheck', 'discovered', 'skewer', 'pin', 'fork'].find(k => motifs.includes(k));
  if (!kind || !capOk(kind)) return;
  emit({ kind, fen, moves: [b.pv[0]], accept: [b.pv[0]], setup: false, rating: RATING[kind] + Math.round(rnd() * 150), motifs });
}

let games = 0;
while (Date.now() < deadline) {
  games++;
  const g = new Chess(openings[Math.floor(rnd() * openings.length)]);
  const elo = 400 + rnd() * 600;
  for (let ply = 0; ply < 90 && !g.isGameOver() && Date.now() < deadline; ply++) {
    if (ply > 5 && rnd() < 0.6) await tryDrills(g);
    const ls = await search(g.fen(), 'go depth 2', 4);
    if (!ls.length) break;
    const T = 220 - (elo - 400) * 0.16, top = cp(ls[0].s);
    const w = ls.map(l => Math.exp(-Math.min(50, (top - cp(l.s)) / T)));
    let x = rnd() * w.reduce((a, b) => a + b, 0), pick = ls[0].pv[0];
    for (let i = 0; i < ls.length; i++) { x -= w[i]; if (x <= 0) { pick = ls[i].pv[0]; break; } }
    try { g.move({ from: pick.slice(0, 2), to: pick.slice(2, 4), promotion: pick[4] }); } catch { break; }
  }
  if (games % 10 === 0) process.stderr.write(`d${wid}: ${games} partite ${JSON.stringify(counts)}\n`);
}
process.stderr.write(`d${wid} FINE ${JSON.stringify(counts)}\n`);
send('quit'); process.exit(0);
