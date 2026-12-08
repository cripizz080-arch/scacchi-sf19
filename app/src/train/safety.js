// Controllo di sicurezza prima di ogni mossa: l'abitudine che a livello principiante vale più di tutto il resto.
// Domande: la mia mossa lascia un matto o un pezzo in presa? C'era un matto o una cattura gratis che non vedo?
// Controllo rapido, senza motore: può sbagliare nei sacrifici voluti, per questo l'app permette sempre "Gioca comunque".
import { Chess } from '../../chess.js';
import { hanging } from '../review/explain.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const ART = { p: 'il pedone', n: 'il cavallo', b: 'l’alfiere', r: 'la torre', q: 'la donna' };
const uciOf = m => m.from + m.to + (m.promotion || '');
const mateIn1 = g => g.moves({ verbose: true }).filter(m => { const x = new Chess(g.fen()); x.move(m); return x.isCheckmate(); });

/**
 * @param {string} fen posizione prima della mossa
 * @param {string} uci mossa che si vuole giocare
 * @returns {{type:'allowsMate'|'hangs'|'missedMate'|'missedFree', text:string, sq?:string, uci?:string}[]}
 *   dal problema più grave al meno grave; vuoto = mossa sicura
 */
export function safetyCheck(fen, uci) {
  const before = new Chess(fen), me = before.turn(), opp = me === 'w' ? 'b' : 'w';
  const after = new Chess(fen);
  let mv;
  try { mv = after.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return []; }
  if (after.isCheckmate()) return [];
  const out = [];
  // 1) lascio un matto in 1?
  const oppMates = mateIn1(after);
  if (oppMates.length) out.push({ type: 'allowsMate', text: `Così l’avversario dà matto con ${oppMates[0].san}.`, uci: uciOf(oppMates[0]) });
  // 2) lascio un pezzo in presa? (il pezzo appena mosso, o uno che prima era protetto)
  const hb = hanging(before, me), ha = hanging(after, me);
  const gained = mv.captured ? VAL[mv.captured] : 0;
  for (const [sq, t] of Object.entries(ha)) {
    if (VAL[t] < 3) continue;
    const newlyHanging = sq === mv.to || !(sq in hb);
    if (!newlyHanging || gained >= VAL[t]) continue;
    // l'avversario può davvero catturarlo (mossa legale)?
    if (!after.moves({ verbose: true }).some(m => m.to === sq && m.captured)) continue;
    out.push({ type: 'hangs', text: `${ART[t][0].toUpperCase() + ART[t].slice(1)} in ${sq} resta in presa.`, sq });
    break;
  }
  // 3) c'era un matto in 1 e non lo gioco?
  const myMates = mateIn1(before);
  if (myMates.length) out.push({ type: 'missedMate', text: `C’è uno scacco matto in una mossa: cercalo.`, uci: uciOf(myMates[0]) });
  // 4) c'era un pezzo da prendere gratis e non lo prendo?
  else if (!mv.captured || VAL[mv.captured] < 3) {
    const free = Object.entries(hanging(before, opp)).filter(([, t]) => VAL[t] >= 3).sort((a, b) => VAL[b[1]] - VAL[a[1]]);
    for (const [sq, t] of free) {
      const cap = before.moves({ verbose: true }).find(m => m.to === sq && m.captured);
      if (!cap) continue;
      // la cattura non deve concedere un matto in 1
      const x = new Chess(fen); x.move(cap); if (mateIn1(x).length) continue;
      out.push({ type: 'missedFree', text: `Puoi catturare ${ART[t]} in ${sq}: è indifeso o protetto male.`, sq, uci: uciOf(cap) });
      break;
    }
  }
  return out;
}
