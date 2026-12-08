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
const counts = { threat: 0 };
const emit = d => { fs.appendFileSync(out, JSON.stringify(d) + '\n'); counts.threat++; };
const seen = new Set();
const flip = fen => { const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; return p.join(' '); };
// "Cosa minaccia?": dopo la mossa dell'avversario, se tu passassi, lui guadagnerebbe molto. Trova la minaccia, poi difenditi.
async function tryThreat(g) {
  const hist = g.history({ verbose: true }); if (!hist.length) return;
  const prev = hist[hist.length - 1], fen = g.fen(), key = fen.split(' ').slice(0, 2).join(' ');
  if (seen.has(key) || g.inCheck() || prev.captured) return; seen.add(key);
  const legal = g.moves({ verbose: true }); if (legal.length < 6) return;
  // valutazione reale (chi muove) e minaccia (l'avversario muove di nuovo)
  const all = await search(fen, 'go depth 8', Math.min(40, legal.length));
  if (all.length < 6) return;
  const b = cp(all[0].s);
  if (b < -150 || b > 300) return;                       // posizione difendibile e non già vinta
  let thr; try { thr = await search(flip(fen), 'go depth 8', 3); } catch { return; }
  if (!thr.length) return;
  const gain = cp(thr[0].s) + b;                         // quanto guadagna l'avversario se tu "passi"
  if (gain < 250) return;
  // la minaccia deve essere concreta: cattura di un pezzo (non pedone) o matto
  const fl = new Chess(flip(fen)); let tm; try { tm = fl.move({ from: thr[0].pv[0].slice(0, 2), to: thr[0].pv[0].slice(2, 4), promotion: thr[0].pv[0][4] }); } catch { return; }
  if (!(thr[0].s.mate > 0) && !(tm.captured && VAL[tm.captured] >= 3)) return;
  // la minaccia deve nascere dall'ultima mossa dell'avversario: prima non era giocabile
  try { const pre = new Chess(prev.before); pre.move({ from: tm.from, to: tm.to, promotion: tm.promotion }); return; } catch {}
  const thrAcc = thr.filter(l => cp(thr[0].s) - cp(l.s) <= 80 && cp(l.s) + b >= 200).map(l => l.pv[0]);
  const def = all.filter(l => b - cp(l.s) <= 80).map(l => l.pv[0]);
  if (def.length > Math.max(3, Math.floor(all.length * 0.4))) return;   // troppo facile: quasi tutto difende
  if (b - cp(all[all.length - 1].s) < 200) return;       // ignorarla deve costare
  emit({ kind: 'threat', fen: prev.before, setupMove: uci(prev), threat: thr[0].pv[0], threatAccept: thrAcc, moves: [all[0].pv[0]], accept: def, setup: true, rating: 750 + Math.min(400, Math.round(gain / 4)) + Math.round(rnd() * 100), mate: thr[0].s.mate > 0 });
}

let games = 0;
while (Date.now() < deadline) {
  games++;
  const g = new Chess(openings[Math.floor(rnd() * openings.length)]);
  const elo = 400 + rnd() * 600;
  for (let ply = 0; ply < 90 && !g.isGameOver() && Date.now() < deadline; ply++) {
    if (ply > 6 && rnd() < 0.5) await tryThreat(g);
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
