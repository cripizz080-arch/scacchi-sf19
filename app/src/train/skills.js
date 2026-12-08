// Abilità del processo di pensiero, una per esercizio:
// contare gli scambi, vedere i pezzi in presa, calcolare a mente, convertire il vantaggio. Più le lezioni dei temi.
import { Chess } from '../../chess.js';

const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 100 };
const uciOf = m => m.from + m.to + (m.promotion || '');
const opp = c => (c === 'w' ? 'b' : 'w');

/**
 * Conteggio dello scambio (SEE): materiale netto per chi cattura, se entrambi giocano al meglio e possono fermarsi.
 * @returns {{net:number, seq:string[]}} seq = tutta la catena di catture possibili sulla casa
 */
export function see(fen, uci) {
  const g = new Chess(fen);
  let m; try { m = g.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] }); } catch { return { net: 0, seq: [] }; }
  if (!m.captured) return { net: 0, seq: [m.san] };
  const sq = m.to, gains = [VAL[m.captured]], seq = [m.san];
  let onSq = VAL[m.promotion || m.piece];
  for (let i = 0; i < 32; i++) {
    const caps = g.moves({ verbose: true }).filter(x => x.to === sq && x.captured);
    if (!caps.length) break;
    caps.sort((a, b) => VAL[a.piece] - VAL[b.piece]);
    const c = caps[0];
    gains.push(onSq - gains[gains.length - 1]);
    onSq = VAL[c.promotion || c.piece];
    g.move(c); seq.push(c.san);
  }
  for (let d = gains.length - 1; d > 0; d--) gains[d - 1] = -Math.max(-gains[d - 1], gains[d]);
  return { net: gains[0], seq };
}

/** Verdetto di una cattura per chi la gioca. */
export const verdict = net => (net >= 1 ? 'win' : net === 0 ? 'equal' : 'lose');

/** Domanda "Conviene questa cattura?" da una posizione: null se non ci sono catture adatte. */
export function exchangeQuestion(fen, want, rng = Math.random) {
  const g = new Chess(fen);
  if (g.isGameOver()) return null;
  const caps = g.moves({ verbose: true }).filter(m => m.captured && !m.promotion);
  const opts = caps.map(m => ({ uci: uciOf(m), san: m.san, ...see(fen, uciOf(m)) })).filter(o => o.seq.length >= 2 || o.net !== 0);
  const pool = want ? opts.filter(o => verdict(o.net) === want) : opts;
  if (!pool.length) return null;
  const o = pool[Math.floor(rng() * pool.length)];
  return { fen, uci: o.uci, san: o.san, net: o.net, seq: o.seq, answer: verdict(o.net) };
}

function fenFor(fen, side) {
  const p = fen.split(' ');
  if (p[1] === side) return fen;
  p[1] = side; p[3] = '-';
  const f = p.join(' ');
  // la posizione è valida solo se chi non muove non è sotto scacco
  const g = new Chess(f);
  const k = g.board().flat().find(x => x && x.type === 'k' && x.color === opp(side));
  return k && g.attackers(k.square, side).length ? null : f;
}

/** Tutti i pezzi (re esclusi) che l'avversario può catturare guadagnando materiale, di entrambi i colori. */
export function hangingAll(fen) {
  const g = new Chess(fen), out = [];
  for (const p of g.board().flat()) {
    if (!p || p.type === 'k') continue;
    const f = fenFor(fen, opp(p.color)); if (!f) continue;
    const caps = new Chess(f).moves({ verbose: true }).filter(m => m.to === p.square && m.captured);
    if (caps.some(m => see(f, uciOf(m)).net > 0)) out.push(p.square);
  }
  return out.sort();
}

/** Materiale (pedone 1, pezzi leggeri 3, torre 5, donna 9) di `color` meno quello dell'avversario. */
export function materialDiff(fen, color) {
  let d = 0;
  for (const p of new Chess(fen).board().flat()) if (p && p.type !== 'k') d += (p.color === color ? 1 : -1) * VAL[p.type];
  return d;
}

/** Posizione da convertire: quella dopo la soluzione di un esercizio, se chi l'ha risolto è avanti di almeno 3 e tocca all'avversario. */
export function conversionFen(item) {
  const g = new Chess(item.fen);
  const solver = item.setup === false ? g.turn() : opp(g.turn());
  for (const u of item.moves) { try { g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }); } catch { return null; } }
  if (g.isGameOver() || g.history().length === 0) return null;
  // serve una posizione in cui tocca a chi ha risolto: si lascia rispondere l'avversario nella partita stessa
  if (materialDiff(g.fen(), solver) < 3 || g.board().flat().filter(Boolean).length < 10) return null;
  return { fen: g.fen(), me: solver };
}

/** Quale abilità allenare in questo turno della sessione (una volta ogni tre esercizi). */
export function skillPlan(skills, count) {
  if (!skills?.length || count % 3 !== 2) return null;
  return skills[Math.floor(count / 3) % skills.length];
}

