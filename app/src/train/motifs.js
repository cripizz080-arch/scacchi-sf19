// Riconoscimento dei motivi tattici di una mossa: forchetta, inchiodatura, infilata, attacco di scoperta,
// scacco doppio, matto sulla traversa. Serve a classificare i puzzle e a costruire il percorso a cinture.
import { Chess } from '../../chess.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const DIRS = { b: [[1, 1], [1, -1], [-1, 1], [-1, -1]], r: [[1, 0], [-1, 0], [0, 1], [0, -1]] };
DIRS.q = [...DIRS.b, ...DIRS.r];
const sq = (f, r) => 'abcdefgh'[f] + (r + 1);
const fr = s => [s.charCodeAt(0) - 97, +s[1] - 1];

/** Linee (inchiodature e infilate) create dai pezzi lunghi di `color`: [{attacker, front, back, kind}] */
function lines(g, color) {
  const out = [], opp = color === 'w' ? 'b' : 'w';
  for (const p of g.board().flat()) {
    if (!p || p.color !== color || !DIRS[p.type]) continue;
    const [f0, r0] = fr(p.square);
    for (const [df, dr] of DIRS[p.type]) {
      let f = f0 + df, r = r0 + dr, front = null;
      while (f >= 0 && f < 8 && r >= 0 && r < 8) {
        const x = g.get(sq(f, r));
        if (x) {
          if (x.color !== opp) break;
          if (!front) front = { ...x, square: sq(f, r) };
          else {
            const kind = VAL[front.type] < VAL[x.type] ? 'pin' : VAL[front.type] > VAL[x.type] && front.type !== 'p' ? 'skewer' : null;
            if (kind && VAL[x.type] >= 3) out.push({ attacker: p.square, front: front.square, back: sq(f, r), kind });
            break;
          }
        }
        f += df; r += dr;
      }
    }
  }
  return out;
}
const key = l => l.attacker + l.front + l.back + l.kind;

/** Bersagli di valore (re compreso) attaccati da un pezzo in una casa. */
function targetsFrom(g, from, color) {
  const opp = color === 'w' ? 'b' : 'w';
  return g.board().flat().filter(x => x && x.color === opp && (x.type === 'k' || VAL[x.type] >= 3) && g.attackers(x.square, color).includes(from)).map(x => x.square);
}

/**
 * Motivi tattici della mossa `uci` nella posizione `fen`.
 * @returns {string[]} fra: fork, pin, skewer, discovered, doubleCheck, backrank, mate
 */
export function motifsOf(fen, uci) {
  const g = new Chess(fen), me = g.turn(), opp = me === 'w' ? 'b' : 'w';
  const before = new Set(lines(g, me).map(key));
  const attacksBefore = new Map();
  for (const p of g.board().flat()) if (p && p.color === me && DIRS[p.type]) attacksBefore.set(p.square, new Set(targetsFrom(g, p.square, me)));
  let mv; try { mv = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return []; }
  const out = [];
  if (g.isCheckmate()) {
    out.push('mate');
    const k = g.board().flat().find(x => x && x.type === 'k' && x.color === opp);
    const home = opp === 'w' ? '1' : '8';
    if (k && k.square[1] === home && (mv.piece === 'r' || mv.piece === 'q') && mv.to[1] === home) out.push('backrank');
  }
  // forchetta: il pezzo mosso attacca due bersagli di valore
  const t = targetsFrom(g, mv.to, me).filter(s => { const x = g.get(s); return x.type === 'k' || VAL[x.type] > VAL[mv.piece] || !g.attackers(s, opp).length; });
  if (t.length >= 2) out.push('fork');
  // inchiodature e infilate nuove
  for (const l of lines(g, me)) if (!before.has(key(l)) && !out.includes(l.kind)) out.push(l.kind);
  // attacco di scoperta: un altro pezzo lungo ora attacca un bersaglio che prima non vedeva
  for (const [from, prev] of attacksBefore) {
    if (from === mv.from) continue;
    if (targetsFrom(g, from, me).some(s => !prev.has(s))) { out.push('discovered'); break; }
  }
  // scacco doppio
  if (g.inCheck()) {
    const k = g.board().flat().find(x => x && x.type === 'k' && x.color === opp);
    if (k && g.attackers(k.square, me).length >= 2) out.push('doubleCheck');
  }
  return out;
}

/** Nomi italiani dei temi. */
export const THEME_NAMES = {
  mate1: 'Matto in 1', hanging: 'Pezzo indifeso', defend: 'Difesa dei pezzi', fork: 'Forchetta', pin: 'Inchiodatura',
  skewer: 'Infilata', discovered: 'Attacco di scoperta', doubleCheck: 'Scacco doppio', backrank: 'Matto sulla traversa',
  mate2: 'Matto in 2', mate: 'Matto', check: 'Scacco', long: 'Combinazione lunga', own: 'Tuoi errori',
};
