// Orologio di gioco con incremento (Fischer).
// Il tempo si misura con timestamp passati dall'esterno (performance.now()), non con setInterval:
// così non deriva quando la scheda rallenta o il telefono va in background.

export const PRESETS = [
  { id: 'bullet', n: 'Bullet', s: '1+0', base: 60, inc: 0 },
  { id: 'blitz', n: 'Blitz', s: '3+2', base: 180, inc: 2 },
  { id: 'rapid', n: 'Rapid', s: '10+0', base: 600, inc: 0 },
  { id: 'classic', n: 'Classica', s: '30+0', base: 1800, inc: 0 },
  { id: 'long', n: 'Lenta', s: '45+15', base: 2700, inc: 15 },
  { id: 'c60', n: 'Classica', s: '60+30', base: 3600, inc: 30 },
  { id: 'c90', n: 'Classica', s: '90+30', base: 5400, inc: 30 },
  { id: 'none', n: 'Senza tempo', s: '∞', base: null, inc: 0 },
];

const other = c => (c === 'w' ? 'b' : 'w');

export class Clock {
  /** @param {number|null} baseMs null = senza tempo  @param {number} incMs */
  constructor(baseMs, incMs = 0) {
    this.base = baseMs;
    this.inc = incMs;
    this.left = { w: baseMs ?? 0, b: baseMs ?? 0 };
    this.turn = 'w';
    this.since = null; // istante in cui è partito il tempo di chi muove; null = fermo
  }
  get unlimited() { return this.base == null; }
  get running() { return this.since != null; }

  /** Avvia il tempo di `turn`. */
  start(turn, now) { this.turn = turn; this.since = now; }

  /** Millisecondi rimasti a `color` (null se senza tempo). */
  remaining(color, now) {
    if (this.unlimited) return null;
    let r = this.left[color];
    if (this.running && color === this.turn) r -= now - this.since;
    return Math.max(0, r);
  }

  /** Chi ha mosso preme l'orologio: scala il tempo usato, aggiunge l'incremento, passa il turno. */
  press(now) {
    const c = this.turn;
    if (!this.unlimited && this.running) this.left[c] = this.remaining(c, now) + this.inc;
    this.turn = other(c);
    if (this.running) this.since = now;
  }

  stop(now) {
    if (!this.unlimited && this.running) this.left[this.turn] = this.remaining(this.turn, now);
    this.since = null;
  }

  /** Colore che ha esaurito il tempo, oppure null. */
  flagged(now) {
    if (this.unlimited || !this.running) return null;
    return this.remaining(this.turn, now) <= 0 ? this.turn : null;
  }
}

/** 3:05 · 0:09.4 · 1:02:00 */
export function fmt(ms) {
  if (ms == null) return null;
  const s = ms / 1000, h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), sec = s % 60;
  if (h) return `${h}:${String(m).padStart(2, '0')}:${String(Math.floor(sec)).padStart(2, '0')}`;
  if (s < 10) return `${m}:${(Math.floor(sec * 10) / 10).toFixed(1).padStart(4, '0')}`;
  return `${m}:${String(Math.floor(sec)).padStart(2, '0')}`;
}
