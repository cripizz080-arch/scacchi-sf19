// Logica dell'allenamento: verifica delle mosse nei puzzle, punteggio, scelta del prossimo puzzle.
// Funzioni pure, nessun motore: i puzzle portano già la loro soluzione.
import { Chess } from '../../chess.js';

/**
 * @typedef {{id?:string, fen:string, moves:string[], rating:number, themes?:string[], setup?:boolean, accept?:string[]}} Puzzle
 * moves[0] è la mossa dell'avversario che crea il puzzle (se setup !== false); poi si alternano risolutore e avversario.
 */

export const puzzleId = p => p.id || (p.fen.split(' ').slice(0, 4).join('_') + '_' + p.moves.join(''));

/**
 * Giudica la mossa del risolutore.
 * @param {string} fen posizione in cui muove il risolutore
 * @param {string} expected mossa della soluzione (uci)
 * @param {string} played mossa giocata (uci)
 * @param {string[]} [accept] altre mosse accettate (es. dalle linee del motore)
 * @returns {'correct'|'wrong'} un matto diverso dalla soluzione vale come corretto
 */
export function judge(fen, expected, played, accept = []) {
  if (played === expected || accept.includes(played)) return 'correct';
  const g = new Chess(fen);
  try { g.move({ from: played.slice(0, 2), to: played.slice(2, 4), promotion: played[4] }); } catch { return 'wrong'; }
  return g.isCheckmate() ? 'correct' : 'wrong';
}

/** Aggiornamento Elo del giocatore dopo un puzzle (K più alto all'inizio, per arrivare presto al livello giusto). */
export function updateRating(r, puzzleRating, solved, played = 0) {
  const K = played < 20 ? 40 : 20;
  const exp = 1 / (1 + 10 ** ((puzzleRating - r) / 400));
  return Math.round(Math.max(400, Math.min(3000, r + K * ((solved ? 1 : 0) - exp))));
}

/**
 * Sceglie il prossimo puzzle vicino al punteggio, evitando quelli già visti.
 * @param {Puzzle[]} list @param {number} rating @param {Set<string>} seen @param {() => number} [rng]
 */
export function pickPuzzle(list, rating, seen, rng = Math.random) {
  const fresh = list.filter(p => !seen.has(puzzleId(p)));
  const pool = fresh.length ? fresh : list;
  for (const w of [100, 200, 350, 600, 5000]) {
    const near = pool.filter(p => Math.abs(p.rating - rating) <= w);
    if (near.length) return near[Math.floor(rng() * near.length)];
  }
  return pool[0];
}

/** Colore di chi risolve. */
export const solverColor = p => {
  const t = p.fen.split(' ')[1];
  return p.setup === false ? t : (t === 'w' ? 'b' : 'w');
};

/** Una casa a caso diversa dalla precedente (allenamento coordinate). */
export function randomSquare(rng = Math.random, prev = null) {
  let s;
  do s = 'abcdefgh'[Math.floor(rng() * 8)] + (1 + Math.floor(rng() * 8)); while (s === prev);
  return s;
}

/** Esercizi di finale contro Stockfish alla massima forza. */
export const ENDGAMES = [
  { id: 'kq', n: 'Matto con donna e re', fen: '8/8/8/4k3/8/8/8/4K2Q w - - 0 1', goal: 'win', tip: 'Restringi il re nemico con la donna a mossa di cavallo, poi avvicina il tuo re. Attento allo stallo.' },
  { id: 'kr', n: 'Matto con torre e re', fen: '8/8/8/4k3/8/8/8/R3K3 w - - 0 1', goal: 'win', tip: 'Usa la torre per tagliare il re nemico e il tuo re per spingerlo verso il bordo.' },
  { id: 'kp', n: 'Re e pedone: vinci', fen: '4k3/8/4K3/4P3/8/8/8/8 w - - 0 1', goal: 'win', tip: 'Il re davanti al pedone, sulla sesta traversa, vince sempre: conquista l’opposizione.' },
  { id: 'kpd', n: 'Re e pedone: pareggia', fen: '8/8/4k3/8/4PK2/8/8/8 b - - 0 1', goal: 'draw', tip: 'Prendi l’opposizione: metti il re di fronte a quello avversario, con una casa in mezzo, e resta davanti al pedone.' },
  { id: 'lucena', n: 'Lucena: torre e pedone', fen: '1K1k4/1P6/8/8/8/8/r7/2R5 w - - 0 1', goal: 'win', tip: 'Costruisci il “ponte”: porta la torre sulla quarta traversa per ripararti dagli scacchi.' },
];
