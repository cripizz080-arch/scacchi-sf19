// Preparazione a un torneo a cadenza classica: un programma giorno per giorno fino al primo turno.
// Fasi: base (volume di tattica e calcolo, una partita lenta a settimana), specifica (partite lente, i tuoi errori,
// momenti critici), scarico (poco e facile: si arriva freschi), giorno di gara (riscaldamento e routine).
export const CADENCES = [
  { id: '90+30', n: '90 minuti + 30 secondi', base: 90, inc: 30 },
  { id: '60+30', n: '60 minuti + 30 secondi', base: 60, inc: 30 },
  { id: '90+0', n: '90 minuti senza incremento', base: 90, inc: 0 },
  { id: '120+30', n: '2 ore + 30 secondi', base: 120, inc: 30 },
];
const DAY = 864e5;
export const iso = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const parse = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).getTime(); };
export const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / DAY);

export function phaseFor(left) { return left <= 0 ? 'gara' : left <= 3 ? 'scarico' : left <= 14 ? 'specifica' : 'base'; }
export const PHASE_NAMES = { base: 'Base', specifica: 'Preparazione specifica', scarico: 'Scarico', gara: 'Giorno di gara' };
export const PHASE_TEXT = {
  base: 'Volume: tanta tattica e calcolo, una partita lenta a settimana analizzata con cura.',
  specifica: 'Si gioca lento come in torneo, si lavora sui tuoi errori e sui momenti critici delle tue partite.',
  scarico: 'Poco e facile: si arriva al primo turno riposati e con fiducia. Niente esercizi nuovi o difficili.',
  gara: 'Riscaldamento leggero, routine di pensiero, e tra un turno e l’altro solo un’occhiata veloce alla partita.',
};

const T = (id, label, min, act) => ({ id, label, min, act });
/** Compiti del giorno per fase, giorno della settimana (0 = lunedì) e minuti a disposizione. */
export function dayTasks(phase, dow, minutes, left) {
  const m = x => Math.max(5, Math.round(minutes * x / 5) * 5);
  if (phase === 'gara') return [T('warm', 'Riscaldamento: 10 esercizi facili, 1–2 ore prima del turno', 10, 'train-warmup'), T('routine', 'Rileggi la routine di pensiero e il piano del tempo', 5, 'tour-routine'), T('between', 'Tra un turno e l’altro: inserisci la partita e guarda solo i 2 errori più grossi', 15, 'enter-start')];
  if (phase === 'scarico') return left === 1
    ? [T('warm', 'Solo riscaldamento leggero', 10, 'train-warmup'), T('rest', 'Riposo: prepara penna, formulario, orari. Dormi bene.', 0, null)]
    : [T('drills', 'Fondamentali facili (fiducia, non fatica)', m(0.4), 'train-drills'), T('vis', 'Visualizza la variante', m(0.3), 'train-skill:vis'), T('routine', 'Ripassa la routine di pensiero', 5, 'tour-routine')];
  if (phase === 'specifica') {
    const plan = [
      [T('replay', 'Rigioca il momento critico di una tua partita', m(0.4), 'train-gm:replay'), T('mist', 'I tuoi errori dalle partite', m(0.6), 'train-mistakes')],
      [T('line', 'Calcola fino in fondo', m(0.5), 'train-skill:line'), T('smart', 'Allenati ora', m(0.5), 'train-smart')],
      [T('slow', 'Partita lenta contro Stockfish (45+15), con la routine di pensiero', Math.max(minutes, 60), 'tour-slow')],
      [T('review', 'Analizza la partita lenta e segna la causa di ogni errore', m(0.6), 'review'), T('causes', 'Diario degli errori', m(0.4), 'train-causes')],
      [T('smart', 'Allenati ora', m(0.6), 'train-smart'), T('pick', 'Quale variante è migliore?', m(0.4), 'train-skill:pick')],
      [T('slow', 'Partita lenta contro Stockfish (45+15)', Math.max(minutes, 60), 'tour-slow')],
      [T('rest', 'Riposo', 0, null)],
    ];
    return plan[dow];
  }
  const plan = [
    [T('smart', 'Allenati ora', m(0.6), 'train-smart'), T('line', 'Calcola fino in fondo', m(0.4), 'train-skill:line')],
    [T('smart', 'Allenati ora', m(0.5), 'train-smart'), T('vis', 'Visualizza la variante', m(0.5), 'train-skill:vis')],
    [T('ends', 'Finali contro Stockfish', m(0.5), 'train-ends'), T('smart', 'Allenati ora', m(0.5), 'train-smart')],
    [T('masters', 'Partite dei maestri', m(0.5), 'train-masters'), T('line', 'Calcola fino in fondo', m(0.5), 'train-skill:line')],
    [T('rest', 'Riposo', 0, null)],
    [T('slow', 'Partita lenta contro Stockfish (45+15)', Math.max(minutes, 60), 'tour-slow')],
    [T('review', 'Analizza la partita lenta e segna la causa di ogni errore', m(0.6), 'review'), T('mist', 'I tuoi errori dalle partite', m(0.4), 'train-mistakes')],
  ];
  return plan[dow];
}

/** Programma completo da oggi al giorno del torneo (massimo 70 giorni). */
export function tournamentPlan(today, date, minutes) {
  const total = Math.min(70, daysBetween(today, date));
  if (total < 0) return [];
  const days = [];
  for (let k = 0; k <= total; k++) {
    const t = parse(today) + k * DAY, left = total - k, ph = phaseFor(left), dow = (new Date(t).getDay() + 6) % 7;
    days.push({ date: iso(t), left, phase: ph, dow, tasks: dayTasks(ph, dow, minutes, left) });
  }
  return days;
}

/** Piano del tempo in partita: minuti per l'apertura, media per mossa nel mediogioco, riserva per il finale. */
export function timeBudget(c) {
  const total = c.base + (c.inc * 40) / 60;
  const opening = Math.round(total * 0.1), reserve = Math.round(total * (c.inc ? 0.15 : 0.25));
  const middle = Math.max(1, Math.round(((total - opening - reserve) / 28) * 10) / 10);
  return { opening, middle, reserve, check: Math.round(c.base * 0.5),
    text: [`Mosse 1–12: al massimo ${opening} minuti in tutto (le aperture che conosci si giocano in fretta).`,
      `Mosse 13–40: in media ${String(middle).replace('.', ',')} minuti a mossa; nei momenti critici (catture, scacchi, piani nuovi) anche 10–15.`,
      `Alla mossa 20 dovresti avere ancora circa ${Math.round(c.base * 0.5)} minuti.`,
      c.inc ? `Tieni sempre almeno ${reserve} minuti di riserva: con ${c.inc} secondi a mossa il finale si gioca, ma non a zero.` : `Senza incremento tieni almeno ${reserve} minuti per il finale: chi resta senza tempo perde anche partite vinte.`] };
}

/** Routine di pensiero per ogni mossa in partita lenta (Kotov e Blumenfeld, adattata). */
export const ROUTINE = [
  'Cosa vuole l’avversario con l’ultima mossa? Cosa attacca, cosa minaccia?',
  'Ci sono scacchi, catture o minacce per me? Guardale tutte, anche quelle che sembrano assurde.',
  'Scegli 2–3 mosse candidate e calcola ognuna una volta sola, fino a una posizione tranquilla.',
  'Scrivi la mossa sul formulario e, prima di toccare il pezzo, guarda la scacchiera “da principiante”: lascio qualcosa in presa? C’è un matto?',
  'Nelle posizioni tranquille non calcolare: scegli un piano (pezzo peggiore da migliorare, colonna da aprire, debolezza da attaccare).',
];
