// Calcolo sui diagrammi: la scacchiera resta ferma e la variante si gioca solo in testa.
// Tre esercizi: calcola la variante fino in fondo, visualizza una linea scritta, scegli la linea migliore. Funzioni pure.
import { Chess } from '../../chess.js';

const mvObj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const PIECE_IT = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };

/** Gioca una linea in UCI: mosse verbose, oppure null se una mossa non è legale. */
export function playLine(fen, ucis) {
  const c = new Chess(fen), out = [];
  for (const u of ucis) { try { out.push(c.move(mvObj(u))); } catch { return null; } }
  return out;
}
export function fenAfter(fen, ucis) {
  const c = new Chess(fen);
  for (const u of ucis) c.move(mvObj(u));
  return c.fen();
}

/** Variante numerata come sui libri: "12. Cf3 Cc6 13. Ab5" oppure "12… Cc6 13. Ab5". */
export function numbered(fen, ucis) {
  const g = new Chess(fen); let n = g.moveNumber(), w = g.turn() === 'w'; const out = [];
  const mv = playLine(fen, ucis) || [];
  mv.forEach((m, i) => { if (w) out.push(`${n}. ${m.san}`); else { out.push(i === 0 ? `${n}… ${m.san}` : m.san); n++; } w = !w; });
  return out.join(' ');
}

/** Segue un pezzo lungo la linea: casa finale, oppure null se viene catturato o promosso. */
export function trackPiece(fen, ucis, sq) {
  const mv = playLine(fen, ucis); if (!mv) return null;
  let cur = sq;
  for (const m of mv) {
    if (m.to === cur && m.from !== cur) return null;                       // catturato
    if (m.flags.includes('e') && cur === m.to[0] + m.from[1]) return null; // preso en passant
    if (m.from === cur) { if (m.promotion) return null; cur = m.to; }
    else if (/[kq]/.test(m.flags)) {                                       // arrocco: si muove anche la torre
      const r = m.color === 'w' ? '1' : '8', k = m.flags.includes('k');
      if (cur === (k ? 'h' : 'a') + r) cur = (k ? 'f' : 'd') + r;
    }
  }
  return cur;
}

/** Materiale del Bianco meno quello del Nero. */
export function material(fen) {
  let d = 0; for (const p of new Chess(fen).board().flat()) if (p) d += (p.color === 'w' ? 1 : -1) * VAL[p.type];
  return d;
}

/**
 * Domanda sulla posizione finale di una linea (la scacchiera mostra solo quella iniziale).
 * kind: 'where' (dove si trova un pezzo: si risponde toccando la casa), 'what' (cosa c'è su una casa),
 * 'legal' (una mossa è possibile?), 'material' (chi ha più materiale).
 */
export function visQuestion(fen, ucis, rnd = Math.random, want) {
  const mv = playLine(fen, ucis); if (!mv || !mv.length) return null;
  const start = new Chess(fen), end = new Chess(fenAfter(fen, ucis));
  const kinds = want ? [want] : ['where', 'what', 'legal', 'material'];
  const order = kinds.slice().sort(() => rnd() - 0.5);
  for (const k of order) {
    const q = build(k); if (q) return { kind: k, ...q };
  }
  return null;

  function build(k) {
    if (k === 'where') {
      // il pezzo che si è mosso per primo ed è ancora sulla scacchiera: più è lontana la sua mossa, più serve visualizzare
      for (const m of mv) {
        if (m.piece === 'k' && mv.length < 3) continue;
        const fin = trackPiece(fen, ucis, m.from);
        if (fin && fin !== m.from) return { sq: m.from, piece: m.color + m.piece, answer: fin };
      }
      return null;
    }
    if (k === 'what') {
      const touched = [...new Set(mv.flatMap(m => [m.from, m.to]))];
      const changed = touched.filter(s => { const a = start.get(s), b = end.get(s); return (a?.color + a?.type) !== (b?.color + b?.type); });
      const pool = changed.length ? changed : touched;
      const sq = pool[Math.floor(rnd() * pool.length)];
      const code = p => p ? p.color + p.type : '';
      const ans = code(end.get(sq));
      const opts = new Set([ans, code(start.get(sq)), '']);
      for (const m of mv) { if (opts.size >= 4) break; opts.add(m.color + m.piece); }
      for (const extra of ['wn', 'bb', 'wr', 'bq', 'wp', 'bp']) { if (opts.size >= 4) break; opts.add(extra); }
      const choices = [...opts].slice(0, 4).sort(() => rnd() - 0.5);
      return { sq, answer: choices.indexOf(ans), choices };
    }
    if (k === 'legal') {
      // una mossa del colore che deve muovere alla fine: legale prima e non dopo (o il contrario)
      const side = end.turn();
      let s2; try { const p = fen.split(' '); p[1] = side; p[3] = '-'; s2 = new Chess(p.join(' ')); } catch { return null; }
      const key = m => m.from + m.to + (m.promotion || '');
      const before = s2.moves({ verbose: true }), after = end.moves({ verbose: true });
      const bset = new Set(before.map(key)), aset = new Set(after.map(key));
      const lost = before.filter(m => !aset.has(key(m)) && !m.promotion);
      const gained = after.filter(m => !bset.has(key(m)) && !m.promotion);
      const yes = rnd() < 0.5;
      const pick = (yes ? gained : lost).length ? (yes ? gained : lost) : (yes ? lost : gained);
      if (!pick.length) return null;
      const m = pick[Math.floor(rnd() * pick.length)];
      return { side, move: { piece: m.color + m.piece, from: m.from, to: m.to }, answer: aset.has(key(m)) ? 0 : 1, choices: ['Sì', 'No'] };
    }
    if (k === 'material') {
      if (!mv.some(m => m.captured)) return null;
      const d = material(end.fen());
      return { answer: d > 0 ? 0 : d === 0 ? 1 : 2, diff: d, choices: ['Il Bianco ha di più', 'Pari', 'Il Nero ha di più'] };
    }
    return null;
  }
}

