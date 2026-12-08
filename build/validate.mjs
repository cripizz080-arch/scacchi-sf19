// Validazione del database degli esercizi con Stockfish 19 (lite).
// Uso: node validate.mjs <worker> <nworkers> <uscita.jsonl>
// Per ogni esercizio: FEN valida, mosse legali, soluzione verificata dal motore, alternative valide, motivo coerente,
// stima della difficoltà effettiva. Non modifica i file: scrive i risultati, li applica merge_validate.mjs.
import { spawn } from 'child_process';
import fs from 'fs';
const S = '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad';
const { Chess } = await import(S + '/app/chess.js');
const { motifsOf } = await import(S + '/app/src/train/motifs.js');
const { see } = await import(S + '/app/src/train/skills.js');
const [wid = '0', nw = '1', out = S + '/build/val-0.jsonl'] = process.argv.slice(2);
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
async function search(fen, multipv, depth = 14, moves) {
  send(`setoption name MultiPV value ${multipv}`); lines = {};
  const done = new Promise(r => { waiter = r; });
  send('position fen ' + fen); send(`go depth ${depth}${moves ? ' searchmoves ' + moves.join(' ') : ''}`); await done;
  return Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]);
}
const cp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;
send('uci'); await new Promise(r => { const f = d => { if (String(d).includes('uciok')) { eng.stdout.off('data', f); r(); } }; eng.stdout.on('data', f); });
send('setoption name Hash value 32');
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const rd = f => JSON.parse(fs.readFileSync(S + '/build/data_backup/' + f + '.json', 'utf8'));
const all = [];
for (const f of ['puzzles', 'drills', 'motifs', 'threats', 'calc', 'lines']) rd(f).forEach((x, i) => all.push({ f, i, x }));
const mine = all.filter((_, k) => k % +nw === +wid);

// valuta una mossa del risolutore: perdita rispetto alla migliore e alternative valide
async function judgeMove(fen, u) {
  const r = await search(fen, 3);
  if (!r.length) return { ok: false, why: 'nessuna linea' };
  let l = r.find(x => x.pv[0] === u); if (!l) l = (await search(fen, 1, 14, [u]))[0];
  const best = r[0], loss = l ? cp(best.s) - cp(l.s) : 99999;
  const alts = r.filter(x => x.pv[0] !== u && (cp(best.s) - cp(x.s) <= 30 || (best.s.mate > 0 && x.s.mate > 0))).map(x => x.pv[0]);
  const gap = r[1] ? cp(best.s) - cp(r[1].s) : 9999;
  return { loss, best: best.pv[0], bestS: best.s, alts, gap, legal: new Chess(fen).moves().length };
}
function diffEstimate(fen, sol, info, kind) {
  // stima euristica (non una verità): mosse forzanti più facili, mosse tranquille e varianti lunghe più difficili
  const g = new Chess(fen); const m = g.move(mv(sol[0]));
  let d = 650;
  if (g.isCheckmate()) d -= 120; else if (/\+/.test(m.san)) d += 0; else if (m.captured) d += 40; else d += 200;
  if (m.captured && see(fen, sol[0]).net >= 3 && !/\+/.test(m.san)) d -= 60;
  d += 140 * (Math.ceil(sol.length / 2) - 1);
  d += 6 * Math.min(45, info.legal || 20);
  if (info.gap !== undefined && info.gap < 200 && !(info.bestS?.mate > 0)) d += 120;
  if (kind === 'save') d += 60;
  return Math.max(400, Math.min(2300, Math.round(d)));
}
for (const { f, i, x } of mine) {
  const res = { f, i, id: x.id || null, flags: [], alts: [] };
  try {
    let fen, sol, kind = x.kind || null;
    if (f === 'puzzles') { const g = new Chess(x.fen); g.move(mv(x.moves[0])); fen = g.fen(); sol = x.moves.slice(1); }
    else if (f === 'threats') { const g = new Chess(x.fen); g.move(mv(x.setupMove)); fen = g.fen(); sol = [x.moves[0]]; }
    else if (f === 'lines') { fen = x.fen; sol = x.line; }
    else if (f === 'calc') { const g = new Chess(x.show); for (const u of x.line) g.move(mv(u)); if (g.fen().split(' ').slice(0, 4).join(' ') !== x.fen.split(' ').slice(0, 4).join(' ')) res.flags.push('calc-line-mismatch'); fen = x.fen; sol = x.moves; }
    else { fen = x.fen; sol = x.moves; }
    const g = new Chess(fen); if (g.isGameOver()) res.flags.push('game-over');
    const c = new Chess(fen); for (const u of sol) c.move(mv(u));                       // legalità della linea
    res.key = fen.split(' ').slice(0, 2).join(' ');
    // verifica della soluzione: tutte le mosse del risolutore; le risposte dell'avversario devono essere difese ragionevoli
    const p = new Chess(fen); let first = null;
    for (let k = 0; k < sol.length; k++) {
      const pos = p.fen();
      if (k % 2 === 0) {
        const j = await judgeMove(pos, sol[k]); if (k === 0) first = j;
        if (j.loss > 150 && !(j.bestS.mate > 0 && new Chess(pos).move(mv(sol[k])) && false)) {
          const after = new Chess(pos); after.move(mv(sol[k]));
          if (!after.isCheckmate()) res.flags.push(k === 0 ? 'wrong-solution' : 'wrong-continuation');
        } else if (j.loss > 30) res.flags.push('imprecise');
        if (k === 0) res.alts = j.alts;
      } else if (f !== 'threats') {
        const j = await judgeMove(pos, sol[k]); if (j.loss > 80) res.flags.push('weak-defense');
      }
      p.move(mv(sol[k]));
    }
    if (f === 'threats') {                                                               // la minaccia deve essere reale
      const t = x.fen.split(' '); const real = new Chess(x.fen); real.move(mv(x.setupMove));
      const fl = real.fen().split(' '); fl[1] = fl[1] === 'w' ? 'b' : 'w'; fl[3] = '-';
      try { const tg = new Chess(fl.join(' ')); const tm = tg.move(mv(x.threat)); const after = tg; if (!(after.isCheckmate() || (tm.captured && see(fl.join(' '), x.threat).net >= 2))) res.flags.push('weak-threat'); } catch { res.flags.push('threat-illegal'); }
      // le difese accettate non devono perdere molto più della migliore
      const r = await search(fen, 5); const best = r[0];
      for (const a of x.accept || []) { const l = r.find(z => z.pv[0] === a) || (await search(fen, 1, 12, [a]))[0]; if (l && cp(best.s) - cp(l.s) > 200) res.flags.push('bad-accept:' + a); }
    }
    // coerenza del tema
    const m0 = motifsOf(fen, sol[0]);
    if (['fork', 'pin', 'skewer', 'discovered', 'doubleCheck'].includes(kind) && !m0.includes(kind)) res.flags.push('theme-mismatch');
    if (kind === 'mate1' || kind === 'backrank') { const z = new Chess(fen); z.move(mv(sol[0])); if (!z.isCheckmate()) res.flags.push('theme-mismatch'); }
    if (kind === 'free' && !(see(fen, sol[0]).net >= 2)) res.flags.push('theme-mismatch');
    res.motifs = m0;
    res.d = diffEstimate(fen, sol, first || {}, kind);
    if (x.rating && Math.abs(res.d - x.rating) > 400) res.flags.push('difficulty-mismatch');
  } catch (e) { res.flags.push('invalid:' + String(e.message).slice(0, 60)); }
  fs.appendFileSync(out, JSON.stringify(res) + '\n');
}
console.log('fatti', mine.length); process.exit(0);
