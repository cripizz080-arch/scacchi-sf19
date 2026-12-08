// Generatore di puzzle tattici con Stockfish 19 (metodo simile a quello di Lichess).
// Uso: node gen_puzzles.mjs <worker-id> <minuti> <file-di-uscita.jsonl>
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const { moveIdeas } = await import(S + '/app/src/review/explain.js');

const [wid = '0', minutes = '10', out = S + '/build/puzzles-0.jsonl'] = process.argv.slice(2);
const deadline = Date.now() + (+minutes) * 60000;
let seed = (+wid + 1) * 7919 + Date.now() % 1000;
const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

// ---- motore ----
const eng = spawn(process.execPath, [S + '/pkg/stockfish-19.0.1/package/bin/stockfish-19-lite-single.js']);
let buf = '', waiter = null, lines = {};
eng.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1); onLine(l); } });
function onLine(l) {
  if (l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)) {
    const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1], sc = l.match(/ score (cp|mate) (-?\d+)/);
    if (sc) lines[mp] = { s: sc[1] === 'cp' ? { cp: +sc[2] } : { mate: +sc[2] }, pv: l.split(' pv ')[1].split(' ') };
  }
  if (waiter && waiter.re.test(l)) { const w = waiter; waiter = null; w.res(l); }
}
const send = c => eng.stdin.write(c + '\n');
const wait = re => new Promise(res => { waiter = { re, res }; });
async function search(fen, go, multipv) {
  send(`setoption name MultiPV value ${multipv}`); lines = {};
  send('position fen ' + fen); send(go); await wait(/^bestmove/);
  return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]);
}
const win = s => s.mate !== undefined ? (s.mate > 0 ? 100 : 0) : 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * Math.max(-1000, Math.min(1000, s.cp)))) - 1);
send('uci'); await wait(/uciok/); send('setoption name Hash value 32'); send('isready'); await wait(/readyok/);

// ---- aperture di partenza ----
const openings = Object.keys(JSON.parse(fs.readFileSync(S + '/app/openings.json', 'utf8'))).map(k => k + ' KQkq - 0 1');

/** La mossa è "unica"? (la seconda scelta è molto peggiore) */
function unique(ls) {
  if (!ls.length) return false;
  const w1 = win(ls[0].s);
  if (ls.length < 2) return w1 >= 70;
  const w2 = win(ls[1].s);
  if (ls[0].s.mate > 0) return !(ls[1].s.mate > 0) || ls[1].s.mate > ls[0].s.mate + 2 ? w1 - w2 >= 10 || ls[1].s.mate === undefined : false;
  return w1 >= 65 && w1 - w2 >= 25;
}

