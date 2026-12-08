// Contenuti dell'Accademia ricavati dai dati validati.
// node gen_learn.mjs tactic            -> learn_tactic.json + learn_structure.json (deterministico, senza motore)
// node gen_learn.mjs engine <w> <n>    -> learn-eng-<w>.jsonl (strategia e aperture verificate con Stockfish)
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const { analyzeLine } = await import(S + '/app/src/learn/detect.js');
const st = await import(S + '/app/src/learn/structure.js');
const { hangingAll } = await import(S + '/app/src/train/skills.js');
const { MASTER_GAMES, gameMoves } = await import(S + '/app/src/train/gm.js');
const rd = f => JSON.parse(fs.readFileSync(S + '/app/' + f + '.json', 'utf8')).filter(x => !x.bad && !x.dup);
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const [mode, wid = '0', nw = '1'] = process.argv.slice(2);

function tacticalItems() {
  const out = [];
  for (const p of rd('puzzles')) { const g = new Chess(p.fen); g.move(mv(p.moves[0])); out.push({ id: 'P' + p.id, fen: g.fen(), moves: p.moves.slice(1), accept: p.accept || [], d: p.d || p.rating }); }
  for (const p of rd('motifs')) out.push({ id: 'M' + p.id, fen: p.fen, moves: p.moves, accept: p.accept || [], d: p.d || p.rating });
  for (const p of rd('lines')) out.push({ id: 'L' + p.fen.split(' ').slice(0, 2).join('_'), fen: p.fen, moves: p.line, accept: [], d: p.d || (800 + 100 * p.plies) });
  return out;
}
function positions() {
  const set = new Map();
  const add = f => { const k = f.split(' ').slice(0, 2).join(' '); if (!set.has(k)) set.set(k, f); };
  for (const f of ['puzzles', 'drills', 'motifs', 'threats', 'calc', 'lines']) for (const p of rd(f)) { add(p.fen); if (p.show) add(p.show); }
  for (const g of MASTER_GAMES) for (const m of gameMoves(g) || []) add(m.after);
  return [...set.values()];
}
const pieces = f => new Chess(f).board().flat().filter(Boolean).length;

if (mode === 'tactic') {
  const topics = {};
  for (const it of tacticalItems()) {
    const a = analyzeLine(it.fen, it.moves); if (a.facts.illegal) continue;
    for (const t of a.topics) (topics[t] ??= []).push({ ...it, facts: a.facts });
  }
  for (const k of Object.keys(topics)) topics[k].sort((a, b) => a.d - b.d);
  fs.writeFileSync(S + '/build/learn_tactic.json', JSON.stringify(topics));
  console.log('tattica', Object.fromEntries(Object.entries(topics).map(([k, v]) => [k, v.length])));
  // struttura: domande con risposta calcolata, solo posizioni da mediogioco (16+ pezzi)
  const Q = { isolated: [], doubled: [], backward: [], passed: [], outpost: [], files: [], majority: [], worst: [] };
  for (const f of positions()) {
    if (pieces(f) < 16) continue;
    for (const c of ['w', 'b']) {
      const push = (k, x) => { if (Q[k].length < 160) Q[k].push({ fen: f, color: c, ...x }); };
      const iso = st.isolated(f, c); if (iso.length >= 1 && iso.length <= 3) push('isolated', { answer: iso });
      const dbl = st.doubled(f, c); if (dbl.length >= 2 && dbl.length <= 4) push('doubled', { answer: dbl });
      const bk = st.backward(f, c); if (bk.length >= 1 && bk.length <= 2) push('backward', { answer: bk });
      const ps = st.passed(f, c); if (ps.length >= 1 && ps.length <= 2) push('passed', { answer: ps });
      const g = new Chess(f), hasMinor = g.board().flat().some(x => x && x.color === c && (x.type === 'n'));
      const op = st.outposts(f, c); if (hasMinor && op.length >= 1 && op.length <= 3) push('outpost', { answer: op });
      const fl = st.files(f, c); if (fl.open.length + fl.semi.length >= 1 && fl.open.length + fl.semi.length <= 3) push('files', { answer: [...fl.open, ...fl.semi].sort(), open: fl.open, semi: fl.semi });
      const mj = st.majority(f, c); if (c === 'w') push('majority', { answer: mj || 'nessuna' });
      const wp = st.worstPieces(f, c); if (wp && wp.length === 1) push('worst', { answer: wp, mob: st.mobility(f, c) });
    }
  }
  fs.writeFileSync(S + '/build/learn_structure.json', JSON.stringify(Q));
  console.log('struttura', Object.fromEntries(Object.entries(Q).map(([k, v]) => [k, v.length])));
  process.exit(0);
}

