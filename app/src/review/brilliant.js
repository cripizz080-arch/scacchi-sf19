// Mossa brillante (!!): un sacrificio vero, che è anche la mossa migliore e serve davvero.
// Regole più severe del semplice "pezzo in presa": catture legali con conteggio dello scambio, niente sacrifici
// quando anche altre mosse vincono facilmente, niente fughe obbligate dallo scacco, niente promozioni né matti diretti.
import { Chess } from '../../chess.js';
import { see } from '../train/skills.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

/** Per ogni pezzo di `color`: quanto materiale l'avversario guadagna catturandolo (catture legali, conteggio dello scambio). */
export function exposed(fen, color) {
  const p = fen.split(' '), opp = color === 'w' ? 'b' : 'w';
  if (p[1] !== opp) { p[1] = opp; p[3] = '-'; }
  const f = p.join(' '); let g; try { g = new Chess(f); } catch { return {}; }
  const out = {};
  for (const m of g.moves({ verbose: true })) {
    if (!m.captured || m.captured === 'k') continue;
    const n = see(f, m.from + m.to + (m.promotion || '')).net;
    if (out[m.to] === undefined || n > out[m.to]) out[m.to] = n;
  }
  return out;
}

/**
 * Materiale offerto davvero con la mossa: { value, sq, piece } oppure null.
 * value = quanto l'avversario può guadagnare in più rispetto a prima, tolto quello che la mossa ha catturato.
 */
export function sacrifice(fenBefore, uci) {
  const g = new Chess(fenBefore), me = g.turn();
  let mv; try { mv = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return null; }
  if (mv.promotion || g.isCheckmate()) return null;
  const eb = exposed(fenBefore, me), ea = exposed(g.fen(), me), capV = mv.captured ? VAL[mv.captured] : 0;
  let best = null;
  for (const [sq, net] of Object.entries(ea)) {
    if (net <= 0) continue;
    const piece = g.get(sq); if (!piece || VAL[piece.type] < 3) continue;     // un pedone non è un sacrificio "brillante"
    const prior = Math.max(0, sq === mv.to ? (eb[mv.from] ?? 0) : (eb[sq] ?? 0));
    const value = net - prior - capV;
    if (value >= 2 && (!best || value > best.value)) best = { value, sq, piece: piece.type };
  }
  return best;
}

/**
 * Verdetto completo. Percentuali di vittoria dal punto di vista di chi muove.
 * @param {{fenBefore:string, uci:string, isBest:boolean, loss:number, wb:number, waC:number, secondWin?:number}} o
 * @returns {{value:number, sq:string, piece:string}|null}
 */
export function brilliantCheck(o) {
  if (!(o.isBest || o.loss <= 1.5)) return null;             // deve essere (quasi) la mossa migliore
  if (o.waC < 50) return null;                               // dopo la mossa non si deve stare peggio
  const g = new Chess(o.fenBefore);
  if (g.inCheck() && g.moves().length <= 3) return null;     // fuga obbligata dallo scacco
  if (o.wb >= 97 && o.secondWin != null && o.secondWin >= 97) return null;   // vincevano anche mosse tranquille: sacrificio inutile
  return sacrifice(o.fenBefore, o.uci);
}
