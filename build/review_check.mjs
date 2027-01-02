// Prova reale della revisione automatica: Stockfish 19 (completo) su una partita vera, poi reviewGame e profile.
// Uso: node build/review_check.mjs [file.pgn] [w|b]
import { readFileSync } from 'node:fs';
import { Engine } from './sfnode.mjs';
import { pliesOf, reviewGame, summarize, subName } from '../app/v5/review5.js';
import { profile } from '../app/v5/diagnose.js';

const pgn = process.argv[2] ? readFileSync(process.argv[2], 'utf8') : '[Event "Trappola Blackburne-Shilling"]\n[White "Tu"]\n[Black "Avversario"]\n[Result "0-1"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1';
const me = process.argv[3] || 'w';
const P = pliesOf(pgn);
const e = new Engine(); await e.init();
const conv = l => ({ s: Math.abs(l.s) >= 9000 ? { mate: l.s > 0 ? Math.round((10000 - l.s) / 10) : -Math.round((10000 + l.s) / 10) } : { cp: l.s }, pv: l.pv });
const fens = [...P.plies.map(x => x.fen), P.plies[P.plies.length - 1].after];
const ev = [];
for (const f of fens) ev.push((await e.go(f, { depth: 14, multipv: 2 })).lines.map(conv));
e.quit();
const moves = reviewGame(P.plies, ev, me, { base: P.base, inc: P.inc });
for (const x of moves) console.log(`${Math.floor(x.k / 2) + 1}${x.k % 2 ? '…' : '.'} ${x.san.padEnd(6)} ${x.cls.padEnd(5)} perdita ${x.loss.toFixed(2)}${x.opp ? ` occasione[${x.opp.topics}] ${x.opp.taken ? 'presa' : 'MANCATA'}` : ''}${x.err ? `  → ${subName(x.err.cat, x.err.sub)} (${x.err.cause}; ${x.err.evidence.join('; ')})` : ''}`);
console.log(summarize(moves));
const prof = profile([{ id: 't', tc: 'rapid', me, end: Date.now(), an: { moves, sum: summarize(moves) } }]);
console.log('debolezze:', prof.weak.map(w => `${w.id} (${w.conf.k})`).join(', ') || 'nessuna (una sola partita: confidenza bassa)');