// ---- parte con il motore ----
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
async function search(fen, multipv, depth = 14) { send(`setoption name MultiPV value ${multipv}`); lines = {}; const done = new Promise(r => { waiter = r; }); send('position fen ' + fen); send(`go depth ${depth}`); await done; return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]); }
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
send('uci'); await new Promise(r => { const f = d => { if (String(d).includes('uciok')) { eng.stdout.off('data', f); r(); } }; eng.stdout.on('data', f); });
send('setoption name Hash value 32');
const out = S + `/build/learn-eng-${wid}.jsonl`;
// strategia: posizioni tranquille, mossa migliore tranquilla e chiaramente migliore, legata a un concetto
const pos = positions().filter((_, i) => i % +nw === +wid);
for (const f of pos) {
  const g = new Chess(f); if (g.inCheck() || g.isGameOver() || pieces(f) < 14 || hangingAll(f).length) continue;
  const r = await search(f, 4, 13); if (r.length < 2 || Math.abs(cp(r[0].s)) > 250 || r[0].s.mate !== undefined) continue;
  const best = r[0].pv[0], bm = new Chess(f).move(mv(best));
  if (bm.captured || /[+#]/.test(bm.san) || cp(r[0].s) - cp(r[1].s) < 50) continue;
  const me = g.turn(), tags = [];
  if (bm.piece === 'n' && st.outposts(f, me).includes(bm.to)) tags.push('outpost');
  const fl = st.files(f, me); if (bm.piece === 'r' && [...fl.open, ...fl.semi].includes(bm.to[0]) && ![...fl.open, ...fl.semi].includes(bm.from[0])) tags.push('openfile');
  const wp = st.worstPieces(f, me); if (wp && wp.includes(bm.from)) tags.push('worst');
  if (!tags.length) tags.push('quiet');
  const accept = r.filter(x => cp(r[0].s) - cp(x.s) <= 40).map(x => x.pv[0]);
  fs.appendFileSync(out, JSON.stringify({ kind: 'strategy', tags, fen: f, moves: [best], accept, s: r[0].s, pv: r[0].pv.slice(0, 6) }) + '\n');
}
// aperture: posizioni della raccolta, buone mosse entro 35 centipedoni dalla migliore
const OPEN = Object.keys(JSON.parse(fs.readFileSync(S + '/app/openings.json', 'utf8')));
const mine = OPEN.filter((_, i) => i % +nw === +wid).filter((_, i) => i % 12 === 0);
for (const k of mine) {
  const [board, side] = k.split(' ');
  const cast = (board.endsWith('R3K2R') || /RNBQK..R$|R...K..R$/.test(board.split('/')[7]) ? 'KQ' : '') + (/^r...k..r|^rnbqk..r/.test(board.split('/')[0]) ? 'kq' : '');
  let f = `${board} ${side} ${cast || '-'} - 0 1`, g; try { g = new Chess(f); } catch { f = `${board} ${side} - - 0 1`; try { g = new Chess(f); } catch { continue; } }
  if (g.isGameOver() || pieces(f) < 28) continue;
  const r = await search(f, 5, 13); if (!r.length || cp(r[0].s) < -150) continue;
  const accept = r.filter(x => cp(r[0].s) - cp(x.s) <= 35).map(x => x.pv[0]);
  const tags = [];
  for (const u of accept) { const m = new Chess(f).move(mv(u)); if ('nb'.includes(m.piece) && m.from[1] === (side === 'w' ? '1' : '8')) tags.push('sviluppo'); if (m.piece === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(m.to)) tags.push('centro'); if (/[kq]/.test(m.flags)) tags.push('arrocco'); }
  fs.appendFileSync(out, JSON.stringify({ kind: 'opening', tags: [...new Set(tags)], fen: f, moves: [r[0].pv[0]], accept, s: r[0].s }) + '\n');
}
console.log('fatto'); process.exit(0);
