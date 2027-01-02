// Revisione automatica di una partita: dalle valutazioni di Stockfish 19 alla classificazione delle tue mosse.
// Modulo puro (niente interfaccia, niente motore): riceve le posizioni e le linee del motore, restituisce i fatti.
// Riusa i moduli già presenti: errorCause (causa probabile), analyzeLine (motivi tattici), struttura pedonale.
import { Chess } from '../chess.js';
import { errorCause, swing } from '../src/review/errtype.js';
import { analyzeLine } from '../src/learn/detect.js';
import { isolated, doubled, backward, mobility } from '../src/learn/structure.js';
import { winP } from './engine.js';
export { winP };

export const AN_VER = 1;
const mv = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const other = c => (c === 'w' ? 'b' : 'w');

/**
 * Posizioni di una partita da PGN (o da un oggetto chess.js già caricato), con gli orologi se il PGN li ha ({[%clk 0:03:12]}).
 * @returns {{plies:{fen:string, uci:string, san:string, after:string, clk:number|null}[], head:object, base:number|null, inc:number}|null}
 */
export function pliesOf(pgn) {
  const g = new Chess();
  try { g.loadPgn(String(pgn).trim()); } catch { return null; }
  const head = g.getHeaders ? g.getHeaders() : {};
  const hist = g.history({ verbose: true });
  if (hist.length < 2) return null;
  // orologi: uno per semimossa, nello stesso ordine delle mosse
  const clks = [...String(pgn).matchAll(/\[%clk\s+(\d+):(\d+):(\d+(?:\.\d+)?)\]/g)].map(m => +m[1] * 3600 + +m[2] * 60 + +m[3]);
  const useClk = clks.length >= hist.length - 1;
  const w = new Chess(head.FEN || undefined), plies = [];
  hist.forEach((m, k) => { const fen = w.fen(); w.move(m.san); plies.push({ fen, uci: m.from + m.to + (m.promotion || ''), san: m.san, after: w.fen(), clk: useClk ? clks[k] ?? null : null }); });
  const tc = (head.TimeControl || '').split('+');
  return { plies, head, base: +tc[0] || null, inc: +tc[1] || 0 };
}

/** Fase di gioco dalla posizione: apertura (prime 12 mosse), finale (pochi pezzi), mediogioco. */
export function phaseOf(fen, ply) {
  const pieces = fen.split(' ')[0].replace(/[^nbrqNBRQ]/g, '').length;
  if (pieces <= 6) return 'end';
  return ply < 24 ? 'open' : 'mid';
}

/** Soglie di perdita di probabilità di vittoria (le stesse della revisione già presente nell'app). */
export const LOSS = { inacc: 0.1, mist: 0.2, blun: 0.3 };
export const CLS_NAME = { best: 'Migliore', good: 'Buona', inacc: 'Imprecisione', mist: 'Errore', blun: 'Errore grave' };

/**
 * Categorie d'errore interne (indipendenti da quelle di Chess.com). Ogni errore ha una categoria e una sottocategoria.
 * Alcune voci richieste non sono osservabili da una partita (per es. l'errore di visualizzazione): si misurano negli esercizi.
 */
export const CATS = {
  tactic: { n: 'Errori tattici', subs: { hanging: 'Pezzo lasciato in presa', 'missed-fork': 'Forchetta non vista', 'missed-pin': 'Inchiodatura non vista', 'missed-skewer': 'Infilata non vista', 'missed-discovered': 'Attacco di scoperta non visto', 'missed-mate': 'Matto non visto', backrank: 'Debolezza dell’ultima traversa', 'missed-combination': 'Combinazione non vista', 'missed-material': 'Materiale vinto non preso' } },
  calc: { n: 'Errori di calcolo', subs: { 'incomplete-line': 'Variante calcolata non fino in fondo', 'wrong-candidate': 'Candidata sbagliata (mossa forzante invece di quella tranquilla)', 'bad-eval': 'Posizione finale valutata male', 'opp-resource': 'Risorsa dell’avversario non vista' } },
  strategy: { n: 'Errori strategici', subs: { structure: 'Struttura pedonale indebolita', 'pawn-break': 'Spinta di pedone sbagliata', placement: 'Pezzo piazzato male', exchange: 'Cambio sbagliato', plan: 'Piano sbagliato' } },
  defense: { n: 'Errori difensivi', subs: { 'missed-threat': 'Minaccia non vista', 'wrong-defense': 'Difesa sbagliata in posizione difficile', 'only-move': 'Unica mossa non trovata' } },
  time: { n: 'Gestione del tempo', subs: { zeitnot: 'Errore con poco tempo', hasty: 'Mossa troppo rapida in un momento critico' } },
};
export const subName = (cat, sub) => CATS[cat]?.subs?.[sub] || sub;

