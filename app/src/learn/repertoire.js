// Repertorio personale: un albero di varianti con annotazioni, modificabile.
// Studio mossa per mossa, allenamento a memoria (l'app gioca le risposte dell'avversario fra quelle salvate),
// ripasso con ripetizione dilazionata per ogni posizione in cui tocca a te.
import { Chess } from '../../chess.js';

/** Nodo: { san, uci, note, children: [] }. La radice ha san = null. */
export function emptyTree() { return { san: null, uci: null, note: '', children: [] }; }

/** Aggiunge una variante (mosse in SAN) con note facoltative per indice di mossa. Ritorna false se una mossa è illegale. */
export function addLine(tree, sans, notes = {}, startFen) {
  const g = startFen ? new Chess(startFen) : new Chess();
  let node = tree;
  for (let i = 0; i < sans.length; i++) {
    let m; try { m = g.move(sans[i]); } catch { return false; }
    const uci = m.from + m.to + (m.promotion || '');
    let ch = node.children.find(c => c.uci === uci);
    if (!ch) { ch = { san: m.san, uci, note: '', children: [] }; node.children.push(ch); }
    if (notes[i]) ch.note = notes[i];
    node = ch;
  }
  return true;
}
/** Nodo raggiunto da un percorso di mosse UCI (null se non esiste). */
export function nodeAt(tree, path) {
  let n = tree;
  for (const u of path) { n = n.children.find(c => c.uci === u); if (!n) return null; }
  return n;
}
export function removeAt(tree, path) {
  if (!path.length) return false;
  const parent = nodeAt(tree, path.slice(0, -1)); if (!parent) return false;
  const i = parent.children.findIndex(c => c.uci === path[path.length - 1]); if (i < 0) return false;
  parent.children.splice(i, 1); return true;
}
export function fenAt(path, startFen) {
  const g = startFen ? new Chess(startFen) : new Chess();
  for (const u of path) g.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  return g.fen();
}
/** Tutte le varianti complete (dalla radice a ogni foglia), come percorsi UCI. */
export function leaves(tree, path = []) {
  if (!tree.children.length) return path.length ? [path] : [];
  return tree.children.flatMap(c => leaves(c, [...path, c.uci]));
}
/**
 * Posizioni da allenare: quelle in cui tocca a te, con la tua mossa di repertorio.
 * @returns {{path:string[], expect:string, san:string, note:string}[]}
 */
export function drillPositions(tree, color, startFen) {
  // una sola scacchiera, mossa avanti e indietro (prima si rigiocava la variante da capo per ogni nodo)
  const out = [], g = startFen ? new Chess(startFen) : new Chess();
  const walk = (n, path) => {
    if (g.turn() === color && n.children.length) { const c = n.children[0]; out.push({ path, expect: c.uci, san: c.san, note: c.note, alts: n.children.slice(1).map(x => x.uci) }); }
    for (const c of n.children) { try { g.move({ from: c.uci.slice(0, 2), to: c.uci.slice(2, 4), promotion: c.uci[4] }); } catch { continue; } walk(c, [...path, c.uci]); g.undo(); }
  };
  walk(tree, []);
  return out;
}
/** Giudizio di una mossa in allenamento: giusta, alternativa del tuo repertorio, oppure fuori repertorio. */
export function judgeRepMove(tree, path, uci) {
  const n = nodeAt(tree, path); if (!n || !n.children.length) return { kind: 'end' };
  if (n.children[0].uci === uci) return { kind: 'main', node: n.children[0] };
  const alt = n.children.find(c => c.uci === uci); if (alt) return { kind: 'alt', node: alt, main: n.children[0] };
  return { kind: 'out', main: n.children[0] };
}
/** Risposta dell'avversario: fra quelle salvate, preferendo le varianti meno allenate. */
export function opponentReply(n, seenCount = () => 0, rnd = Math.random) {
  if (!n.children.length) return null;
  const w = n.children.map(c => 1 / (1 + seenCount(c)));
  let x = rnd() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { x -= w[i]; if (x <= 0) return n.children[i]; }
  return n.children[n.children.length - 1];
}
export const countNodes = t => 1 + t.children.reduce((a, c) => a + countNodes(c), 0) - (t.san === null ? 1 : 0);

