// Riconoscimento degli schemi tattici di una variante forzata (soluzione di un esercizio).
// Ogni schema è dedotto da fatti verificabili sulla scacchiera (chi attacca cosa prima e dopo ogni mossa),
// mai "indovinato": se le condizioni non sono tutte vere lo schema non viene assegnato.
import { Chess } from '../../chess.js';
import { motifsOf } from '../train/motifs.js';
import { sacrifice } from '../review/brilliant.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const fr = s => [s.charCodeAt(0) - 97, +s[1] - 1];
const sqn = (f, r) => 'abcdefgh'[f] + (r + 1);
const SLIDE = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] }; SLIDE.q = [...SLIDE.b, ...SLIDE.r];

export const TOPIC_NAMES = {
  'pin-abs': 'Inchiodatura assoluta', 'pin-rel': 'Inchiodatura relativa', fork: 'Forchetta', double: 'Attacco doppio',
  discovered: 'Attacco di scoperta', 'disc-check': 'Scacco di scoperta', 'double-check': 'Scacco doppio', skewer: 'Infilata',
  deflection: 'Deviazione e sovraccarico', removal: 'Eliminazione del difensore', attraction: 'Attrazione', demolition: 'Demolizione dell’arrocco',
  sacrifice: 'Sacrificio', 'mate-n': 'Matto in più mosse', combination: 'Combinazione', interference: 'Interferenza', backrank: 'Matto sulla traversa',
};

/** Le case fra due case allineate (escluse le estremità), oppure null. */
export function between(a, b) {
  const [f1, r1] = fr(a), [f2, r2] = fr(b), df = Math.sign(f2 - f1), dr = Math.sign(r2 - r1);
  if (!(f1 === f2 || r1 === r2 || Math.abs(f2 - f1) === Math.abs(r2 - r1))) return null;
  const out = []; let f = f1 + df, r = r1 + dr;
  while (f !== f2 || r !== r2) { out.push(sqn(f, r)); f += df; r += dr; }
  return out;
}
const attackersOf = (g, sq, color) => { try { return g.attackers(sq, color); } catch { return []; } };

/** Tipo d'inchiodatura creata dalla mossa: il pezzo lungo appena mosso, il pezzo inchiodato e ciò che sta dietro. */
export function pinKind(fen, u) {
  const g = new Chess(fen), me = g.turn(), opp = me === 'w' ? 'b' : 'w';
  let m; try { m = g.move(mv(u)); } catch { return null; }
  const p = g.get(m.to); if (!SLIDE[p.type]) return null;
  const [f0, r0] = fr(m.to);
  for (const [df, dr] of SLIDE[p.type]) {
    let f = f0 + df, r = r0 + dr, front = null;
    while (f >= 0 && f < 8 && r >= 0 && r < 8) {
      const x = g.get(sqn(f, r));
      if (x) { if (x.color !== opp) break; if (!front) front = x; else { if (x.type === 'k') return { kind: 'abs', pinned: front.type }; if (VAL[x.type] > VAL[front.type]) return { kind: 'rel', pinned: front.type, behind: x.type }; break; } }
      f += df; r += dr;
    }
  }
  return null;
}

/**
 * Schemi di una variante: fen = posizione in cui muove chi risolve, line = mosse alternate (risolutore, avversario, …).
 * @returns {{topics:string[], facts:object}}
 */