const TOPIC_SUB = { fork: 'missed-fork', double: 'missed-fork', 'pin-abs': 'missed-pin', 'pin-rel': 'missed-pin', skewer: 'missed-skewer', discovered: 'missed-discovered', 'disc-check': 'missed-discovered', 'double-check': 'missed-discovered', backrank: 'backrank', 'mate-n': 'missed-mate' };

/** Motivi (temi dell'app) di una linea del motore, con i casi semplici che analyzeLine non nomina. */
export function lineTopics(fen, pv) {
  if (!pv?.length) return [];
  let t = [];
  try { t = analyzeLine(fen, pv.slice(0, 5)).topics.filter(x => x !== 'combination' || pv.length > 3); } catch { t = []; }
  const g = new Chess(fen); let m; try { m = g.move(mv(pv[0])); } catch { return t; }
  if (g.isCheckmate()) return ['mate1'];
  if (!t.length && m.captured) {
    // cattura di un pezzo non difeso
    const back = new Chess(fen); if (!back.attackers(m.to, other(back.turn())).length) t.push('hanging');
  }
  return [...new Set(t)];
}

/**
 * Classifica le mosse del giocatore.
 * @param {{fen:string, uci:string, san:string, after:string, clk:number|null}[]} plies
 * @param {({s:{cp?:number, mate?:number}, pv:string[]}[])[]} ev linee del motore per ogni posizione (plies.length + 1), dal punto di vista di chi muove
 * @param {'w'|'b'} me colore del giocatore
 * @param {{base?:number|null, inc?:number}} [tc] controllo del tempo (per gli orologi)
 */