/* ---- Repertorio iniziale: Caro-Kann per il Nero ---- */
const CK = [
  { name: 'Avanzata, sistema Short', moves: 'e4 c6 d4 d5 e5 Bf5 Nf3 e6 Be2 c5 Be3 Nd7 O-O Ne7', notes: {
    1: 'Caro-Kann: c6 prepara d5 sostenendolo con un pedone. A differenza della Francese, l’alfiere campochiaro potrà uscire prima di …e6.',
    3: 'Il Nero attacca subito il centro bianco.',
    4: 'Avanzata: il Bianco guadagna spazio e chiude il centro.',
    5: 'L’alfiere esce prima di chiudere la catena con …e6: è il vantaggio della Caro-Kann rispetto alla Francese.',
    7: 'Si chiude la catena: ora tutti i pezzi del Nero hanno strada libera.',
    9: 'La spinta tipica: si attacca la base della catena bianca (d4). Contro una catena di pedoni si colpisce la base.',
    11: 'Il cavallo va in d7 per sostenere c5 ed e5 e lasciare libera e7 all’altro cavallo.',
    13: 'Il cavallo va in e7 e poi in c6 o g6 (o f5): pressione su d4.' } },
  { name: 'Avanzata, attacco con g4', moves: 'e4 c6 d4 d5 e5 Bf5 Nc3 e6 g4 Bg6 Nge2 c5 h4 h5', notes: {
    8: 'Il Bianco caccia l’alfiere con i pedoni: guadagna tempo ma indebolisce il suo lato di re.',
    9: 'L’alfiere si ritira in g6, dove resta attivo sulla diagonale.',
    11: 'Anche qui la risposta è colpire il centro con …c5: contro un attacco sull’ala si reagisce al centro.',
    13: '…h5 risponde all’avanzata dei pedoni: attacca g4 e rende più difficile al Bianco aprire il lato di re.' } },
  { name: 'Classica 4…Af5', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Bf5 Ng3 Bg6 h4 h6 Nf3 Nd7 h5 Bh7 Bd3 Bxd3 Qxd3 e6', notes: {
    5: 'Il Nero cambia al centro: struttura solida, con il pedone c6 che resta a sostegno.',
    7: 'Variante classica: l’alfiere esce subito attaccando il cavallo.',
    10: 'h4 minaccia di intrappolare l’alfiere con h5: il Nero risponde con …h6 per dargli la casa h7.',
    13: 'Il cavallo in d7 controlla e5 e prepara …Cgf6 senza permettere Ce5.',
    17: 'Il cambio degli alfieri campochiari toglie al Nero il suo pezzo “cattivo” potenziale.',
    19: 'Struttura tipica: il Nero è solido e prepara …Cgf6, …Ae7, …O-O o …Dc7 con l’arrocco lungo. Il piano centrale è …c5 o …e5.' } },
  { name: 'Classica, sistema Karpov 4…Cd7', moves: 'e4 c6 d4 d5 Nc3 dxe4 Nxe4 Nd7 Ng5 Ngf6 Bd3 e6 N1f3 Bd6 Qe2 h6 Ne4 Nxe4 Qxe4 Nf6', notes: {
    7: 'Sistema Karpov: il cavallo prepara …Cgf6 per riprendere di cavallo senza rovinare i pedoni. Attenzione: dopo 5.De2 non si gioca 5…Cgf6?? per il matto 6.Cd6#.',
    9: 'Ora …Cgf6 è sicuro: d6 è controllata e il pedone e7 può muovere.',
    11: 'Si chiude la diagonale del Bianco verso f7 e si prepara lo sviluppo dell’alfiere.',
    13: 'L’alfiere punta sul lato di re bianco.',
    15: '…h6 caccia il cavallo g5.',
    19: 'Posizione solida: il Nero arrocca e prepara …c5 o …b6 e …Ab7.' } },
  { name: 'Cambio', moves: 'e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Bf4 Bg4 Qb3 Qd7 Nd2 e6 Ngf3 Bd6', notes: {
    4: 'Variante di cambio: struttura simmetrica. Il Bianco gioca contro il lato di re, il Nero spesso sul lato di donna.',
    7: 'Il cavallo controlla e5 e d4.',
    11: 'L’alfiere esce prima di …e6, come nelle altre varianti.',
    13: '…Dd7 difende b7 e collega i pezzi; il cambio delle donne in b3 non preoccupa il Nero.',
    17: 'Si cambia l’alfiere attivo del Bianco. Un piano tipico del Nero è l’attacco di minoranza …b5–b4 contro il pedone c3.' } },
  { name: 'Panov', moves: 'e4 c6 d4 d5 exd5 cxd5 c4 Nf6 Nc3 e6 Nf3 Be7 cxd5 Nxd5 Bd3 Nc6 O-O O-O', notes: {
    6: 'Attacco Panov: il Bianco accetta di avere spesso un pedone isolato in d4 in cambio di gioco attivo.',
    9: 'Struttura simile al Gambetto di donna rifiutato.',
    13: 'Il cavallo si piazza in d5, davanti al futuro pedone isolato: bloccarlo è la strategia corretta.',
    17: 'Il Bianco ha il pedone isolato in d4: attaccherà sul lato di re. Il Nero blocca d5, cambia i pezzi e mira al finale, dove il pedone isolato è debole.' } },
  { name: 'Due cavalli', moves: 'e4 c6 Nc3 d5 Nf3 Bg4 h3 Bxf3 Qxf3 e6 d3 Nf6', notes: {
    2: 'Il Bianco sviluppa i cavalli prima di decidere il centro.',
    5: 'L’alfiere esce subito e si cambia con il cavallo f3, poi il Nero costruisce la struttura …e6 e …d5.',
    9: 'Il Bianco ha la coppia degli alfieri, il Nero un centro solido e uno sviluppo semplice.' } },
  { name: 'Fantasia 3.f3', moves: 'e4 c6 d4 d5 f3 e6 Nc3 Bb4', notes: {
    4: 'Variante Fantasia: il Bianco sostiene e4 con un pedone, ma indebolisce le case scure e la diagonale g1–a7.',
    5: '…e6 prepara …c5 o …Ab4 e lascia al Bianco il problema del suo centro.',
    7: 'L’alfiere inchioda il cavallo c3 e aumenta la pressione su e4.' } },
];
export function caroKann() {
  const t = emptyTree();
  for (const v of CK) addLine(t, v.moves.split(' '), v.notes);
  return { id: 'caro-kann', name: 'Caro-Kann', color: 'b', tree: t, lines: CK.map(v => v.name) };
}
export const CK_LINES = CK;