/** Lunghezza della linea da visualizzare (semimosse): sale con le risposte giuste, scende con quelle sbagliate. */
export const VIS_STEPS = [2, 3, 4, 5, 6, 7, 8, 10, 12];
export function nextVisLevel(lvl, ok) { return Math.max(0, Math.min(VIS_STEPS.length - 1, (lvl || 0) + (ok ? 1 : -1))); }

/** Livelli del calcolo completo: quante semimosse ha la variante forzata. */
export const LINE_LEVELS = [{ n: 'Base', plies: [3] }, { n: 'Medio', plies: [5] }, { n: 'Avanzato', plies: [7, 9] }];
export function nextLineLevel(s, ok) {
  // tre giuste di fila per salire, due sbagliate di fila per scendere
  const st = { lvl: s?.lvl || 0, up: s?.up || 0, down: s?.down || 0 };
  if (ok) { st.up++; st.down = 0; if (st.up >= 3 && st.lvl < LINE_LEVELS.length - 1) { st.lvl++; st.up = 0; } }
  else { st.down++; st.up = 0; if (st.down >= 2 && st.lvl > 0) { st.lvl--; st.down = 0; } }
  return st;
}

/** Fin dove la variante dell'allievo coincide con quella giusta. */
export function commonPrefix(a, b) { let i = 0; while (i < a.length && i < b.length && a[i] === b[i]) i++; return i; }

/**
 * Esito del calcolo completo. steps: [{u, own, ok, best}] già giudicate (dalla soluzione o da Stockfish).
 * La variante è completa se finisce con il matto o se ha almeno tante mosse proprie quante la soluzione.
 */
export function lineVerdict(fen, steps, solution) {
  const firstBad = steps.findIndex(s => !s.ok);
  const own = steps.filter(s => s.own).length, need = Math.ceil(solution.length / 2);
  const end = playLine(fen, steps.map(s => s.u));
  const mate = !!end && end.length > 0 && new Chess(fenAfter(fen, steps.map(s => s.u))).isCheckmate();
  const complete = mate || own >= need;
  return { ok: firstBad < 0 && complete && steps.length > 0, firstBad, complete, mate, own, need };
}

/** Valore di una riga di Stockfish in centipedoni (punto di vista di chi muove). */
export function winChance(s) {
  if (s.mate !== undefined) return s.mate > 0 ? 100 : 0;
  const cp = Math.max(-1000, Math.min(1000, s.cp)); return 50 + 50 * (2 / (1 + Math.exp(-0.00368208 * cp)) - 1);
}
export const lineCp = s => s.mate !== undefined ? (s.mate > 0 ? 10000 - s.mate : -10000 - s.mate) : s.cp;

/**
 * Scegli la linea migliore: dalle righe MultiPV di Stockfish prende la migliore e una chiaramente peggiore.
 * @returns {{a, b, better}|null} better = 0 se la prima mostrata è la migliore
 */
export function linePair(rows, plies, rnd = Math.random) {
  const ok = rows.filter(r => r.pv.length >= plies);
  if (ok.length < 2) return null;
  // la differenza deve cambiare il risultato (percentuale di vittoria), non essere +14 contro +10
  const best = ok[0], worse = ok.slice(1).find(r => lineCp(best.s) - lineCp(r.s) >= 150 && winChance(best.s) - winChance(r.s) >= 20);
  if (!worse || best.pv[0] === worse.pv[0]) return null;
  const swap = rnd() < 0.5;
  const A = { pv: best.pv.slice(0, plies), s: best.s }, B = { pv: worse.pv.slice(0, plies), s: worse.s };
  return swap ? { a: B, b: A, better: 1 } : { a: A, b: B, better: 0 };
}
