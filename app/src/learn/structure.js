// Struttura pedonale e fattori strategici calcolati in modo deterministico dalla posizione:
// pedoni isolati, doppiati, arretrati, passati; colonne aperte e semiaperte; avamposti; maggioranze; mobilità dei pezzi.
import { Chess } from '../../chess.js';

const F = 'abcdefgh';
const fr = s => [s.charCodeAt(0) - 97, +s[1] - 1];

function pawns(g, c) { return g.board().flat().filter(x => x && x.type === 'p' && x.color === c).map(x => x.square); }

/** Pedoni isolati: nessun pedone dello stesso colore sulle colonne vicine. */
export function isolated(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), files = new Set(P.map(s => s[0]));
  return P.filter(s => { const f = F.indexOf(s[0]); return !files.has(F[f - 1]) && !files.has(F[f + 1]); }).sort();
}
/** Pedoni doppiati: più pedoni dello stesso colore sulla stessa colonna (si segnalano tutti). */
export function doubled(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), n = {};
  for (const s of P) n[s[0]] = (n[s[0]] || 0) + 1;
  return P.filter(s => n[s[0]] >= 2).sort();
}
/** Pedoni passati: nessun pedone avversario davanti sulla stessa colonna o su quelle vicine. */
export function passed(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), E = pawns(g, c === 'w' ? 'b' : 'w'), up = c === 'w' ? 1 : -1;
  return P.filter(s => { const [f, r] = fr(s); return !E.some(e => { const [ef, er] = fr(e); return Math.abs(ef - f) <= 1 && (er - r) * up > 0; }); }).sort();
}
/**
 * Pedoni arretrati: non isolati, nessun pedone amico sulle colonne vicine allo stesso livello o più indietro
 * (non possono essere difesi da pedoni), e la casa davanti è controllata da un pedone avversario.
 */
export function backward(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), E = pawns(g, c === 'w' ? 'b' : 'w'), up = c === 'w' ? 1 : -1, iso = new Set(isolated(fen, c));
  return P.filter(s => {
    if (iso.has(s)) return false;
    const [f, r] = fr(s);
    const support = P.some(p => { const [pf, pr] = fr(p); return Math.abs(pf - f) === 1 && (pr - r) * up <= 0; });
    if (support) return false;
    const fr2 = r + up; if (fr2 < 0 || fr2 > 7) return false;
    return E.some(e => { const [ef, er] = fr(e); return Math.abs(ef - f) === 1 && er === fr2 + up; });
  }).sort();
}
/** Colonne aperte (senza pedoni) e semiaperte per il colore c (senza pedoni di c ma con pedoni avversari). */
export function files(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), E = pawns(g, c === 'w' ? 'b' : 'w');
  const open = [], semi = [];
  for (const f of F) { const mine = P.some(s => s[0] === f), theirs = E.some(s => s[0] === f); if (!mine && !theirs) open.push(f); else if (!mine) semi.push(f); }
  return { open, semi };
}
/**
 * Avamposti per c: case nella metà avversaria (traverse 4–6 per il Bianco, 5–3 per il Nero), difese da un pedone di c
 * e che nessun pedone avversario potrà mai attaccare (niente pedoni avversari sulle colonne vicine davanti alla casa).
 */
export function outposts(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), E = pawns(g, c === 'w' ? 'b' : 'w'), up = c === 'w' ? 1 : -1;
  const out = [];
  for (let f = 0; f < 8; f++) for (let r = 0; r < 8; r++) {
    const rel = c === 'w' ? r : 7 - r; if (rel < 3 || rel > 5) continue;
    const s = F[f] + (r + 1), pc = g.get(s); if (pc && pc.type === 'p') continue;
    const defended = P.some(p => { const [pf, pr] = fr(p); return Math.abs(pf - f) === 1 && pr === r - up; });
    if (!defended) continue;
    const attackable = E.some(e => { const [ef, er] = fr(e); return Math.abs(ef - f) === 1 && (er - r) * up > 0; });
    if (!attackable) out.push(s);
  }
  return out.sort();
}
/** Maggioranza: dove c ha più pedoni dell'avversario ('donna' colonne a–d, 're' e–h, oppure null). */
export function majority(fen, c) {
  const g = new Chess(fen), P = pawns(g, c), E = pawns(g, c === 'w' ? 'b' : 'w');
  const q = a => a.filter(s => 'abcd'.includes(s[0])).length, k = a => a.filter(s => 'efgh'.includes(s[0])).length;
  if (q(P) > q(E)) return 'donna'; if (k(P) > k(E)) return 're'; return null;
}
/** Mobilità dei pezzi (cavalli, alfieri, torri) di c: mosse pseudo-legali, come se toccasse a c. */
export function mobility(fen, c) {
  const p = fen.split(' '); p[1] = c; p[3] = '-';
  let g; try { g = new Chess(p.join(' ')); } catch { return []; }
  const ms = g.moves({ verbose: true });
  return g.board().flat().filter(x => x && x.color === c && 'nbr'.includes(x.type)).map(x => ({ square: x.square, type: x.type, n: ms.filter(m => m.from === x.square).length }));
}
/** Pezzo peggiore: i pezzi (cavallo, alfiere, torre) con meno mosse; null se la differenza è minima. */
export function worstPieces(fen, c) {
  const m = mobility(fen, c); if (m.length < 2) return null;
  const min = Math.min(...m.map(x => x.n)), second = Math.min(...m.filter(x => x.n > min).map(x => x.n), 99);
  if (second - min < 3) return null;                     // nessun pezzo chiaramente peggiore
  return m.filter(x => x.n === min).map(x => x.square).sort();
}
