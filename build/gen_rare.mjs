// Esercizi nuovi per i temi rari e per la strategia: Stockfish gioca contro sé stesso (con varietà) dalle aperture
// della raccolta; nelle posizioni con una mossa nettamente migliore si ricostruisce la variante forzata
// (mosse del risolutore uniche, difesa migliore dell'avversario) e si tiene solo se contiene schemi utili.
// Uso: node gen_rare.mjs <worker> <minuti>
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const { analyzeLine } = await import(S + '/app/src/learn/detect.js');
const st = await import(S + '/app/src/learn/structure.js');
const { hangingAll } = await import(S + '/app/src/train/skills.js');
const [wid = '0', minutes = '25'] = process.argv.slice(2);
const deadline = Date.now() + (+minutes) * 60000, out = S + `/build/${process.env.OUT||"rare2"}-${wid}.jsonl`;
let seed = (+wid + 7) * 7919 + Date.now() % 1000; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
const eng = spawn(process.execPath, [S + '/pkg/stockfish-19.0.1/package/bin/stockfish-19-lite-single.js']);
let buf = '', waiter = null, lines = {};
eng.stdout.on('data', d => { buf += d; let i; while ((i = buf.indexOf('\n')) >= 0) { const l = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
  if (l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)) { const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1], sc = l.match(/ score (cp|mate) (-?\d+)/); if (sc) lines[mp] = { s: sc[1] === 'cp' ? { cp: +sc[2] } : { mate: +sc[2] }, pv: l.split(' pv ')[1].split(' ') }; }
  if (waiter && /^bestmove/.test(l)) { const w = waiter; waiter = null; w(); } } });
const send = c => eng.stdin.write(c + '\n');
async function search(fen, multipv, depth) { send(`setoption name MultiPV value ${multipv}`); lines = {}; const done = new Promise(r => { waiter = r; }); send('position fen ' + fen); send(`go depth ${depth}`); await done; return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]); }
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
send('uci'); await new Promise(r => setTimeout(r, 400)); send('setoption name Hash value 32');
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const OPEN = Object.keys(JSON.parse(fs.readFileSync(S + '/app/openings.json', 'utf8')));
const uniq = r => r.length === 1 || (r[0].s.mate > 0 ? !(r[1].s.mate > 0) : cp(r[0].s) - cp(r[1].s) >= 150 && cp(r[0].s) >= 150);
const seen = new Set(); let nT = 0, nS = 0, games = 0;
async function forcedLine(fen) {
  const g = new Chess(fen), line = []; let r = await search(fen, 2, 14); if (!uniq(r)) return null;
  let lastGood = 0, final = null;
  while (line.length < 9) {
    const u = r[0].pv[0]; g.move(mv(u)); line.push(u);
    if (g.isGameOver()) { lastGood = line.length; final = r[0].s; break; }
    const o = await search(g.fen(), 1, 14); if (!o.length) break; g.move(mv(o[0].pv[0])); line.push(o[0].pv[0]);
    lastGood = line.length - 1; final = r[0].s; if (g.isGameOver()) break;
    r = await search(g.fen(), 2, 14); if (!uniq(r)) break;
  }
  const L = line.slice(0, lastGood); if (L.length < 1) return null;
  const end = new Chess(fen); for (const x of L) end.move(mv(x));
  if (!end.isCheckmate() && !(final && cp(final) >= 250)) return null;
  return L;
}
while (Date.now() < deadline) {
  const k = OPEN[Math.floor(rnd() * OPEN.length)], [board, side] = k.split(' ');
  let g; try { g = new Chess(`${board} ${side} - - 0 1`); } catch { continue; }
  games++;
  for (let ply = 0; ply < 60 && !g.isGameOver() && Date.now() < deadline; ply++) {
    const fen = g.fen(), key = fen.split(' ').slice(0, 2).join(' ');
    const r = await search(fen, 3, 9); if (!r.length) break;
    if (ply >= 4 && !seen.has(key)) { seen.add(key);
      // tattica: c'è una mossa nettamente migliore?
      if (r[1] && (cp(r[0].s) - cp(r[1].s) >= 200) && cp(r[0].s) >= 150) {
        const L = await forcedLine(fen);
        if (L) { const a = analyzeLine(fen, L); if (a.topics.length) { fs.appendFileSync(out, JSON.stringify({ kind: 'tactic', fen, moves: L, topics: a.topics }) + '\n'); nT++; } }
      } else if (!g.inCheck() && Math.abs(cp(r[0].s)) < 250 && r[0].s.mate === undefined && !hangingAll(fen).length) {
        // strategia: mossa migliore tranquilla, chiaramente superiore, legata a un concetto
        const q = await search(fen, 4, 13);
        if (q.length >= 2 && Math.abs(cp(q[0].s)) < 250 && cp(q[0].s) - cp(q[1].s) >= 50) {
          const best = q[0].pv[0], bm = new Chess(fen).move(mv(best)), me = g.turn(), tags = [];
          if (!bm.captured && !/[+#]/.test(bm.san)) {
            if (bm.piece === 'n' && st.outposts(fen, me).includes(bm.to)) tags.push('outpost');
            const fl = st.files(fen, me), of = [...fl.open, ...fl.semi]; if (bm.piece === 'r' && of.includes(bm.to[0]) && !of.includes(bm.from[0])) tags.push('openfile');
            const wp = st.worstPieces(fen, me); if (wp && wp.includes(bm.from)) tags.push('worst');
            if (!tags.length) tags.push('quiet');
            fs.appendFileSync(out, JSON.stringify({ kind: 'strategy', tags, fen, moves: [best], accept: q.filter(x => cp(q[0].s) - cp(x.s) <= 40).map(x => x.pv[0]), s: q[0].s, pv: q[0].pv.slice(0, 6) }) + '\n'); nS++;
          }
        }
      }
    }
    // mossa della partita: a caso fra le buone (entro 60 centipedoni), per avere posizioni varie
    let pick;
    if (ply >= 6 && rnd() < 0.3) {   // ogni tanto una mossa plausibile ma più debole: crea occasioni tattiche per l'avversario
      const w = await search(fen, 6, 8); const weak = w.filter(x => { const d = cp(w[0].s) - cp(x.s); return d >= 150 && d <= 600; });
      if (weak.length) pick = weak[Math.floor(rnd() * weak.length)];
    }
    if (!pick) { const ok = r.filter(x => cp(r[0].s) - cp(x.s) <= 60); pick = ok[Math.floor(rnd() * ok.length)]; }
    g.move(mv(pick.pv[0]));
  }
}
console.log('partite', games, 'tattica', nT, 'strategia', nS); process.exit(0);
