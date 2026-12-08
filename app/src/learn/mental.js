// Scacchiera mentale: esercizi senza vedere la scacchiera, con difficoltà crescente.
// - "Chi attacca questa casa?": la posizione si vede per pochi secondi, poi si tocca a memoria su una scacchiera vuota.
// - "Posizione a parole": pochi pezzi descritti a parole, domande sugli scacchi possibili e sugli attacchi.
import { Chess } from '../../chess.js';

const NAMES = { k: 'Re', q: 'Donna', r: 'Torre', b: 'Alfiere', n: 'Cavallo', p: 'Pedone' };
const ORDER = 'kqrbnp';

/** Posizione descritta a parole: "Bianco: Re g1, Torre e1 · Nero: Re g8, …". */
export function describe(fen) {
  const g = new Chess(fen), by = { w: [], b: [] };
  for (const p of g.board().flat()) if (p) by[p.color].push(p);
  const fmt = a => a.sort((x, y) => ORDER.indexOf(x.type) - ORDER.indexOf(y.type) || x.square.localeCompare(y.square)).map(p => `${NAMES[p.type]} ${p.square}`).join(', ');
  return `Bianco: ${fmt(by.w)} · Nero: ${fmt(by.b)} · Tocca al ${g.turn() === 'w' ? 'Bianco' : 'Nero'}`;
}

/** Posizione ridotta legale: i due re più `n` pezzi presi da una posizione reale (niente scacco a chi non muove). */
export function miniPosition(fen, n, rnd = Math.random) {
  const g = new Chess(fen), all = g.board().flat().filter(Boolean);
  const kings = all.filter(p => p.type === 'k'), rest = all.filter(p => p.type !== 'k');
  for (let tries = 0; tries < 40; tries++) {
    const pick = rest.slice().sort(() => rnd() - 0.5).slice(0, n);
    const t = new Chess(); t.clear();
    for (const p of [...kings, ...pick]) t.put({ type: p.type, color: p.color }, p.square);
    const f = t.fen().split(' '); f[1] = g.turn(); f[2] = '-'; f[3] = '-';
    let x; try { x = new Chess(f.join(' ')); } catch { continue; }
    const opp = x.turn() === 'w' ? 'b' : 'w', k = x.board().flat().find(p => p && p.type === 'k' && p.color === opp);
    if (k && x.attackers(k.square, x.turn()).length) continue;          // chi non muove non può essere sotto scacco
    if (x.isGameOver()) continue;
    return x.fen();
  }
  return null;
}

/** Domanda: quali pezzi di un colore attaccano una casa (da 1 a 3 attaccanti). */
export function attackersQuestion(fen, rnd = Math.random) {
  const g = new Chess(fen), cands = [];
  for (const c of ['w', 'b']) for (let f = 0; f < 8; f++) for (let r = 1; r <= 8; r++) {
    const sq = 'abcdefgh'[f] + r; const a = g.attackers(sq, c);
    if (a.length >= 1 && a.length <= 3) cands.push({ sq, color: c, answer: [...a].sort() });
  }
  if (!cands.length) return null;
  const many = cands.filter(x => x.answer.length >= 2), pool = many.length && rnd() < 0.7 ? many : cands;
  return pool[Math.floor(rnd() * pool.length)];
}

/** Domanda sì/no: chi muove ha uno scacco? Quanti? */
export function checksQuestion(fen) {
  const g = new Chess(fen), checks = g.moves({ verbose: true }).filter(m => /[+#]/.test(m.san));
  return { yes: checks.length > 0, checks: checks.map(m => m.san) };
}

/** Livelli: pezzi nella posizione a parole e secondi di memorizzazione per "chi attacca". */
export const MENTAL_LEVELS = [
  { pieces: 2, memo: 8000 }, { pieces: 3, memo: 7000 }, { pieces: 4, memo: 6000 }, { pieces: 5, memo: 5000 },
  { pieces: 6, memo: 5000 }, { pieces: 8, memo: 4000 }, { pieces: 10, memo: 4000 },
];
export const nextMental = (lvl, ok) => Math.max(0, Math.min(MENTAL_LEVELS.length - 1, (lvl || 0) + (ok ? 1 : -1)));