/** Lezioni: la regola, un esempio da giocare e cosa ricordare. */
export const LESSONS = [
  { id: 'hanging', title: 'Pezzi in presa', rule: 'Un pezzo è in presa quando l’avversario lo può prendere guadagnando materiale: è indifeso, oppure è attaccato da un pezzo che vale meno di lui. Prima di ogni mossa guarda tutti i pezzi, tuoi e suoi.', fen: '4k3/8/8/3n4/8/8/8/3RK3 w - - 0 1', moves: ['d1d5'], after: 'Il cavallo in d5 non era difeso da nessuno: si prende gratis. Ogni volta che l’avversario muove, chiediti: ha lasciato qualcosa senza difesa?' },
  { id: 'mate1', title: 'Il matto', rule: 'Prima di ogni mossa guarda tutti i tuoi scacchi. Uno scacco è matto quando il re non può scappare, il pezzo che dà scacco non si può catturare e non ci si può mettere in mezzo.', fen: '6k1/5ppp/8/8/8/8/5PPP/R5K1 w - - 0 1', moves: ['a1a8'], after: 'Il re nero è chiuso dai suoi pedoni: la torre sull’ottava traversa dà matto. È il matto più frequente nelle partite di circolo.' },
  { id: 'count', title: 'Contare gli scambi', rule: 'Prima di catturare conta: quanti pezzi attaccano quella casa e quanti la difendono, e quanto vale ognuno. Cattura solo se alla fine della sequenza resti con più materiale.', fen: '4k3/8/2p5/3p1r2/8/4N3/8/4K3 w - - 0 1', moves: ['e3f5'], after: 'Il cavallo poteva prendere anche il pedone d5, ma è difeso dal pedone c6: avresti dato un cavallo per un pedone. La torre in f5 invece era indifesa.' },
  { id: 'threat', title: 'Cosa minaccia l’avversario?', rule: 'Dopo ogni mossa avversaria chiediti: cosa vuole fare? Quali miei pezzi attacca adesso, quali scacchi prepara? Solo dopo pensa alla tua mossa.', fen: '3r2k1/8/8/8/3N4/8/8/4K3 w - - 0 1', moves: ['d4f5'], accept: ['d4f5', 'd4b5', 'd4f3', 'd4b3', 'd4e2', 'd4c2', 'd4e6', 'd4c6', 'e1d2', 'e1e2'], after: 'La torre in d8 attaccava il cavallo indifeso: bisognava spostarlo in una casa sicura (o difenderlo). Chi non si fa questa domanda perde pezzi senza accorgersene.' },
  { id: 'fork', title: 'La forchetta', rule: 'Una forchetta è un pezzo che attacca due bersagli insieme: l’avversario può salvarne uno solo. Il cavallo è il re delle forchette: cerca le case da cui tocca il re e un pezzo pesante.', fen: 'r3k3/8/8/1N6/8/8/8/4K3 w - - 0 1', moves: ['b5c7'], after: 'Cc7+ dà scacco al re e attacca la torre in a8: il re deve muoversi e la torre è persa.' },
  { id: 'pin', title: 'L’inchiodatura', rule: 'Un pezzo è inchiodato quando non può muoversi perché scoprirebbe il re (o un pezzo più prezioso) dietro di lui. Un pezzo inchiodato è un bersaglio: attaccalo ancora.', fen: '4k3/8/2n5/8/8/8/8/4KB2 w - - 0 1', moves: ['f1b5'], after: 'L’alfiere in b5 inchioda il cavallo al re: il cavallo non può più muoversi. Ora un pedone che lo attacca lo vince.' },
  { id: 'skewer', title: 'L’infilata', rule: 'L’infilata è l’inchiodatura al contrario: attacchi il pezzo più prezioso, che deve spostarsi, e catturi quello dietro.', fen: '8/8/8/8/q2k4/8/8/4K2R w - - 0 1', moves: ['h1h4'], after: 'Th4+ dà scacco al re: quando il re si sposta, la torre prende la donna in a4.' },
  { id: 'discovered', title: 'L’attacco di scoperta', rule: 'Quando un tuo pezzo si sposta, può liberare la linea di un altro pezzo dietro di lui: due attacchi in una sola mossa. Il più forte è lo scacco di scoperta.', fen: '3k4/8/8/8/3N1q2/8/8/3RK3 w - - 0 1', moves: ['d4e6'], after: 'Ce6+ libera la colonna della torre (scacco di scoperta), dà a sua volta scacco e attacca la donna in f4: scacco doppio, il re deve muoversi e la donna cade.' },
  { id: 'backrank', title: 'Il matto sulla traversa', rule: 'Un re arroccato chiuso dietro tre pedoni non ha vie di fuga: un pezzo pesante sull’ultima traversa può dargli matto. Quando arrocchi, a volte serve un “buco” per il re (h3 o h6).', fen: '6k1/5ppp/8/8/8/8/8/3QK3 w - - 0 1', moves: ['d1d8'], after: 'Dd8 è matto: il re non può uscire perché i suoi pedoni gli tolgono le case.' },
  { id: 'mate2', title: 'Matto in 2: pensare avanti', rule: 'Con le mosse forzanti l’avversario ha poche risposte: puoi calcolare fino in fondo. Se dai scacco e lui deve catturare, cosa succede dopo?', fen: '1r4k1/5ppp/8/8/8/8/4R3/4R1K1 w - - 0 1', moves: ['e2e8', 'b8e8', 'e1e8'], after: 'Te8+ obbliga la torre nera a catturare, ma la seconda torre riprende con matto. Due torri sulla stessa colonna valgono più della somma.' },
];

/** Lezioni assegnate a ogni cintura e abilità che la cintura allena. */
export const BELT_LESSONS = { bianca: ['hanging', 'mate1', 'count', 'threat'], gialla: ['fork', 'pin', 'skewer'], arancione: ['discovered', 'backrank', 'mate2'] };
export const BELT_SKILLS = { bianca: ['threat', 'exchange', 'hawk'], gialla: ['threat', 'exchange', 'vis'], arancione: ['calc', 'threat', 'vis'], verde: ['line', 'calc', 'convert'], blu: ['line', 'threat', 'vis'], nera: ['threat', 'line', 'convert', 'vis'] };
