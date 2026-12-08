// Fine partita secondo il regolamento FIDE.
// Funzioni pure: ricevono un'istanza chess.js (con la sua cronologia) e non toccano l'interfaccia.

/** @typedef {{over:false}|{over:true,result:'1-0'|'0-1'|'1/2-1/2',reason:string,winner?:'w'|'b'}} Status */

/** Conta i pezzi di un colore. */
export function pieces(chess, color) {
  const n = { p: 0, n: 0, b: 0, r: 0, q: 0 };
  for (const row of chess.board()) for (const sq of row) if (sq && sq.color === color && sq.type !== 'k') n[sq.type]++;
  return n;
}

/**
 * Può `color` dare matto con una qualsiasi sequenza di mosse legali?
 * Serve per il tempo scaduto: se chi vince sul tempo non può dare matto, la partita è patta (art. 6.9).
 * Approssimazione standard (come Lichess): re + un solo pezzo minore non matta contro il re solo,
 * ma può mattare se l'avversario ha altro materiale che gli blocca il re.
 */
export function canMate(chess, color) {
  const me = pieces(chess, color);
  const opp = pieces(chess, color === 'w' ? 'b' : 'w');
  if (me.p || me.r || me.q) return true;
  const minors = me.n + me.b;
  if (minors >= 2) return true;
  if (minors === 1) return opp.p + opp.n + opp.b + opp.r + opp.q > 0;
  return false;
}

const draw = reason => ({ over: true, result: '1/2-1/2', reason });
const win = (winner, reason) => ({ over: true, result: winner === 'w' ? '1-0' : '0-1', reason, winner });

/**
 * @param {import('../../chess.js').Chess} chess
 * @param {{flag?:'w'|'b', resign?:'w'|'b', agreed?:boolean}} [ev] evento esterno alla scacchiera
 * @returns {Status}
 */
export function gameStatus(chess, ev = {}) {
  if (ev.resign) return win(ev.resign === 'w' ? 'b' : 'w', 'Abbandono');
  if (ev.agreed) return draw('Patta d’accordo');
  if (ev.flag) {
    const winner = ev.flag === 'w' ? 'b' : 'w';
    return canMate(chess, winner) ? win(winner, 'Tempo scaduto') : draw('Tempo scaduto, ma l’avversario non può dare matto');
  }
  if (chess.isCheckmate()) return win(chess.turn() === 'w' ? 'b' : 'w', 'Scacco matto');
  if (chess.isStalemate()) return draw('Stallo');
  if (chess.isInsufficientMaterial()) return draw('Materiale insufficiente');
  if (chess.isThreefoldRepetition()) return draw('Triplice ripetizione');
  if (chess.isDrawByFiftyMoves()) return draw('Regola delle 50 mosse');
  return { over: false };
}
