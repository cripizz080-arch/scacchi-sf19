// Metodi dei grandi maestri: partite da indovinare, valutazione, mosse candidate, ricostruzione a memoria,
// diario delle cause d'errore ed esercizi "gemelli". Funzioni pure.
import { Chess } from '../../chess.js';
import { motifsOf } from './motifs.js';
import { see } from './skills.js';

/** Partite immortali (dominio pubblico): si gioca dalla parte di chi vince. */
export const MASTER_GAMES = [
  { id: 'opera', white: 'Paul Morphy', black: 'Duca di Brunswick e Conte Isouard', year: 1858, place: 'Parigi', side: 'w', lesson: 'Sviluppo rapido e linee aperte: Morphy sacrifica materiale per attaccare il re rimasto al centro.',
    moves: 'e4 e5 Nf3 d6 d4 Bg4 dxe5 Bxf3 Qxf3 dxe5 Bc4 Nf6 Qb3 Qe7 Nc3 c6 Bg5 b5 Nxb5 cxb5 Bxb5+ Nbd7 O-O-O Rd8 Rxd7 Rxd7 Rd1 Qe6 Bxd7+ Nxd7 Qb8+ Nxb8 Rd8#' },
  { id: 'reti', white: 'Richard Réti', black: 'Savielly Tartakower', year: 1910, place: 'Vienna', side: 'w', lesson: 'La donna sacrificata in d8 apre la strada a un matto di alfiere e torre.',
    moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nf6 Qd3 e5 dxe5 Qa5+ Bd2 Qxe5 O-O-O Nxe4 Qd8+ Kxd8 Bg5+ Kc7 Bd8#' },
  { id: 'legal', white: 'Kermur de Légal', black: 'Saint Brie', year: 1750, place: 'Parigi', side: 'w', lesson: 'Il matto di Légal: si “regala” la donna perché i pezzi minori danno matto.',
    moves: 'e4 e5 Nf3 d6 Bc4 Bg4 Nc3 g6 Nxe5 Bxd1 Bxf7+ Ke7 Nd5#' },
  { id: 'lasker', white: 'Edward Lasker', black: 'George Alan Thomas', year: 1912, place: 'Londra', side: 'w', lesson: 'Caccia al re: dopo il sacrificio della donna il re nero viene spinto fino alla prima traversa.',
    moves: 'd4 e6 Nf3 f5 Nc3 Nf6 Bg5 Be7 Bxf6 Bxf6 e4 fxe4 Nxe4 b6 Ne5 O-O Bd3 Bb7 Qh5 Qe7 Qxh7+ Kxh7 Nxf6+ Kh6 Neg4+ Kg5 h4+ Kf4 g3+ Kf3 Be2+ Kg2 Rh2+ Kg1 Kd2#' },
  { id: 'immortale', white: 'Adolf Anderssen', black: 'Lionel Kieseritzky', year: 1851, place: 'Londra', side: 'w', lesson: 'L’Immortale: il Bianco lascia entrambe le torri e la donna, ma i pezzi minori danno matto.',
    moves: 'e4 e5 f4 exf4 Bc4 Qh4+ Kf1 b5 Bxb5 Nf6 Nf3 Qh6 d3 Nh5 Nh4 Qg5 Nf5 c6 g4 Nf6 Rg1 cxb5 h4 Qg6 h5 Qg5 Qf3 Ng8 Bxf4 Qf6 Nc3 Bc5 Nd5 Qxb2 Bd6 Bxg1 e5 Qxa1+ Ke2 Na6 Nxg7+ Kd8 Qf6+ Nxf6 Be7#' },
  { id: 'sempreverde', white: 'Adolf Anderssen', black: 'Jean Dufresne', year: 1852, place: 'Berlino', side: 'w', lesson: 'La Sempreverde: attacco sulla colonna e aperta e matto finale di alfieri.',
    moves: 'e4 e5 Nf3 Nc6 Bc4 Bc5 b4 Bxb4 c3 Ba5 d4 exd4 O-O d3 Qb3 Qf6 e5 Qg6 Re1 Nge7 Ba3 b5 Qxb5 Rb8 Qa4 Bb6 Nbd2 Bb7 Ne4 Qf5 Bxd3 Qh5 Nf6+ gxf6 exf6 Rg8 Rad1 Qxf3 Rxe7+ Nxe7 Qxd7+ Kxd7 Bf5+ Ke8 Bd7+ Kf8 Bxe7#' },
];

/** Partita come lista di mosse verbose (null se una mossa non è legale). */
export function gameMoves(g) {
  const c = new Chess(); const out = [];
  for (const s of g.moves.split(/\s+/)) { try { out.push(c.move(s)); } catch { return null; } }
  return out;
}

/** Punti per una mossa indovinata (stile "solitaire chess"): 3 = la mossa del maestro, poi in base a quanto perde. */
export function guessPoints(sameAsMaster, lossCp) {
  if (sameAsMaster || lossCp <= 10) return 3;            // altrettanto buona vale come quella del maestro
  if (lossCp <= 40) return 2;
  if (lossCp <= 120) return 1;
  return 0;
}

/** Valutazione a parole (punto di vista del Bianco, centipedoni o matto). */
export const EVAL_BUCKETS = ['Il Nero vince', 'Il Nero sta meglio', 'Pari', 'Il Bianco sta meglio', 'Il Bianco vince'];
export function evalBucket(s) {
  const cp = s.mate !== undefined ? (s.mate > 0 ? 10000 : -10000) : s.cp;
  if (cp >= 300) return 4; if (cp >= 80) return 3; if (cp > -80) return 2; if (cp > -300) return 1; return 0;
}

/** Mosse candidate: quante delle migliori di Stockfish hai considerato. */
export function candidatesScore(mine, top) {
  const found = top.filter(u => mine.includes(u));
  return { found: found.length, bestFound: mine.includes(top[0]), ok: mine.includes(top[0]) || found.length >= 2 };
}

/** Ricostruzione a memoria: confronto casa per casa. placed = { e4: 'wp', ... } */
export function reconstructScore(fen, placed) {
  const target = {};
  for (const p of new Chess(fen).board().flat()) if (p) target[p.square] = p.color + p.type;
  const total = Object.keys(target).length;
  let correct = 0; const missing = [], wrong = [];
  for (const [sq, pc] of Object.entries(target)) { if (placed[sq] === pc) correct++; else missing.push(sq); }
  for (const [sq, pc] of Object.entries(placed)) if (target[sq] !== pc) wrong.push(sq);
  const pct = Math.max(0, Math.round(((correct - wrong.length * 0.5) / total) * 100));
  return { correct, total, missing, wrong, pct, ok: pct >= 85 };
}

/** Cause di errore (autospiegazione) e abilità che le allena. */
export const CAUSES = [
  { id: 'threat', n: 'Non ho visto la minaccia', skill: 'threat' },
  { id: 'count', n: 'Non ho contato lo scambio', skill: 'exchange' },
  { id: 'tactic', n: 'Non ho visto la tattica', skill: 'hawk' },
  { id: 'calc', n: 'Ho calcolato male', skill: 'line' },
  { id: 'eval', n: 'Ho valutato male la posizione', skill: 'eval' },
  { id: 'rush', n: 'Ho giocato di fretta', skill: 'cands' },
];
export function topCause(causes) {
  const e = Object.entries(causes || {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  return e.length ? CAUSES.find(c => c.id === e[0][0]) : null;
}

/**
 * Schema "gemello" di un errore: che tipo di esercizio allena proprio quello che è mancato.
 * @returns {string} un tipo dei banchi (mate1, fork, pin, skewer, discovered, free, save) oppure l'abilità 'threat'
 */
export function twinOf(fen, bestUci) {
  const m = motifsOf(fen, bestUci);
  if (m.includes('mate')) return 'mate1';
  for (const k of ['fork', 'pin', 'skewer', 'discovered']) if (m.includes(k)) return k;
  const g = new Chess(fen);
  let mv; try { mv = g.move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] }); } catch { return 'threat'; }
  if (mv.captured && see(fen, bestUci).net > 0) return 'free';
  return 'threat';
}
