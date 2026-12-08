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
const counts = { mate1: 0, free: 0, save: 0 };
let curG = null;
const emit = d => {
  if (d.kind === 'save') { counts.save++; return; }              // per il calcolo servono matto o cattura (conta solo per il bilanciamento)
  const h = curG.history({ verbose: true }); const k = (rnd() < 0.5 ? 2 : 4); if (h.length < k + 2) return;
  const seg = h.slice(-k);
  const item = { kind: 'calc', task: d.kind, fen: d.fen, moves: d.moves, accept: d.accept, setup: false, show: seg[0].before, line: seg.map(uci), rating: (d.kind === 'mate1' ? 850 : 900) + k * 60 + Math.round(rnd() * 80) };
  fs.appendFileSync(out, JSON.stringify(item) + '\n'); counts[d.kind]++;
};
const seen = new Set();

async function tryDrills(g) {
  curG = g;
  const fen = g.fen(), key = fen.split(' ').slice(0, 2).join(' ');
  if (seen.has(key)) return; seen.add(key);
  const legal = g.moves({ verbose: true });
  // matto in 1: ogni matto è accettato
  const mates = legal.filter(m => { const x = new Chess(fen); x.move(m); return x.isCheckmate(); });
  if (mates.length && counts.mate1 <= Math.min(counts.free, counts.save) + 40) {
    emit({ kind: 'mate1', fen, moves: [uci(mates[0])], accept: mates.map(uci), setup: false, rating: 550 + Math.round(rnd() * 200) });
    return;
  }
  if (g.inCheck()) return;
  const me = g.turn(), opp = me === 'w' ? 'b' : 'w';
  // cattura gratis: la mossa migliore cattura un pezzo (non pedone) e guadagna davvero
  const caps = legal.filter(m => m.captured && VAL[m.captured] >= 3);
  if (caps.length && counts.free <= Math.min(counts.mate1, counts.save) + 40) {
    const ls = await search(fen, 'go depth 9', 4);
    if (ls.length >= 2) {
      const best = ls[0], bm = legal.find(m => uci(m) === best.pv[0]);
      if (bm && bm.captured && VAL[bm.captured] >= 3 && cp(best.s) >= 150 && cp(best.s) - cp(ls[1].s) >= 120 && cp(best.s) < 1500) {
        const acc = ls.filter(l => cp(best.s) - cp(l.s) <= 40).map(l => l.pv[0]);
        emit({ kind: 'free', fen, moves: [best.pv[0]], accept: acc, setup: false, rating: 600 + Math.round(rnd() * 250) });
        return;
      }
    }
  }
  // salva il tuo pezzo: un tuo pezzo è in presa; buone solo le mosse che non perdono materiale
  const h = hanging(g, me);
  const hp = Object.entries(h).filter(([, t]) => VAL[t] >= 3);
  if (hp.length === 1 && counts.save <= Math.min(counts.mate1, counts.free) + 40 && legal.length >= 8) {
    const ls = await search(fen, 'go depth 8', Math.min(40, legal.length));
    if (ls.length >= 6) {
      const b = cp(ls[0].s);
      const good = ls.filter(l => b - cp(l.s) <= 80).map(l => l.pv[0]);
      if (b > -150 && b < 400 && good.length <= Math.max(2, Math.floor(ls.length * 0.3)) && b - cp(ls[ls.length - 1].s) >= 200) {
        emit({ kind: 'save', fen, moves: [ls[0].pv[0]], accept: good, setup: false, rating: 700 + Math.round(rnd() * 250), target: hp[0][0] });
      }
    }
  }
}

let games = 0;
while (Date.now() < deadline) {
  games++;
  const g = new Chess(openings[Math.floor(rnd() * openings.length)]);
  const elo = 400 + rnd() * 600;
  for (let ply = 0; ply < 90 && !g.isGameOver() && Date.now() < deadline; ply++) {
    if (ply > 3 && rnd() < 0.5) await tryDrills(g);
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
