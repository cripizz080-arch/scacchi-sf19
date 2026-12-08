// Spiegazioni didattiche senza intelligenza artificiale: cosa fa una mossa, come cambia la partita,
// quale lezione portarsi a casa. Funzioni pure, basate solo sulla posizione e sui dati del motore.
import { Chess } from '../../chess.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
const ART = { p: 'il pedone', n: 'il cavallo', b: 'l’alfiere', r: 'la torre', q: 'la donna', k: 'il re' };
const NOME = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna' };
const other = c => (c === 'w' ? 'b' : 'w');

/** Pezzi di `color` che l'avversario può catturare guadagnando materiale (indifesi o attaccati da un pezzo di minor valore). */
export function hanging(g, color) {
  const opp = other(color), out = {};
  for (const sq of g.board().flat()) {
    if (!sq || sq.color !== color || sq.type === 'k') continue;
    const atk = g.attackers(sq.square, opp);
    if (!atk.length) continue;
    const def = g.attackers(sq.square, color);
    const minA = Math.min(...atk.map(s => VAL[g.get(s).type] || 99));
    if (!def.length || minA < VAL[sq.type]) out[sq.square] = sq.type;
  }
  return out;
}

function isPassed(g, sq, color) {
  const f = sq.charCodeAt(0), r = +sq[1], dir = color === 'w' ? 1 : -1;
  for (let ff = f - 1; ff <= f + 1; ff++) for (let rr = r + dir; rr >= 1 && rr <= 8; rr += dir) {
    const p = g.get(String.fromCharCode(ff) + rr);
    if (p && p.type === 'p' && p.color !== color) return false;
  }
  return true;
}

/**
 * Le idee di una mossa, in parole semplici (al massimo due, dalla più importante).
 * @param {string} fen posizione prima della mossa
 * @param {string} uci es. "g1f3"
 * @param {number} ply numero della semimossa (1 = prima mossa del Bianco)
 * @returns {string[]}
 */
export function moveIdeas(fen, uci, ply = 30) {
  const g = new Chess(fen), me = g.turn(), opp = other(me);
  const before = hanging(g, me);
  const wasUndefended = sq => { const p = g.get(sq); return p && !g.attackers(sq, opp).length; };
  let capUndef = false;
  let mv;
  try {
    const target = g.get(uci.slice(2, 4));
    if (target && target.color === opp) capUndef = wasUndefended(uci.slice(2, 4));
    mv = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] });
  } catch { return []; }
  if (g.isCheckmate()) return ['dà scacco matto'];
  const ideas = [];
  if (mv.promotion) ideas.push(`promuove a ${NOME[mv.promotion]}`);
  if (mv.flags.includes('k') || mv.flags.includes('q')) ideas.push('arrocca e mette il re al sicuro');
  if (mv.captured) ideas.push(`cattura ${ART[mv.captured]}${capUndef ? (mv.captured === 'q' || mv.captured === 'r' ? ' indifesa' : ' indifeso') : ''}`);
  // nuovi bersagli del pezzo mosso
  const targets = [];
  for (const sq of g.board().flat()) {
    if (!sq || sq.color !== opp || sq.type === 'k') continue;
    if (!g.attackers(sq.square, me).includes(mv.to)) continue;
    if (VAL[sq.type] > VAL[mv.piece] || !g.attackers(sq.square, opp).length) targets.push(sq.type);
  }
  targets.sort((x, y) => VAL[y] - VAL[x]); // prima i pezzi che valgono di più
  const pawnOnly = targets.length && targets.every(x => x === 'p');
  if (g.inCheck() && targets.length && !pawnOnly) ideas.push(`dà scacco e attacca anche ${ART[targets[0]]}`);
  else if (targets.length >= 2 && !pawnOnly) ideas.push(`attacca due pezzi insieme (${ART[targets[0]]} e ${ART[targets[1]]})`);
  else if (g.inCheck()) ideas.push('dà scacco');
  else if (targets.length && !pawnOnly) ideas.push(`attacca ${ART[targets[0]]}`);
  // pezzi messi in salvo
  const after = hanging(g, me);
  const saved = Object.entries(before).filter(([s]) => !(s in after) && s !== mv.from);
  if (before[mv.from] && !after[mv.to]) ideas.push(`mette in salvo ${ART[before[mv.from]]}`);
  else if (saved.length) ideas.push(`difende ${ART[saved[0][1]]}`);
  // principi d'apertura e di finale
  const home = me === 'w' ? '1' : '8';
  if (ply <= 24 && (mv.piece === 'n' || mv.piece === 'b') && mv.from[1] === home) ideas.push(`sviluppa ${ART[mv.piece]}`);
  if (ply <= 20 && mv.piece === 'p' && ['d4', 'e4', 'd5', 'e5', 'c4', 'c5'].includes(mv.to)) ideas.push('prende spazio al centro');
  if (mv.piece === 'p' && !mv.promotion && isPassed(g, mv.to, me) && (me === 'w' ? +mv.to[1] >= 5 : +mv.to[1] <= 4)) ideas.push('spinge un pedone passato');
  if (!ideas.length && pawnOnly) ideas.push('attacca un pedone indifeso');
  return [...new Set(ideas)].slice(0, 2);
}

/** Come sta la partita, da 0 a 100 = probabilità di vittoria del Bianco. */
export function standing(w) {
  if (w >= 90) return 'vincente per il Bianco';
  if (w >= 70) return 'netto vantaggio del Bianco';
  if (w >= 58) return 'leggero vantaggio del Bianco';
  if (w > 42) return 'equilibrio';
  if (w > 30) return 'leggero vantaggio del Nero';
  if (w > 10) return 'netto vantaggio del Nero';
  return 'vincente per il Nero';
}

/** Frase sul cambio di valutazione dovuto alla mossa (stringa vuota se non cambia nulla di importante). */
export function evalShift(wBefore, wAfter) {
  const a = standing(wBefore), b = standing(wAfter);
  if (a === b) return '';
  return `La partita passa da ${a === 'equilibrio' ? 'una posizione in equilibrio' : a} a ${b === 'equilibrio' ? 'una posizione in equilibrio' : b}.`;
}

/** Una regola pratica per ogni tipo di errore. */
export const LESSONS = {
  hang: 'Prima di muovere, controlla quali pezzi restano senza difesa.',
  fork: 'Occhio alle forchette: guarda le case da cui un pezzo avversario può attaccarne due tuoi.',
  material: 'Prima di uno scambio, conta chi resta con più materiale alla fine della sequenza.',
  mateAllowed: 'Con il re scoperto, controlla sempre tutti gli scacchi dell’avversario.',
  missedMate: 'Cerca prima le mosse forzanti: scacchi, catture, minacce. Lì si nascondono i matti.',
  missedWin: 'Quando l’avversario sbaglia, cerca subito come punirlo: scacchi, catture, minacce.',
  positional: 'Non basta non perdere materiale: confronta la tua idea con la mossa migliore e chiediti che cosa cambia.',
};