export function reviewGame(plies, ev, me, tc = {}) {
  const out = [];
  const wpOf = k => { // probabilità per chi muove nella posizione k
    const l = ev[k]?.[0]; if (!l) return 0.5;
    if (l.s?.mate === 0) return 0; // chi muove ha già subito matto
    return winP(l.s);
  };
  let prevMyClk = null;
  plies.forEach((p, k) => {
    const col = p.fen.split(' ')[1];
    if (col !== me) return;
    const before = wpOf(k), after = 1 - wpOf(k + 1), loss = Math.max(0, before - after);
    const l0 = ev[k]?.[0], l1 = ev[k]?.[1], best = l0?.pv?.[0] || null;
    const isBest = best && p.uci.slice(0, 4) === best.slice(0, 4);
    const cls = isBest ? 'best' : loss >= LOSS.blun ? 'blun' : loss >= LOSS.mist ? 'mist' : loss >= LOSS.inacc ? 'inacc' : 'good';
    const x = { k, san: p.san, uci: p.uci, best, cls, loss: +loss.toFixed(3), wb: +before.toFixed(3), ph: phaseOf(p.fen, k) };
    // tempo
    if (p.clk != null) {
      const spent = prevMyClk != null ? Math.max(0, prevMyClk - p.clk + (tc.inc || 0)) : null;
      x.t = { left: p.clk, spent };
      prevMyClk = p.clk;
    }
    const lost = before < 0.08, won = before > 0.95 && after > 0.9; // partita già decisa: gli errori contano poco
    if (lost) x.lost = true;
    // occasione tattica: la mossa migliore vinceva materiale o dava matto
    if (best && l0?.pv?.length) {
      const sw = swing(p.fen, l0.pv, col, 6);
      if ((sw.gain >= 2 || sw.mate || (l0.s?.mate > 0 && l0.s.mate <= 4)) && !won) {
        const alt2 = l1 ? winP(l1.s) : 0;
        if (before - alt2 >= 0.12 || !l1) { // vinceva solo la mossa giusta (o quasi)
          x.opp = { topics: lineTopics(p.fen, l0.pv), taken: isBest || loss < 0.08 };
          if (!x.opp.taken) { x.fen = p.fen; x.pv = l0.pv.slice(0, 8); }
        }
      }
      // unica mossa difensiva: solo una mossa tiene e non vince materiale
      if (!x.opp && l1 && before - winP(l1.s) >= 0.2 && before >= 0.2 && sw.gain < 2 && !sw.mate) {
        x.only = { taken: isBest || loss < 0.08 };
        if (!x.only.taken) { x.fen = p.fen; x.pv = l0.pv.slice(0, 8); }
      }
    }
    // errore: causa e categoria
    if ((cls === 'mist' || cls === 'blun') && !lost && !won) {
      const l2 = ev[k + 1]?.[0];
      const o = { fen: p.fen, played: p.uci, bestPv: l0?.pv || [], replyPv: l2?.pv || [], bestMate: l0?.s?.mate > 0, replyMate: l2?.s?.mate > 0,
        bestMateIn: l0?.s?.mate > 0 ? l0.s.mate : null, replyMateIn: l2?.s?.mate > 0 ? l2.s.mate : null, phase: x.ph, wb: before * 100 };
      let c; try { c = errorCause(o); } catch { c = { cause: 'strategico', code: 'positional', evidence: [], motifs: [] }; }
      x.err = classifyError(p, o, c, x);
      x.fen = p.fen; x.pv = (l0?.pv || []).slice(0, 8); x.reply = (l2?.pv || []).slice(0, 6);
      // seconda mossa quasi equivalente: accettata anche lei negli esercizi
      if (l1?.pv?.[0] && before - winP(l1.s) <= 0.03) x.alt = l1.pv[0];
    }
    out.push(x);
  });
  return out;
}

/** Categoria e sottocategoria di un errore, con gli indizi. */
export function classifyError(p, o, c, x) {
  const ev = [...(c.evidence || [])];
  let cat, sub, topics = [];
  const code = c.code;
  if (code === 'hangs') { cat = 'tactic'; sub = 'hanging'; }
  else if (code === 'allowsMate' || code === 'allowsMateLine' || code === 'allowsTactic') {
    topics = lineTopics(p.after, o.replyPv);
    if (topics.includes('backrank')) { cat = 'tactic'; sub = 'backrank'; }
    else if (c.cause === 'minaccia') { cat = 'defense'; sub = 'missed-threat'; }
    else { cat = 'calc'; sub = 'opp-resource'; }
    if (topics.length) ev.push('l’avversario aveva: ' + topics.join(', '));
  } else if (code === 'missedMate' || code === 'missedTactic' || code === 'missedMaterial') {
    topics = lineTopics(p.fen, o.bestPv);
    if (c.cause === 'calcolo') { cat = 'calc'; sub = 'incomplete-line'; }
    else {
      cat = 'tactic';
      const t = topics.find(t => TOPIC_SUB[t]);
      sub = code === 'missedMate' ? 'missed-mate' : t ? TOPIC_SUB[t] : topics.length ? 'missed-combination' : 'missed-material';
    }
  } else if (c.cause === 'candidate') { cat = 'calc'; sub = 'wrong-candidate'; }
  else if (c.cause === 'valutazione') { cat = 'strategy'; sub = 'exchange'; }
  else if (c.cause === 'difensivo') { cat = 'defense'; sub = x.only ? 'only-move' : 'wrong-defense'; }
  else { cat = 'strategy'; sub = strategicSub(p, o); }
  if (x.only && !x.only.taken && cat !== 'tactic') { cat = 'defense'; sub = 'only-move'; }
  // tempo: solo se il PGN ha gli orologi
  let time = null;
  if (x.t) {
    if (x.t.left != null && x.t.left < 30) time = 'zeitnot';
    else if (x.t.spent != null && x.t.spent < 3 && (x.opp || x.only || cat === 'defense' || cat === 'tactic')) time = 'hasty';
  }
  return { cat, sub, cause: c.cause, code, topics, evidence: ev, time };
}

