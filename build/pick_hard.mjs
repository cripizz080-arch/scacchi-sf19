// Sceglie i candidati per la Sfida avanzata fra i puzzle Lichess (CC0) difficili, affidabili e popolari
// (rating ≥ 1850, deviazione ≤ 80, popolarità ≥ 85, almeno 400 tentativi). Verifica poi: genhard.mjs.
// Uso: node build/pick_hard.mjs <hard.csv> <out.json> [quanti]
import { readFileSync, writeFileSync } from 'node:fs';
import { Chess } from '../app/chess.js';
import { analyzeLine } from '../app/src/learn/detect.js';

const [inp, out, N = 2800] = process.argv.slice(2);
const obj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
// temi Lichess → temi dell'app (solo quelli che l'app conosce)
const MAP = { fork: 'fork', skewer: 'skewer', discoveredAttack: 'discovered', doubleCheck: 'double-check', deflection: 'deflection', attraction: 'attraction',
  capturingDefender: 'removal', interference: 'interference', clearance: 'clearance', intermezzo: 'intermezzo', xRayAttack: 'xray', sacrifice: 'sacrifice',
  backRankMate: 'backrank', hangingPiece: 'hanging', defensiveMove: 'defend', overloading: 'overload' };
const RARE = new Set(['clearance', 'interference', 'xRayAttack', 'zugzwang', 'intermezzo', 'attraction', 'quietMove', 'defensiveMove', 'underPromotion', 'trappedPiece']);
const rows = readFileSync(inp, 'utf8').split('\n').slice(1).filter(Boolean);
const all = [];
for (const line of rows) {
  const [id, fen0, moves, rating, , , , themes] = line.split(',');
  const th = themes.split(' '), ms = moves.split(' ');
  if (th.some(t => ['mateIn1', 'oneMove'].includes(t))) continue; // troppo corti per una sfida
  let g; try { g = new Chess(fen0); g.move(obj(ms[0])); } catch { continue; }
  const fen = g.fen(), sol = ms.slice(1);
  if (sol.length < 3) continue;
  const topics = new Set();
  for (const t of th) if (MAP[t]) topics.add(MAP[t]);
  if (th.includes('pin')) topics.add('pin'); // si precisa dopo (assoluta o relativa) con analyzeLine, solo sui candidati scelti
  if (th.some(t => /^mateIn[2-5]$/.test(t)) && !topics.size) topics.add('mate-n');
  const solver = Math.ceil(sol.length / 2);
  const feats = th.filter(t => RARE.has(t));
  const cx = solver + 0.8 * Math.min(4, topics.size) + 1.5 * th.includes('quietMove') + 1.5 * th.includes('defensiveMove') + feats.length * 0.7;
  all.push({ id: 'H' + id, fen, moves: sol, d: +rating, topics: [...topics], tags: th.filter(t => RARE.has(t) || /mateIn|long|veryLong|endgame|middlegame|opening|exposedKing/.test(t)), cx: +cx.toFixed(1) });
}
// strati per rating, e dentro ogni strato prima i più ricchi di motivi, con un tetto per tema principale (varietà)
const BUCKETS = [[1850, 2050, .30], [2050, 2300, .30], [2300, 2600, .27], [2600, 4000, .13]];
const pick = [];
for (const [lo, hi, f] of BUCKETS) {
  const want = Math.round(N * f), cap = Math.ceil(want / 8), per = {};
  // ordine degli id Lichess (casuale): varietà di lunghezze e di complessità; poi la fascia filtra per complessità
  const pool = all.filter(x => x.d >= lo && x.d < hi && x.moves.length <= 11).sort((a, b) => a.id.localeCompare(b.id));
  for (const x of pool) { if (pick.length >= 1e9) break; const k = x.topics[0] || 'other'; if ((per[k] || 0) >= cap) continue; per[k] = (per[k] || 0) + 1; pick.push(x); if (Object.values(per).reduce((a, b) => a + b, 0) >= want) break; }
}
// motivi dell'app (stesso riconoscitore degli altri esercizi) solo sui candidati scelti: è lento
for (const x of pick) {
  const t = new Set(x.topics.filter(y => y !== 'pin'));
  try { for (const y of analyzeLine(x.fen, x.moves).topics) t.add(y); } catch { }
  if (x.topics.includes('pin') && !t.has('pin-abs') && !t.has('pin-rel')) t.add('pin-rel');
  x.topics = [...t];
}
writeFileSync(out, JSON.stringify(pick));
console.log('candidati', all.length, 'scelti', pick.length);
