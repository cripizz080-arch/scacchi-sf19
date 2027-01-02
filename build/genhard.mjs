// Verifica con Stockfish 19 (completo) dei puzzle per la Sfida avanzata.
// Ingresso: candidati scelti da pick_hard.py fra i puzzle Lichess (CC0) più difficili.
// Un puzzle entra solo se, a ogni mossa di chi risolve:
//  - la mossa della soluzione è la migliore per il motore, oppure vale quanto la migliore (entro 30 centipedoni o matto equivalente);
//  - non esiste un'altra mossa altrettanto buona, tranne alla prima mossa (diventa una risposta accettata)
//    o un matto immediato (l'app accetta già qualunque matto in una).
// Uso: node build/genhard.mjs <cand.json> <shard> <nShard> <out.json>
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../app/chess.js';
import { Engine } from './sfnode.mjs';

const [candFile, shard = 0, nShard = 1, out = 'hard.part.json'] = process.argv.slice(2).map((x, i) => i === 1 || i === 2 ? +x : x);
const DEPTH = +process.env.DEPTH || 14;
const obj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const cands = JSON.parse(readFileSync(candFile, 'utf8')).filter((_, i) => i % nShard === shard);
const e = new Engine(); await e.init();
const res = []; let rej = { notBest: 0, ambiguous: 0, weak: 0, illegal: 0 };
const t0 = Date.now();
for (const [n, c] of cands.entries()) {
  const g = new Chess(c.fen); let ok = true; const accept = []; let s0 = null;
  for (let i = 0; i < c.moves.length && ok; i++) {
    if (i % 2 === 0) {
      const fen = g.fen(), sol = c.moves[i];
      const r = await e.go(fen, { depth: DEPTH, multipv: 2 });
      const [a, b] = r.lines;
      if (!a) { ok = false; rej.illegal++; break; }
      let ss = a.pv[0] === sol ? a.s : (await e.go(fen, { depth: DEPTH, moves: [sol] })).lines[0]?.s ?? -99999;
      const mate = s => s >= 9000;
      if (i === 0) { s0 = ss; if (ss < 200) { ok = false; rej.weak++; break; } }
      if (a.pv[0] !== sol && !(a.s - ss <= 30 || (mate(a.s) && mate(ss)))) { ok = false; rej.notBest++; break; }
      // un'altra mossa altrettanto buona?
      const other = [a, b].find(x => x && x.pv[0] !== sol);
      if (other && (ss - other.s <= 30 || (mate(ss) && mate(other.s)))) {
        const t = new Chess(fen); t.move(obj(other.pv[0]));
        if (t.isCheckmate()) { /* accettata già dall'app */ }
        else if (i === 0) accept.push(other.pv[0]);
        else { ok = false; rej.ambiguous++; break; }
      }
    }
    try { g.move(obj(c.moves[i])); } catch { ok = false; rej.illegal++; }
  }
  if (ok) res.push({ ...c, accept, v: { depth: DEPTH, s: s0 } });
  if (n % 20 === 0) process.stderr.write(`${shard}: ${n + 1}/${cands.length} ok ${res.length} ${JSON.stringify(rej)} ${Math.round((Date.now() - t0) / 1000)}s\n`);
}
writeFileSync(out, JSON.stringify(res));
process.stderr.write(`fine ${shard}: ${res.length}/${cands.length} ${JSON.stringify(rej)}\n`);
e.quit();
