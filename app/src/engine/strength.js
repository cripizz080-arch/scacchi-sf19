// Forza di gioco di Stockfish da 400 a 3190+ Elo, con tempi di risposta realistici.
//
// Da 1320 Elo in su usa la regolazione ufficiale di Stockfish (UCI_LimitStrength + UCI_Elo, tarata dal team).
// Sotto 1320 Stockfish non scende: qui la forza è un modello nostro, da considerare un'approssimazione:
// ricerca poco profonda, scelta pesata fra le 5 mosse migliori (più l'Elo è basso, più accetta mosse peggiori)
// e qualche svista casuale.

export const ELO_MIN = 400, ELO_MAX = 3200, SF_MIN = 1320, SF_MAX = 3190;

export const LEVELS = [
  { elo: 400, n: 'Principiante' }, { elo: 800, n: 'Novizio' }, { elo: 1200, n: 'Intermedio' },
  { elo: 1600, n: 'Club' }, { elo: 2000, n: 'Esperto' }, { elo: 2400, n: 'Maestro' }, { elo: 3200, n: 'Massimo' },
];

export const levelName = elo => [...LEVELS].reverse().find(l => elo >= l.elo)?.n ?? LEVELS[0].n;

/** Comandi UCI da inviare prima di giocare a questo livello. */
export function engineSetup(elo) {
  if (elo >= SF_MAX) return ['setoption name UCI_LimitStrength value false', 'setoption name MultiPV value 1'];
  if (elo >= SF_MIN) return ['setoption name UCI_LimitStrength value true', `setoption name UCI_Elo value ${Math.round(elo)}`, 'setoption name MultiPV value 1'];
  return ['setoption name UCI_LimitStrength value false', 'setoption name MultiPV value 5'];
}

const lowDepth = elo => Math.max(1, Math.round(1 + (elo - ELO_MIN) / 130)); // 400 → 1, 1300 → 8

/** Comando `go` per una ricerca che deve durare circa `ms`. */
export function goCommand(elo, ms) {
  if (elo < SF_MIN) return `go depth ${lowDepth(elo)} movetime ${Math.max(100, Math.min(Math.round(ms), 1500))}`;
  return `go movetime ${Math.max(50, Math.round(ms))}`;
}

/**
 * Tempo di riflessione "umano" in millisecondi.
 * Rapido in apertura e con mosse forzate, più lungo con molte alternative; mai più del 15% del tempo rimasto.
 */
export function thinkTime({ remainingMs = null, incMs = 0, legal = 20, ply = 0, rng = Math.random }) {
  if (legal === 1) return 250 + rng() * 250;
  let t = remainingMs == null
    ? 700 + rng() * 1500
    : Math.min(remainingMs / (ply < 20 ? 60 : 35) + incMs * 0.7, remainingMs * 0.1);
  t *= (0.6 + rng() * 0.8) * (legal > 30 ? 1.2 : 1);
  if (ply < 8) t *= 0.45;
  const cap = remainingMs == null ? 4000 : remainingMs * 0.15;
  return Math.max(150, Math.min(t, cap));
}

const score = l => (l.s.mate !== undefined ? (l.s.mate > 0 ? 100000 - l.s.mate : -100000 - l.s.mate) : l.s.cp);

/**
 * Sceglie la mossa da giocare fra le linee del motore (punteggi dal punto di vista di chi muove).
 * @param {{s:{cp?:number,mate?:number},pv:string[]}[]} lines
 * @param {number} elo
 * @param {() => number} [rng]
 * @param {string[]} [legalUci] tutte le mosse legali, per le sviste casuali
 */
export function pickMove(lines, elo, rng = Math.random, legalUci = []) {
  if (!lines.length) return legalUci[0];
  if (elo >= SF_MIN) return lines[0].pv[0];
  const slip = Math.max(0.01, 0.15 - (elo - ELO_MIN) * 0.00015); // 400: 15% · 1300: ~1.5%
  if (legalUci.length > 1 && rng() < slip) return legalUci[Math.floor(rng() * legalUci.length)];
  const T = 220 - (elo - ELO_MIN) * 0.16; // tolleranza in centipedoni: 400 → 220, 1300 → ~76
  const best = score(lines[0]);
  const w = lines.map(l => Math.exp(-Math.min(50, (best - score(l)) / T)));
  let x = rng() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < lines.length; i++) { x -= w[i]; if (x <= 0) return lines[i].pv[0]; }
  return lines[0].pv[0];
}