/* ---- Varianti annotate in linea: "e4 e5 Nf3 {nota sulla mossa Nf3} Nc6 …" ---- */
export function parseAnnotated(str) {
  const sans = [], notes = {};
  const re = /\{([^}]*)\}|(\S+)/g; let m;
  while ((m = re.exec(str))) { if (m[1] !== undefined) { if (sans.length) notes[sans.length - 1] = m[1].trim(); } else sans.push(m[2]); }
  return { sans, notes };
}
function buildFrom(id, name, color, lines) {
  const t = emptyTree();
  for (const l of lines) { const { sans, notes } = parseAnnotated(l.moves); if (!addLine(t, sans, notes)) throw new Error(`${id}: variante illegale "${l.name}"`); }
  return { id, name, color, tree: t, lines: lines.map(l => l.name) };
}

/* ---- Repertorio col Bianco: 1.e4, sistemi solidi e ricchi di idee ---- */
export const WHITE_E4 = [
  { name: 'Italiana, Giuoco Piano lento', moves: 'e4 {Il pedone occupa il centro e libera donna e alfiere.} e5 Nf3 {Sviluppa e attacca subito e5.} Nc6 Bc4 {L’alfiere punta su f7, il punto debole del Nero.} Bc5 c3 {Prepara d4 e dà all’alfiere la ritirata in b3 o c2.} Nf6 d3 {Versione lenta: si protegge e4 e si manovra; il centro si apre più tardi con d4.} d6 O-O O-O Re1 {La torre sostiene e4 e prepara Cbd2–f1–g3: la manovra tipica dell’Italiana.} a6 Bb3 {L’alfiere si ritira prima di essere cacciato con …b5 o …Ca5.} Ba7 Nbd2 {Il cavallo va in f1 e poi in g3 o e3.}' },
  { name: 'Italiana contro i Due cavalli', moves: 'e4 e5 Nf3 Nc6 Bc4 Nf6 d3 {Contro 3…Cf6 si difende e4 con calma, senza entrare nelle complicazioni di Cg5.} Be7 O-O O-O Re1 d6 c3 {Stessa struttura del Giuoco Piano: piano con Cbd2–f1 e, al momento giusto, d4.}' },
  { name: 'Petroff', moves: 'e4 e5 Nf3 Nf6 Nxe5 {Si prende il pedone: il Nero deve prima cacciare il cavallo.} d6 {Obbligata: dopo 3…Cxe4? 4.De2 il Nero perde materiale.} Nf3 Nxe4 d4 {Si occupa il centro; il cavallo in e4 è avanzato ma senza appoggio da pedoni.} d5 Bd3 {Sviluppo con attacco al cavallo e4: il Bianco ha un piccolo vantaggio di sviluppo.}' },
  { name: 'Philidor', moves: 'e4 e5 Nf3 d6 d4 {Contro la Philidor si apre subito il centro.} exd4 Nxd4 {Il Bianco ha più spazio e uno sviluppo più facile.} Nf6 Nc3 Be7 Be2 O-O O-O {Sviluppo semplice; poi f4 o Ae3 e Dd2.}' },
  { name: 'Siciliana Alapin', moves: 'e4 c5 c3 {Alapin: prepara d4 per avere due pedoni al centro, evitando le varianti Siciliane più teoriche.} Nf6 e5 {Il pedone caccia il cavallo e guadagna spazio.} Nd5 d4 cxd4 Nf3 Nc6 cxd4 {Il Bianco ha il centro; il Nero lo attaccherà con …d6.} d6 Bc4 {L’alfiere colpisce il cavallo d5 e la diagonale verso f7.}' },
  { name: 'Siciliana Alapin con 2…d5', moves: 'e4 c5 c3 d5 exd5 Qxd5 d4 {Con il cavallo ancora in b1, la donna nera al centro non si può attaccare subito: si costruisce il centro.} Nf6 Nf3 e6 Be2 Nc6 O-O {Sviluppo tranquillo; spesso nasce un pedone isolato in d4, che dà gioco attivo al Bianco.}' },
  { name: 'Francese, variante di spinta', moves: 'e4 e6 d4 d5 e5 {Spinta: il Bianco guadagna spazio e chiude l’alfiere campochiaro nero dietro i pedoni.} c5 {Il Nero attacca subito la base della catena.} c3 {Si sostiene d4 con un pedone.} Nc6 Nf3 Qb6 {Tre pezzi neri attaccano d4.} a3 {Prepara b4 e toglie b4 ai pezzi neri: il piano è guadagnare spazio sul lato di donna.}' },
  { name: 'Caro-Kann, variante di spinta', moves: 'e4 c6 d4 d5 e5 {Spinta: spazio e catena di pedoni.} Bf5 Nf3 {Variante Short: sviluppo semplice e solido.} e6 Be2 c5 Be3 {L’alfiere sostiene d4 e prepara c3 o dxc5.}' },
  { name: 'Scandinava', moves: 'e4 d5 exd5 Qxd5 Nc3 {Si guadagna un tempo attaccando la donna.} Qa5 d4 Nf6 Nf3 c6 Bc4 {Sviluppo con vantaggio di tempi: la donna nera in a5 può diventare un bersaglio.} Bf5 Bd2 {Minaccia indiretta Cd5 scoprendo un attacco sulla donna.}' },
  { name: 'Scandinava con 2…Cf6', moves: 'e4 d5 exd5 Nf6 d4 {Si tiene il centro; il pedone d5 tornerà al Nero.} Nxd5 Nf3 {Sviluppo naturale: il Bianco ha un centro più libero.}' },
  { name: 'Pirc', moves: 'e4 d6 d4 Nf6 Nc3 g6 Nf3 {Sistema classico: sviluppo semplice senza impegni.} Bg7 Be2 O-O O-O {Il Bianco ha più spazio al centro; il piano è giocare Te1, h3 e Af4 o Ae3.}' },
  { name: 'Alekhine', moves: 'e4 Nf6 e5 {Il pedone caccia il cavallo.} Nd5 d4 d6 Nf3 {Variante moderna: si sviluppa invece di spingere tutti i pedoni.} Bg4 Be2 e6 O-O {Il Bianco ha più spazio; il Nero ha una posizione solida ma passiva.}' },
];
/* ---- Repertorio col Nero contro 1.d4 e le aperture di fianco: strutture simili alla Caro-Kann ---- */
export const BLACK_D4 = [
  { name: 'Slava, variante principale', moves: 'd4 d5 {Il Nero occupa il centro come il Bianco.} c4 c6 {Difesa Slava: si sostiene d5 con il pedone c, lasciando libero l’alfiere campochiaro (come nella Caro-Kann).} Nf3 Nf6 Nc3 dxc4 {Il Nero prende il pedone c4 e prepara …Af5 o …b5.} a4 {Impedisce …b5, che terrebbe il pedone in più.} Bf5 {L’alfiere esce prima di …e6: il vantaggio della Slava.} e3 e6 Bxc4 {Il Bianco recupera il pedone.} Bb4 {L’alfiere inchioda il cavallo c3 e controlla e4.} O-O O-O {Posizione solida e sviluppata: il piano è …Cbd7, …De7 e la rottura …e5 o …c5.}' },
  { name: 'Slava, 4.e3', moves: 'd4 d5 c4 c6 Nf3 Nf6 e3 {Il Bianco difende c4 chiudendo il suo alfiere camposcuro.} Bf5 {L’alfiere esce prima che e6 lo chiuda.} Nc3 e6 Nh4 {Il Bianco vuole la coppia degli alfieri.} Bg6 {L’alfiere resta sulla diagonale; se Cxg6, …hxg6 apre la colonna h per la torre.}' },
  { name: 'Slava di cambio', moves: 'd4 d5 c4 c6 cxd5 {Variante di cambio: struttura simmetrica, il Bianco spera nel vantaggio del tratto.} cxd5 Nc3 Nf6 Bf4 Nc6 e3 Bf5 {Il Nero copia lo sviluppo: posizione equilibrata. Attenzione alle colonne c aperte e a Db3 contro b7.}' },
  { name: 'Semi-Slava, sistema Meran', moves: 'd4 d5 c4 c6 Nc3 Nf6 e3 e6 {Semi-Slava: struttura molto solida, l’alfiere c8 uscirà più tardi in b7.} Nf3 Nbd7 Bd3 dxc4 Bxc4 b5 {Sistema Meran: si guadagna spazio sul lato di donna con tempo sull’alfiere.} Bd3 Bb7 {L’alfiere va sulla grande diagonale; il piano è …a6 e …c5.}' },
  { name: 'Contro il sistema London', moves: 'd4 d5 Bf4 {Sistema London: il Bianco costruisce una struttura con e3, c3 e Cbd2.} Nf6 e3 c5 {Contro il London si colpisce subito il centro con …c5.} c3 Nc6 Nd2 e6 Ngf3 Bd6 {Si offre il cambio degli alfieri camposcuri: senza il suo alfiere migliore, il London perde forza.} Bg3 O-O' },
  { name: 'Contro il sistema Colle', moves: 'd4 d5 Nf3 Nf6 e3 Bf5 {Contro il Colle l’alfiere esce subito, prima che e3 e Ad3 lo neutralizzino.} Bd3 e6 Bxf5 exf5 {Struttura con il pedone f5: il Nero controlla e4, casa chiave del piano del Bianco.}' },
  { name: 'Contro 1.c4 (Inglese)', moves: 'c4 c6 {Contro l’Inglese si prepara …d5 con la struttura della Slava/Caro-Kann.} Nf3 d5 e3 Nf6 Nc3 e6 {Struttura solida; se il Bianco gioca d4 si torna in una Semi-Slava.}' },
  { name: 'Contro 1.Cf3', moves: 'Nf3 d5 g3 {Il Bianco prepara il fianchetto (attacco Indiano di re).} Nf6 Bg2 c6 {Struttura Slava: …Ag4 o …Af5 e …e6.} O-O Bg4 {L’alfiere esce prima di …e6 e mette pressione sul cavallo f3.}' },
];
export function whiteE4() { return buildFrom('bianco-e4', '1.e4 e Italiana', 'w', WHITE_E4); }
export function blackD4() { return buildFrom('nero-d4', 'Slava e sistemi contro 1.d4', 'b', BLACK_D4); }
