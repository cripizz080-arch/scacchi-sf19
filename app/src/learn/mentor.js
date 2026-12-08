// Il mio maestro: spiegazione didattica di un errore di partita, costruita solo da fatti verificabili
// (linee di Stockfish, mosse legali, attacchi sulla scacchiera). Nessuna causa psicologica: si descrive la posizione.
import { Chess } from '../../chess.js';
import { moveIdeas } from '../review/explain.js';
import { analyzeLine, TOPIC_NAMES } from './detect.js';
import { TOPIC_LESSON, CAUSE_LESSON } from './curriculum.js';

const san = (fen, u) => { try { return new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san; } catch { return u; } };
export function lineSan(fen, pv, max = 8) {
  const g = new Chess(fen), out = []; let n = g.moveNumber(), w = g.turn() === 'w';
  for (const u of (pv || []).slice(0, max)) { let m; try { m = g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { break; }
    out.push(w ? `${n}. ${m.san}` : (out.length ? m.san : `${n}… ${m.san}`)); if (!w) n++; w = !w; }
  return out.join(' ');
}
const pct = x => Math.round(x);

/** Come ragionare, per causa: i passi del controllo che avrebbe evitato l'errore. */
export const REASONING = {
  minaccia: ['Dopo ogni mossa avversaria chiediti: che cosa minaccia adesso?', 'Prima di muovere, guarda la scacchiera come se toccasse a lui: quali scacchi e catture avrebbe dopo la tua mossa?', 'Controlla che la tua mossa non lasci un pezzo indifeso o una casa del re senza difesa.'],
  tattico: ['Prima di ogni mossa cerca scacchi, catture e minacce tue.', 'Conta i pezzi avversari indifesi e quelli allineati con il re o la donna.', 'Se vedi un segnale tattico, calcola le mosse forzanti prima di quelle tranquille.'],
  calcolo: ['Calcola la variante fino a una posizione tranquilla, non fermarti alla mossa che ti piace.', 'A ogni passo cerca la risposta più fastidiosa dell’avversario, di solito forzante.', 'Alla fine valuta la posizione come se fosse sulla scacchiera.'],
  difensivo: ['In una posizione difficile cerca prima le risorse forzanti (scacchi, contrattacchi), poi la difesa più tenace.', 'Chiediti che cosa vuole l’avversario e quale tuo pezzo può impedirlo.', 'Non accelerare: in difesa conta la mossa più resistente, non la più comoda.'],
  strategico: ['Nelle posizioni tranquille scegli un piano dalla struttura pedonale.', 'Migliora il tuo pezzo peggiore e limita quello migliore dell’avversario.', 'Evita mosse che creano debolezze permanenti senza un motivo concreto.'],
  candidate: ['Elenca 2–3 candidate prima di calcolare, includendo almeno una mossa tranquilla.', 'Non giocare la prima mossa forzante che vedi: confrontala con le alternative.', 'Calcola ogni candidata una volta, fino in fondo.'],
  valutazione: ['Prima di scambiare, valuta la posizione dopo lo scambio: re, materiale, attività, struttura.', 'Chiediti a chi servono i pezzi che si cambiano.', 'Il vantaggio dinamico (iniziativa) si perde scambiando: conservalo.'],
  finale: ['Nel finale attiva il re: è un pezzo forte.', 'Conta i tempi delle corse dei pedoni prima di decidere.', 'Crea un pedone passato e spingilo; ferma quelli avversari con il re o con un pezzo davanti.'],
  apertura: ['In apertura: centro, sviluppo, arrocco. Ogni mossa deve servire a uno dei tre.', 'Non muovere due volte lo stesso pezzo senza un motivo concreto.', 'Controlla scacchi e catture dell’avversario anche nelle mosse “naturali”.'],
};
/** Principio da imparare, per causa (se il tema tattico è noto, si usa quello della lezione). */
export const PRINCIPLE = {
  minaccia: 'Ogni mossa avversaria contiene un’intenzione: scoprirla viene prima del tuo piano.',
  tattico: 'I colpi tattici nascono dai segnali: pezzi indifesi, re esposto, pezzi allineati.',
  calcolo: 'Una variante si giudica alla fine, dopo la migliore difesa dell’avversario.',
  difensivo: 'In difesa conta la mossa che resiste di più, anche se è scomoda.',
  strategico: 'Senza tattiche, decide il piano: migliora i pezzi e colpisci le debolezze.',
  candidate: 'Prima le candidate, poi il calcolo: la mossa giusta spesso non è la prima che vedi.',
  valutazione: 'Uno scambio cambia la posizione: valuta quella che resta, non quella che c’era.',
  finale: 'Nel finale contano re attivo, pedoni passati e tempi.',
  apertura: 'In apertura vince chi sviluppa più in fretta e mette il re al sicuro.',
};

/**
 * Spiegazione completa di un errore.
 * @param {{fen:string, played:string, bestPv:string[], replyPv:string[], wb:number, wa:number, cause:string, evidence?:string[], motifs?:string[], phase?:string}} e
 *   wb, wa = probabilità di vittoria (0–100, per chi ha mosso) prima e dopo la mossa giocata
 */
export function explainError(e) {
  const fen = e.fen, me = new Chess(fen).turn();
  const after = (() => { const g = new Chess(fen); try { g.move({ from: e.played.slice(0, 2), to: e.played.slice(2, 4), promotion: e.played[4] }); } catch { } return g.fen(); })();
  const best = e.bestPv?.[0], reply = e.replyPv?.[0];
  const playedSan = san(fen, e.played), bestSan = best ? san(fen, best) : null;
  // 3) perché è sbagliata: la risposta dell'avversario e cosa ottiene
  const replySan = reply ? san(after, reply) : null;
  const replyIdeas = reply ? moveIdeas(after, reply) : [];
  const drop = Math.max(0, (e.wb ?? 50) - (e.wa ?? 50));
  const why = reply ? `Dopo ${playedSan} l’avversario risponde ${replySan}${replyIdeas.length ? ` (${replyIdeas.join(' e ')})` : ''}. Le tue probabilità di vittoria stimate da Stockfish passano da ${pct(e.wb)}% a ${pct(e.wa)}%. Linea: ${lineSan(after, e.replyPv, 6)}.`
    : `La mossa peggiora la posizione: probabilità di vittoria da ${pct(e.wb)}% a ${pct(e.wa)}%.`;
  // 4) la minaccia non vista: solo se la risposta è forzante (scacco o cattura)
  let threat = null;
  if (reply) { let rm = null; try { rm = new Chess(after).move({ from: reply.slice(0, 2), to: reply.slice(2, 4), promotion: reply[4] }); } catch { }
    if (rm && (rm.captured || /[+#]/.test(rm.san))) threat = `La minaccia era ${replySan}: ${replyIdeas.join(' e ') || 'una mossa forzante'}. Prima di giocare ${playedSan} bisognava chiedersi quali scacchi e catture restavano all’avversario.`; }
  // 5) l'idea giusta: cosa fa la mossa migliore e quale schema tattico contiene la sua variante
  const bestIdeas = best ? moveIdeas(fen, best) : [];
  // lo schema tattico ha senso solo per gli errori tattici e di calcolo: una linea posizionale non è una "combinazione"
  const topics = best && ['tattico', 'calcolo'].includes(e.cause) ? analyzeLine(fen, (e.bestPv || []).slice(0, 5)).topics.filter(t => TOPIC_NAMES[t]) : [];
  const idea = best ? `${bestSan} ${bestIdeas.length ? bestIdeas.join(' e ') : 'era la mossa più forte'}${topics.length ? `. Schema: ${topics.map(t => TOPIC_NAMES[t].toLowerCase()).join(', ')}` : ''}. Linea di Stockfish: ${lineSan(fen, e.bestPv, 6)}.` : null;
  // 6–7) come ragionare e il principio
  const cause = e.cause || 'strategico';
  const reasoning = REASONING[cause] || REASONING.strategico;
  // la lezione: per gli errori tattici e di calcolo conta lo schema della linea giusta; per gli altri la causa
  const topicLesson = topics.map(t => TOPIC_LESSON[t]).find(Boolean);
  const lesson = (['tattico', 'calcolo'].includes(cause) ? topicLesson || CAUSE_LESSON[cause] : CAUSE_LESSON[cause] || topicLesson) || null;
  const principle = PRINCIPLE[cause] || PRINCIPLE.strategico;
  // 10) esercizi: tema tattico se c'è, altrimenti l'abilità collegata alla causa
  const drill = topics[0] ? { kind: 'topic', topic: topics[0] } : { kind: 'skill', skill: { minaccia: 'threat', tattico: 'motif', calcolo: 'line', difensivo: 'threat', strategico: 'eval', candidate: 'cands', valutazione: 'eval', finale: 'convert', apertura: 'opening' }[cause] || 'think' };
  return { playedSan, bestSan, bestLine: best ? lineSan(fen, e.bestPv, 8) : '', why, threat, idea, reasoning, principle, lesson, topics, drill, drop, evidence: e.evidence || [], me };
}

/**
 * Enciclopedia dei miei errori: per ogni tipo (causa + schema) quante volte, quando, e se sta migliorando
 * (meno frequente negli ultimi 30 giorni rispetto ai 30 precedenti, normalizzato per numero di partite).
 */
export function encyclopedia(errs, gamesByPeriod, now) {
  const D = 864e5, rec = now - 30 * D, prev = now - 60 * D;
  const by = {};
  for (const e of errs) {
    const keys = [`causa:${e.cause}`, ...(e.topics || []).map(t => `schema:${t}`)];
    for (const k of keys) {
      const b = by[k] ??= { key: k, n: 0, recent: 0, before: 0, last: 0, examples: [] };
      b.n++; if (e.when >= rec) b.recent++; else if (e.when >= prev) b.before++;
      b.last = Math.max(b.last, e.when || 0); if (b.examples.length < 3) b.examples.push(e);
    }
  }
  const gr = Math.max(1, gamesByPeriod?.recent || 0), gb = Math.max(1, gamesByPeriod?.before || 0);
  return Object.values(by).map(b => {
    const rr = b.recent / gr, rb = b.before / gb;
    const trend = !b.before && !b.recent ? 'fermo' : !b.before ? 'nuovo' : rr < rb * 0.7 ? 'migliora' : rr > rb * 1.3 ? 'peggiora' : 'stabile';
    return { ...b, trend, rateRecent: rr, rateBefore: rb };
  }).sort((a, b) => b.recent - a.recent || b.n - a.n);
}
