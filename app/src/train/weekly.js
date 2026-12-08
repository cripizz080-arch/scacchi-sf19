// Statistiche settimanali sui motivi tattici: quali sbagli, quanto spesso, e quali continui a sbagliare settimana dopo settimana.
export const MOTIF_NAMES = {
  mate: 'Matto', backrank: 'Matto sulla traversa', fork: 'Forchetta', pin: 'Inchiodatura', skewer: 'Infilata',
  discovered: 'Attacco di scoperta', doubleCheck: 'Scacco doppio', hanging: 'Pezzo indifeso', defend: 'Difesa dei pezzi',
  threat: 'Minaccia avversaria', long: 'Combinazione lunga', count: 'Conteggio degli scambi',
};
/** Tema di un esercizio dei banchi (kind) -> motivo. */
export const KIND_MOTIF = { mate1: 'mate', mate2: 'mate', backrank: 'backrank', fork: 'fork', pin: 'pin', skewer: 'skewer', discovered: 'discovered', doubleCheck: 'doubleCheck', free: 'hanging', save: 'defend' };

const DAY = 864e5, WEEK = 7 * DAY;
/** Lunedì alle 00:00 (ora locale) della settimana di `t`. */
export function weekStart(t) { const d = new Date(t); d.setHours(0, 0, 0, 0); const dow = (d.getDay() + 6) % 7; return d.getTime() - dow * DAY; }

/** Aggiunge un tentativo al registro (al massimo 3000 voci). */
export function logAttempt(log, motifs, ok, t, src = 'puzzle') {
  const add = [...new Set(motifs)].filter(m => MOTIF_NAMES[m]).map(m => ({ t, m, ok: !!ok, src }));
  return [...(log || []), ...add].slice(-3000);
}

/**
 * @param {{t:number,m:string,ok:boolean,src:string}[]} log
 * @returns {{weeks:{start:number,err:number,n:number}[], rows:{m:string,name:string,err:number,n:number,prevErr:number,prevN:number,rate:number|null,games:number,trend:'up'|'down'|'same'}[], stubborn:string[]}}
 */
export function weeklyStats(log, now, nWeeks = 6) {
  const w0 = weekStart(now), starts = Array.from({ length: nWeeks }, (_, i) => w0 - (nWeeks - 1 - i) * WEEK);
  const idx = t => { const k = Math.floor((weekStart(t) - starts[0]) / WEEK + 0.5); return k >= 0 && k < nWeeks ? k : -1; };
  const weeks = starts.map(start => ({ start, err: 0, n: 0 }));
  const per = {};
  for (const e of log || []) {
    const k = idx(e.t); if (k < 0) continue;
    const r = per[e.m] ??= Array.from({ length: nWeeks }, () => ({ err: 0, n: 0, games: 0 }));
    if (e.src === 'game') { r[k].games++; r[k].err++; weeks[k].err++; continue; }
    r[k].n++; weeks[k].n++; if (!e.ok) { r[k].err++; weeks[k].err++; }
  }
  const cur = nWeeks - 1, prev = nWeeks - 2;
  const rows = Object.entries(per).map(([m, r]) => {
    const c = r[cur], p = r[prev] || { err: 0, n: 0 };
    return { m, name: MOTIF_NAMES[m], err: c.err, n: c.n, games: c.games, prevErr: p.err, prevN: p.n, rate: c.n ? (c.n - (c.err - c.games)) / c.n : null,
      trend: c.err > p.err ? 'up' : c.err < p.err ? 'down' : 'same' };
  }).filter(r => r.err || r.n || r.prevErr).sort((a, b) => b.err - a.err || b.prevErr - a.prevErr);
  // ostinati: sbagliati in almeno 3 delle ultime 4 settimane
  const stubborn = Object.entries(per).filter(([, r]) => r.slice(-4).filter(x => x.err > 0).length >= 3).map(([m]) => m);
  return { weeks, rows, stubborn };
}