async function tryPuzzle(fenBefore, oppUci) { try { return await tryPuzzleInner(fenBefore, oppUci); } catch { return null; } }
async function tryPuzzleInner(fenBefore, oppUci) {
  const g = new Chess(fenBefore);
  try { g.move({ from: oppUci.slice(0, 2), to: oppUci.slice(2, 4), promotion: oppUci[4] }); } catch { return null; }
  if (g.isGameOver()) return null;
  let ls = await search(g.fen(), 'go depth 16', 2);
  if (!unique(ls)) return null;
  // la posizione prima dell'errore non doveva essere già vinta: il puzzle nasce dalla svista
  const pre = await search(fenBefore, 'go depth 12', 1);
  if (!pre.length || win(pre[0].s) < 35) return null; // chi sbaglia non era già perso
  const moves = [oppUci], solver = g.turn();
  let mate = ls[0].s.mate > 0 ? ls[0].s.mate : null;
  for (let step = 0; step < 4; step++) {
    const best = ls[0].pv[0];
    g.move({ from: best.slice(0, 2), to: best.slice(2, 4), promotion: best[4] }); moves.push(best);
    if (g.isGameOver()) break;
    const reply = await search(g.fen(), 'go depth 14', 1);
    if (!reply.length) break;
    const r = reply[0].pv[0];
    // senza matto, ci si ferma quando il materiale è vinto e la risposta non è forzata
    const next = new Chess(g.fen()); next.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: r[4] });
    if (next.isGameOver()) break;
    const ls2 = await search(next.fen(), 'go depth 16', 2);
    if (!unique(ls2)) break;
    if (!mate && step >= 1 && win(ls2[0].s) >= 95 && ls2[0].s.mate === undefined) break;
    g.move({ from: r.slice(0, 2), to: r.slice(2, 4), promotion: r[4] }); moves.push(r);
    ls = ls2;
  }
  if ((moves.length - 1) % 2 === 0) moves.pop(); // finisce con una mossa di chi risolve
  if (moves.length < 2) return null;
  // difficoltà: un motore "corto" trova subito la soluzione?
  const after = new Chess(fenBefore); after.move({ from: oppUci.slice(0, 2), to: oppUci.slice(2, 4), promotion: oppUci[4] });
  const d4 = await search(after.fen(), 'go depth 3', 1), d8 = await search(after.fen(), 'go depth 7', 1);
  const solverMoves = (moves.length) / 2;
  const solverMovesN = solverMoves;
  let rating = d4[0]?.pv[0] === moves[1] ? 900 : d8[0]?.pv[0] === moves[1] ? 1350 : 1800;
  rating += Math.round((solverMoves - 1) * 180 + (rnd() * 120 - 60));
  const themes = [];
  const endPos = new Chess(fenBefore); for (const u of moves) endPos.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  mate = endPos.isCheckmate() ? solverMoves : null;
  if (mate) themes.push('mate', 'mateIn' + mate);
  if (mate === 1) rating = Math.min(rating, 1000);
  const ideas = moveIdeas(after.fen(), moves[1], 30).join(' ');
  if (/due pezzi/.test(ideas)) themes.push('fork');
  if (/indifes/.test(ideas)) themes.push('hanging');
  if (/scacco/.test(ideas) && !mate) themes.push('check');
  if (moves.length >= 5 && !mate) themes.push('long');
  return { fen: fenBefore, moves, rating: Math.max(600, Math.min(2600, rating)), themes };
}

let found = 0, games = 0;
const seen = new Set();
while (Date.now() < deadline) {
  games++;
  const g = new Chess(openings[Math.floor(rnd() * openings.length)]);
  const elo = 600 + rnd() * 800; // gioco "umano": sbaglia ogni tanto
  for (let ply = 0; ply < 120 && !g.isGameOver() && Date.now() < deadline; ply++) {
    const fen = g.fen();
    const ls = await search(fen, 'go depth 6', 4);
    if (!ls.length) break;
    const T = 220 - (elo - 400) * 0.16;
    const sc = l => l.s.mate !== undefined ? (l.s.mate > 0 ? 1e5 - l.s.mate : -1e5 - l.s.mate) : l.s.cp;
    const w = ls.map(l => Math.exp(-Math.min(50, (sc(ls[0]) - sc(l)) / T)));
    let x = rnd() * w.reduce((a, b) => a + b, 0), pick = ls[0].pv[0];
    for (let i = 0; i < ls.length; i++) { x -= w[i]; if (x <= 0) { pick = ls[i].pv[0]; break; } }
    // se la mossa scelta è un errore, prova a ricavarne un puzzle per l'avversario
    if (pick !== ls[0].pv[0] && sc(ls[0]) - sc(ls.find(l => l.pv[0] === pick) || ls[0]) >= 120) {
      const key = fen + pick;
      if (!seen.has(key)) {
        seen.add(key);
        const p = await tryPuzzle(fen, pick);
        if (p) { fs.appendFileSync(out, JSON.stringify(p) + '\n'); found++; }
      }
    }
    try { g.move({ from: pick.slice(0, 2), to: pick.slice(2, 4), promotion: pick[4] }); } catch { break; }
  }
  if (games % 5 === 0) process.stderr.write(`w${wid}: ${games} partite, ${found} puzzle\n`);
}
process.stderr.write(`w${wid} FINE: ${games} partite, ${found} puzzle\n`);
send('quit'); process.exit(0);
