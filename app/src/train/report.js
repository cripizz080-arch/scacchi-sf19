// Rapporto settimanale: risponde a sei domande con i dati registrati (nessuna stima inventata).
import { weeklyStats, weekStart, MOTIF_NAMES } from './weekly.js';
import { SKILL_NAME, needScore, status } from './model.js';

const DAY = 864e5, WEEK = 7 * DAY;
const dk = t => { const d = new Date(t); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };

/** Somma di un registro giornaliero { 'aaaa-mm-gg': valore } nella settimana che inizia a ws. */
function weekSum(daily, ws, f = x => x) { let t = 0; for (let i = 0; i < 7; i++) { const v = daily?.[dk(ws + i * DAY)]; if (v != null) t += f(v); } return t; }

/**
 * @param {object} s stato dell'allenamento
 * @param {number} now
 * @param {object[]} gameLog errori di partita come voci {t, m, ok:false, src:'game'}
 * @param {Record<string,number>} targets obiettivi per competenza
 */
export function weeklyReport(s, now, gameLog = [], targets = {}) {
  const ws = weekStart(now), prevWs = ws - WEEK;
  const minutes = Math.round(weekSum(s.time, ws) / 60000), minutesPrev = Math.round(weekSum(s.time, prevWs) / 60000);
  const exercises = weekSum(s.days, ws, v => v.n || 0), exercisesPrev = weekSum(s.days, prevWs, v => v.n || 0);
  const inWeek = (t, a) => t >= a && t < a + WEEK;
  const mlog = s.mlog || [], cur = mlog.filter(e => inWeek(e.t, ws)), prev = mlog.filter(e => inWeek(e.t, prevWs));
  const rate = a => a.length ? a.filter(e => e.ok).length / a.length : null;
  const ws6 = weeklyStats([...mlog, ...gameLog], now);
  // evoluzione delle competenze: confronto fra l'ultima istantanea della settimana scorsa e quella attuale
  const hist = s.mhist || [];
  const before = [...hist].reverse().find(h => new Date(h.day + 'T12:00').getTime() < ws), last = hist[hist.length - 1];
  const changes = [];
  if (last) for (const [k, v] of Object.entries(last.v)) { const b = before?.v?.[k]; if (b) changes.push({ k, name: SKILL_NAME[k], from: b[0], to: v[0], rd: v[1], d: v[0] - b[0] }); }
  changes.sort((a, b) => b.d - a.d);
  const improved = changes.filter(c => c.d >= Math.max(15, c.rd * 0.25));
  const weak = Object.keys(SKILL_NAME).map(k => ({ k, p: needScore(s.model?.[k], targets[k] ?? 1000, now), n: s.model?.[k]?.n || 0 })).filter(x => x.n >= 6).sort((a, b) => b.p - a.p).slice(0, 3);
  const repeated = ws6.rows.filter(r => r.err >= 2).slice(0, 4);
  const lessons = Object.entries(s.academy || {}).filter(([, v]) => v.test?.passed && inWeek(v.test.at || 0, ws)).map(([id]) => id);
  const openings = (s.repLog || []).filter(e => inWeek(e.t, ws)).length;
  const acquired = Object.entries(s.model || {}).filter(([, st]) => status(st, now) === 'acquisita').map(([k]) => SKILL_NAME[k]);
  // piano della prossima settimana: 5 sessioni, priorità alle competenze deboli e ai motivi ripetuti
  const focus = weak.map(w => SKILL_NAME[w.k]);
  const plan = [
    { day: 'Lunedì', what: `Sessione media (25 min)${focus[0] ? ` con priorità a ${focus[0].toLowerCase()}` : ''}` },
    { day: 'Martedì', what: repeated[0] ? `Tattica: allena a ripetizione il tema che ripeti (${repeated[0].name.toLowerCase()})` : 'Tattica: un ciclo del metodo Woodpecker' },
    { day: 'Mercoledì', what: 'Sessione breve (12 min) + Visualizza la variante' },
    { day: 'Giovedì', what: openings ? 'Ripasso del repertorio (10 min) + sessione breve' : 'Allenamento del repertorio (10 min) + sessione breve' },
    { day: 'Venerdì', what: `Processo completo o laboratorio delle posizioni critiche${focus[1] ? `, poi ${focus[1].toLowerCase()}` : ''}` },
    { day: 'Sabato', what: 'Partita lenta (60+30) e analisi con Il mio maestro' },
    { day: 'Domenica', what: 'Riposo, oppure ripassi in scadenza' },
  ];
  return {
    weekStart: ws, minutes, minutesPrev, exercises, exercisesPrev, success: rate(cur), successPrev: rate(prev), attempts: cur.length,
    changes, improved, weak, repeated, lessons, openings, acquired, stubborn: ws6.stubborn, plan,
    answers: {
      weak: weak.length ? `Le competenze più lontane dall’obiettivo: ${weak.map(w => SKILL_NAME[w.k].toLowerCase()).join(', ')}.` : 'Servono più prove (almeno 6 per competenza) per dirlo con affidabilità.',
      repeating: repeated.length ? `Questa settimana hai sbagliato più volte: ${repeated.map(r => `${r.name.toLowerCase()} (${r.err})`).join(', ')}.${ws6.stubborn.length ? ` Ricorrenti da settimane: ${ws6.stubborn.map(m => MOTIF_NAMES[m].toLowerCase()).join(', ')}.` : ''}` : 'Nessun motivo sbagliato più di una volta questa settimana.',
      improved: improved.length ? `Stime in crescita: ${improved.slice(0, 3).map(c => `${c.name.toLowerCase()} (${c.d > 0 ? '+' : ''}${c.d}, incertezza ±${2 * c.rd})`).join(', ')}.` : 'Nessuna variazione oltre l’incertezza della stima: serve più tempo per vedere un cambiamento affidabile.',
      study: repeated[0] ? `Allena nella sezione Tattica il tema ${repeated[0].name.toLowerCase()} e le competenze più deboli.` : focus.length ? `Allena ${focus.slice(0, 2).join(' e ').toLowerCase()}.` : 'Un ciclo Woodpecker nella sezione Tattica.',
      exercises: focus.length ? `Gli esercizi che allenano ${focus[0].toLowerCase()} sono quelli con il guadagno atteso più alto: la sessione giornaliera li mette per primi.` : 'Le sessioni giornaliere: misurano le competenze ancora incerte.',
      organize: 'Cinque sessioni brevi o medie valgono più di una lunga: la ripetizione dilazionata funziona con giorni diversi.',
    },
  };
}