/** Sottocategoria di un errore senza tattica: struttura, spinta, pezzo, piano. */
export function strategicSub(p, o) {
  const me = p.fen.split(' ')[1], g = new Chess(p.fen); let m; try { m = g.move(mv(p.uci)); } catch { return 'plan'; }
  if (m.piece === 'p' && !m.captured) {
    const worse = ['isolated', 'doubled', 'backward'].some(f => {
      const fn = { isolated, doubled, backward }[f];
      try { return fn(p.after, me).length > fn(p.fen, me).length; } catch { return false; }
    });
    return worse ? 'structure' : 'pawn-break';
  }
  if (m.captured) return 'exchange';
  // pezzo meno attivo della migliore alternativa
  const bestU = o.bestPv?.[0];
  if (bestU) {
    try {
      const gb = new Chess(p.fen); gb.move(mv(bestU));
      const mobMine = mobility(p.after, me), mobBest = mobility(gb.fen(), me);
      const tot = a => (a || []).reduce((s, x) => s + x.n, 0);
      if (tot(mobMine) + 3 <= tot(mobBest)) return 'placement';
    } catch { }
  }
  return 'plan';
}

/** Riassunto compatto di una revisione (per l'archivio). */
export function summarize(moves) {
  const acc = moves.map(x => Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * x.loss * 100) - 3.1669)));
  const cnt = { inacc: 0, mist: 0, blun: 0 };
  for (const x of moves) if (cnt[x.cls] != null) cnt[x.cls]++;
  return { acc: acc.length ? +(acc.reduce((a, b) => a + b, 0) / acc.length).toFixed(1) : null, cnt, n: moves.length };
}

/**
 * Partite da uno o più PGN incollati insieme (l'archivio scarta poi i doppioni per id).
 * @param {string} text
 * @param {'w'|'b'} me colore del giocatore nelle partite incollate
 */
export function gamesFromPgn(text, me, tc = 'pgn', now = Date.now()) {
  const parts = String(text).split(/\n\s*\n(?=\[Event )/).map(x => x.trim()).filter(Boolean);
  const out = [];
  for (const pgn of parts) {
    const P = pliesOf(pgn); if (!P) continue;
    const moves = P.plies.map(x => x.uci).join('');
    const id = 'pgn:' + hash(moves + (P.head.White || '') + (P.head.Black || '') + (P.head.Date || ''));
    if (out.some(g => g.id === id)) continue;
    const res = P.head.Result === '1-0' ? 'w' : P.head.Result === '0-1' ? 'b' : P.head.Result === '1/2-1/2' ? 'd' : null;
    const my = me || 'w';
    const d = P.head.Date && /^\d{4}\.\d{2}\.\d{2}$/.test(P.head.Date) ? Date.parse(P.head.Date.replace(/\./g, '-')) : now;
    out.push({ id, src: 'pgn', url: P.head.Link || null, end: d, tc, tcs: P.head.TimeControl || '', rated: true, me: my,
      res: res === 'd' ? 'D' : res ? (res === my ? 'W' : 'L') : 'D', how: null, myRating: +(my === 'w' ? P.head.WhiteElo : P.head.BlackElo) || null,
      opp: { name: (my === 'w' ? P.head.Black : P.head.White) || '?', rating: +(my === 'w' ? P.head.BlackElo : P.head.WhiteElo) || null }, eco: P.head.ECO || null, pgn, an: null });
  }
  return out;
}
export function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0).toString(36); }
