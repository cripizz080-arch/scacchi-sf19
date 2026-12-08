// Sceglie puzzle Lichess (CC0) reali e popolari e li assegna ai temi dell'app.
// FEN Lichess = posizione prima della mossa dell'avversario; qui la si gioca e si parte dalla mossa del risolutore.
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const CAP = +(process.env.CAP || 220);
const rows = fs.readFileSync(S + '/lichess/puzzles.csv', 'utf8').split('\n').slice(1);
const by = {}, add = (t, it) => (by[t] ||= []).push(it);
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
function kingSq(c, col) { for (const r of c.board()) for (const p of r) if (p && p.type === 'k' && p.color === col) return p.square; }
function absPinned(c, victim) { // un pezzo dell'avversario è inchiodato al re?
  const ks = kingSq(c, victim), att = victim === 'w' ? 'b' : 'w';
  if (c.isAttacked(ks, att)) return false;
  for (const r of c.board()) for (const p of r) if (p && p.color === victim && p.type !== 'k') {
    const g = new Chess(c.fen()); g.remove(p.square); if (g.isAttacked(ks, att)) return true; }
  return false;
}
let n = 0;
for (const line of rows) {
  if (!line) continue;
  const [id, fen0, moves, rating, rd, pop, plays, themes] = line.split(',');
  const R = +rating; if (R < 550 || R > 1850 || +rd > 90 || +pop < 85 || +plays < 500) continue;
  const th = themes.split(' '), ms = moves.split(' ');
  let c; try { c = new Chess(fen0); c.move(mv(ms[0])); } catch { continue; }
  const fen = c.fen(), sol = ms.slice(1), solver = c.turn(), opp = solver === 'w' ? 'b' : 'w';
  const it = { id: 'L' + id, fen, moves: sol, accept: [], d: R, src: 'lichess' };
  const tp = new Set();
  const h = th.includes.bind(th);
  if (h('mateIn1')) tp.add('mate1');
  else if (h('backRankMate')) tp.add('backrank');
  else if (h('mate')) tp.add('mate-n');
  if (h('hangingPiece') && sol.length <= 3) tp.add('hanging');
  if (h('fork')) tp.add('fork');
  if (h('skewer')) tp.add('skewer');
  if (h('deflection')) tp.add('deflection');
  if (h('attraction')) tp.add('attraction');
  if (h('interference')) tp.add('interference');
  if (h('capturingDefender')) tp.add('removal');
  if (h('sacrifice')) tp.add('sacrifice');
  if (h('doubleCheck')) tp.add('double-check');
  if (h('defensiveMove')) tp.add('defend');
  if (h('kingsideAttack') && h('sacrifice') && !h('mateIn1')) tp.add('demolition');
  if (h('discoveredAttack')) {
    const g = new Chess(fen), m1 = g.move(mv(sol[0]));
    let disc = false; if (g.isCheck()) { const q = new Chess(g.fen()); q.remove(m1.to); disc = q.isAttacked(kingSq(q, opp), solver); }
    tp.add(disc ? 'disc-check' : 'discovered');
  }
  if (h('pin')) { const g = new Chess(fen); g.move(mv(sol[0])); tp.add(absPinned(g, opp) ? 'pin-abs' : 'pin-rel'); }
  if ((h('long') || h('veryLong')) && !h('mate') && tp.size === 0) tp.add('combination');
  for (const t of tp) add(t, it);
  n++;
}
// per tema: i più popolari prima, poi distribuiti su tutta la scala di difficoltà
const out = {};
for (const [t, a] of Object.entries(by)) {
  a.sort((x, y) => x.d - y.d);
  const step = Math.max(1, a.length / CAP); const pick = [];
  for (let i = 0; i < a.length && pick.length < CAP; i += step) pick.push(a[Math.floor(i)]);
  out[t] = pick;
}
fs.writeFileSync(S + '/build/lichess_tac.json', JSON.stringify(out));
console.log('puzzle idonei', n, Object.fromEntries(Object.entries(by).map(([t, a]) => [t, `${out[t].length}/${a.length}`])));