export function analyzeLine(fen, line) {
  const topics = new Set(), facts = {};
  const g0 = new Chess(fen), me = g0.turn(), opp = me === 'w' ? 'b' : 'w';
  const pos = [fen]; const moves = [];
  const g = new Chess(fen);
  for (const u of line) { try { moves.push(g.move(mv(u))); pos.push(g.fen()); } catch { return { topics: [], facts: { illegal: true } }; } }
  if (!moves.length) return { topics: [], facts };
  const solverMoves = Math.ceil(line.length / 2);
  const end = new Chess(pos[pos.length - 1]);
  // schemi di una singola mossa: si guardano tutte le mosse di chi risolve
  for (let k = 0; k < moves.length; k += 2) {
    const mot = motifsOf(pos[k], line[k]), m = moves[k];
    if (mot.includes('pin')) { const pk = pinKind(pos[k], line[k]); if (pk && pk.pinned !== 'p') { /* un pedone inchiodato non è il tema della lezione */ topics.add(pk.kind === 'abs' ? 'pin-abs' : 'pin-rel'); facts.pin ??= pk; } }
    if (mot.includes('skewer')) topics.add('skewer');
    if (mot.includes('fork')) topics.add(['n', 'p', 'k'].includes(m.piece) ? 'fork' : 'double');
    if (mot.includes('doubleCheck')) topics.add('double-check');
    if (mot.includes('discovered')) {
      const a = new Chess(pos[k + 1]);
      const king = a.board().flat().find(x => x && x.type === 'k' && x.color === opp);
      const checkers = king ? attackersOf(a, king.square, me) : [];
      if (checkers.some(s => s !== m.to)) topics.add(checkers.length >= 2 ? 'double-check' : 'disc-check'); else topics.add('discovered');
    }
    const sac = sacrifice(pos[k], line[k]);
    if (sac && sac.value >= 2) { topics.add('sacrifice'); facts.sac ??= { ...sac, ply: k };
      // demolizione: il sacrificio cattura un pedone che ripara il re avversario
      const g0k = new Chess(pos[k]), kk = g0k.board().flat().find(x => x && x.type === 'k' && x.color === opp);
      if (m.captured === 'p' && kk) { const [kf, kr] = fr(kk.square), [tf, tr] = fr(m.to); if (Math.abs(kf - tf) <= 1 && Math.abs(kr - tr) >= 1 && Math.abs(kr - tr) <= 2) topics.add('demolition'); }
    }
    // schemi su tre semimosse: mossa, risposta, mossa che sfrutta
    const r1 = moves[k + 1], m2 = moves[k + 2];
    if (!r1 || !m2) continue;
    const T = m2.to, before = new Chess(pos[k]), mid = new Chess(pos[k + 1]), after = new Chess(pos[k + 2]);
    const VALX = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
    const mate2 = new Chess(pos[k + 3] ? pos[k + 3] : pos[k + 2]).isCheckmate() || new Chess(pos[k + 2]).isCheckmate();
    const gain2 = m2.captured ? VALX[m2.captured] : 0;
    const exploit = mate2 || gain2 >= 3;                               // la terza mossa vince un pezzo vero o dà matto
    if (exploit && m.captured && m.captured !== 'p' && T !== m.to && VALX[m.captured] <= Math.max(gain2, mate2 ? 9 : 0) && m.captured !== 'q' && attackersOf(before, T, opp).includes(m.to)) { topics.add('removal'); facts.removal ??= { defender: m.captured, at: m.to, target: T }; }
    const forced = r1.to === m.to || /\+/.test(m.san);                 // la risposta era obbligata: cattura o scacco
    if (exploit && forced && r1.from !== T && T !== r1.to && attackersOf(mid, T, opp).includes(r1.from) && !attackersOf(after, T, opp).includes(r1.to)) { topics.add('deflection'); facts.deflection ??= { piece: r1.piece, from: r1.from, to: r1.to, target: T }; }
    if (r1.to === m.to && ['k', 'q', 'r'].includes(r1.piece) && sac) {
      const a2 = new Chess(pos[k + 3] || pos[k + 2]);
      const hitsKing = r1.piece === 'k' && /[+#]/.test(m2.san);
      const hitsPiece = r1.piece !== 'k' && attackersOf(new Chess(pos[k + 2]), r1.to, me).includes(m2.to) && (/[+#]/.test(m2.san) || gain2 >= 3);
      if (hitsKing || hitsPiece) { topics.add('attraction'); facts.attraction ??= { piece: r1.piece, square: r1.to }; }
    }
    if (exploit) for (const s of before.board().flat()) {
      if (!s || s.color !== opp || !SLIDE[s.type] || !attackersOf(before, T, opp).includes(s.square)) continue;
      const b = between(s.square, T);
      if (b && b.includes(m.to) && !attackersOf(mid, T, opp).includes(s.square) && r1.to !== m.to) { topics.add('interference'); facts.interference ??= { line: s.square, target: T, at: m.to }; break; }
    }
  }
  if (end.isCheckmate()) {
    if (solverMoves >= 2) topics.add('mate-n');
    const kq = end.board().flat().find(x => x && x.type === 'k' && x.color === opp), last = moves[moves.length - 1];
    if (kq && kq.square[1] === (opp === 'w' ? '1' : '8') && ['r', 'q'].includes(last.piece) && last.to[1] === kq.square[1]) topics.add('backrank');
  }
  // combinazione: almeno tre mosse di chi risolve, almeno una forzante, e alla fine un guadagno di materiale reale
  const VALM = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
  const mat = f => { let d = 0; for (const x of new Chess(f).board().flat()) if (x) d += (x.color === me ? 1 : -1) * VALM[x.type]; return d; };
  const forcingMove = moves.some((m, i) => i % 2 === 0 && (m.captured || /[+#]/.test(m.san)));
  if (solverMoves >= 3 && !end.isCheckmate() && forcingMove && mat(pos[pos.length - 1]) - mat(fen) >= 2) topics.add('combination');
  return { topics: [...topics], facts };
}
