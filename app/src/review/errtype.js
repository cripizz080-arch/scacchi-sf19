// Errore di calcolo o errore di strategia?
// Calcolo (tattica): nelle prossime mosse c'è un matto o materiale che cambia di mano, cioè qualcosa che si poteva calcolare.
// Strategia (posizione): nessuna tattica immediata, la mossa è peggiore per struttura, attività dei pezzi, piano o sicurezza del re.
import { Chess } from '../../chess.js';
import { safetyCheck } from '../train/safety.js';
import { motifsOf } from '../train/motifs.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export function materialFor(fen, color) {
  let d = 0; for (const p of new Chess(fen).board().flat()) if (p) d += (p.color === color ? 1 : -1) * VAL[p.type];
  return d;
}

/** Variazione di materiale per `color` giocando `pv` per al massimo `plies` semimosse: si guarda la fine (minimo/massimo delle ultime due). */
export function swing(fen, pv, color, plies = 6) {
  const g = new Chess(fen), base = materialFor(fen, color), seq = [];
  let mate = false;
  for (const u of (pv || []).slice(0, plies)) {
    try { g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    seq.push(materialFor(g.fen(), color) - base);
    if (g.isCheckmate()) { mate = true; break; }
  }
  // se la linea finisce prima del limite si guarda la posizione finale, altrimenti le ultime due (uno scambio a metà non conta)
  const tail = (pv || []).length < plies ? seq.slice(-1) : seq.slice(-2);
  return { gain: tail.length ? Math.min(...tail) : 0, loss: tail.length ? Math.max(...tail) : 0, mate };
}

/**
 * @param {{fen:string, played:string, bestPv:string[], replyPv?:string[], bestMate?:boolean, replyMate?:boolean}} o
 *   bestPv = linea migliore dalla posizione prima della mossa; replyPv = linea migliore dell'avversario dopo la mossa giocata
 * @returns {{kind:'calc'|'strategy', code:string, motifs:string[], safety:string[]}}
 */
export function errorKind(o) {
  const g = new Chess(o.fen), me = g.turn();
  const best = o.bestPv?.[0];
  const motifs = best ? motifsOf(o.fen, best) : [];
  const safety = safetyCheck(o.fen, o.played).map(x => x.type);
  const out = code => ({ kind: code === 'positional' ? 'strategy' : 'calc', code, motifs, safety });
  if (safety.includes('allowsMate')) return out('allowsMate');
  if (o.replyMate) return out('allowsMateLine');
  if (o.bestMate) return out('missedMate');
  if (safety.includes('hangs')) return out('hangs');
  let after; try { const x = new Chess(o.fen); x.move({ from: o.played.slice(0, 2), to: o.played.slice(2, 4), promotion: o.played[4] }); after = x.fen(); } catch { return out('positional'); }
  const capNow = materialFor(after, me) - materialFor(o.fen, me);
  const rs = swing(after, o.replyPv, me);
  if (capNow + rs.loss <= -2 || capNow + rs.gain <= -2) return out('allowsTactic');
  const bs = swing(o.fen, o.bestPv, me);
  if (bs.mate || bs.gain >= 2) return out(motifs.length ? 'missedTactic' : 'missedMaterial');
  if (safety.includes('missedFree')) return out('missedMaterial');
  return out('positional');
}

/** Spiegazione a parole del tipo di errore. */
export const ERR_TEXT = {
  allowsMate: 'Errore di calcolo: la mossa lascia un matto in una mossa.',
  allowsMateLine: 'Errore di calcolo: dopo questa mossa l’avversario ha un matto forzato.',
  missedMate: 'Errore di calcolo: c’era un matto forzato da trovare.',
  hangs: 'Errore di calcolo: la mossa lascia un pezzo in presa.',
  allowsTactic: 'Errore di calcolo: la mossa permette all’avversario una tattica che vince materiale.',
  missedTactic: 'Errore di calcolo: c’era una tattica che vinceva materiale.',
  missedMaterial: 'Errore di calcolo: c’era materiale da vincere con una sequenza di mosse.',
  positional: 'Errore di strategia: nessuna tattica immediata, la tua mossa peggiora la posizione (pezzi meno attivi, struttura, re o piano sbagliato).',
};

/**
 * Causa probabile di un errore di partita, fra nove categorie, con gli indizi che la giustificano.
 * È una stima dagli indizi della posizione, non una certezza sul perché hai sbagliato.
 * @param {object} o come errorKind, più phase ('open'|'mid'|'end') e wb (probabilità di vittoria prima della mossa, 0–100, per chi muove)
 */
export function errorCause(o, k = errorKind(o)) {
  const ev = [];
  const g = new Chess(o.fen); let pm = null; try { pm = g.move({ from: o.played.slice(0, 2), to: o.played.slice(2, 4), promotion: o.played[4] }); } catch { }
  const forcing = m => m && (m.captured || /[+#]/.test(m.san));
  let bm = null; if (o.bestPv?.[0]) { try { bm = new Chess(o.fen).move({ from: o.bestPv[0].slice(0, 2), to: o.bestPv[0].slice(2, 4), promotion: o.bestPv[0][4] }); } catch { } }
  let rm = null; if (pm && o.replyPv?.[0]) { try { rm = new Chess(g.fen()).move({ from: o.replyPv[0].slice(0, 2), to: o.replyPv[0].slice(2, 4), promotion: o.replyPv[0][4] }); } catch { } }
  const r = (cause, ...e) => ({ cause, evidence: [...ev, ...e], kind: k.kind, code: k.code, motifs: k.motifs });
  if (k.code === 'allowsMate' || k.code === 'hangs') return r('minaccia', 'la risposta dell’avversario vince subito: era visibile con un controllo di sicurezza');
  if (k.code === 'allowsMateLine') return o.replyMateIn && o.replyMateIn <= 2 ? r('minaccia', 'l’avversario ha un matto in poche mosse') : r('calcolo', 'il matto dell’avversario arriva dopo una sequenza di più mosse');
  if (k.code === 'allowsTactic') {
    if (rm && (rm.captured || /[+#]/.test(rm.san))) return r('minaccia', `l’avversario risponde subito con una mossa forzante (${rm.san})`);
    return r('calcolo', 'il materiale si perde solo dopo alcune mosse: serviva calcolare più a fondo');
  }
  if (k.code === 'missedMate') return o.bestMateIn && o.bestMateIn > 2 ? r('calcolo', `c’era un matto in ${o.bestMateIn}`) : r('tattico', 'c’era un matto in poche mosse');
  if (k.code === 'missedTactic' || k.code === 'missedMaterial') {
    const short = swing(o.fen, (o.bestPv || []).slice(0, 4), new Chess(o.fen).turn(), 4);
    return short.gain >= 2 || short.mate ? r('tattico', `la mossa migliore vinceva materiale subito${k.motifs.length ? ' (' + k.motifs.join(', ') + ')' : ''}`) : r('calcolo', 'il guadagno arrivava solo in fondo a una variante');
  }
  // nessuna tattica: errore di posizione
  if ((o.wb ?? 50) < 35) return r('difensivo', 'eri già in difficoltà e c’era una difesa più tenace');
  if (o.phase === 'open') return r('apertura', 'errore nelle prime mosse, senza tattica');
  if (o.phase === 'end') return r('finale', 'errore nel finale, senza tattica');
  if (pm && forcing(pm) && bm && !forcing(bm)) {
    if (pm.captured && !/[+#]/.test(pm.san)) return r('valutazione', `hai scambiato (${pm.san}) ma la posizione dopo lo scambio è peggiore: la migliore era una mossa tranquilla`);
    return r('candidate', `hai scelto una mossa forzante (${pm.san}) quando la migliore era tranquilla (${bm.san}): conviene sempre confrontare più candidate`);
  }
  return r('strategico', 'nessuna tattica nelle prossime mosse: piano, struttura o attività dei pezzi');
}
export const CAUSE_NAMES = {
  tattico: 'Errore tattico', calcolo: 'Errore di calcolo', minaccia: 'Minaccia non vista', difensivo: 'Errore difensivo', strategico: 'Errore strategico',
  candidate: 'Scelta delle candidate', valutazione: 'Valutazione sbagliata', finale: 'Errore di finale', apertura: 'Errore di apertura',
};
