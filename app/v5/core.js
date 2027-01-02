// Stato condiviso, dati degli esercizi, piccole utilità dell'interfaccia.
import * as C from './coach5.js';

const LS = {
  get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { } },
};
export { LS };

/** S.st = progressi dell'allenamento, S.pr = preferenze */
export const S = {
  st: LS.get('pro5') || C.migrate(LS.get('train'), Date.now()),
  pr: Object.assign({ min: 20, auto: true, board: 'torneo', sound: true, engine: 'lite', coords: true, engineSet: false }, LS.get('pro5prefs') || {}),
};
if (!S.st.started) S.st.started = Date.now();
export function save() {
  if (!LS.set('pro5', S.st)) { // spazio pieno: si accorcia la cronologia, mai i livelli
    S.st = { ...S.st, log: S.st.log.slice(-800), seen: S.st.seen.slice(-1500) }; LS.set('pro5', S.st);
  }
}
export function savePrefs() { LS.set('pro5prefs', S.pr); applyPrefs(); }
export function applyPrefs() { document.documentElement.dataset.board = S.pr.board; }

/* ---------------- dati ---------------- */

let DATA = null, DATA_P = null;
const j = f => fetch(f).then(r => r.ok ? r.json() : null).catch(() => null);
const hash = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return (h >>> 0).toString(36); };

export function loadData() {
  if (DATA) return Promise.resolve(DATA);
  return DATA_P ||= (async () => {
    const [learn, thr, lines, calc, drills, lab] = await Promise.all(['learn.json', 'threats.json', 'lines.json', 'calc.json', 'drills.json', 'lab.json'].map(j));
    const all = new Map(), by = {};
    for (const [t, list] of Object.entries(learn?.tactic || {})) {
      if (!C.THEME[t]) continue;
      by[t] = [];
      for (const x of list) {
        let it = all.get(x.id);
        if (!it) { it = { id: x.id, fen: x.fen, moves: x.moves, accept: x.accept || [], d: x.d, topics: [], kind: 'line' }; all.set(x.id, it); }
        it.topics.push(t); by[t].push(it);
      }
    }
    const save = (drills || []).filter(x => x.kind === 'save').map(x => ({ id: x.id, fen: x.fen, moves: x.moves, accept: x.accept || [], d: x.d || x.rating, topics: ['save'], kind: 'line' }));
    const threat = (thr || []).map(x => ({ ...x, d: x.d || x.rating, topics: ['threat'], kind: 'threat' }));
    const blind = (lines || []).map(x => ({ id: 'L' + hash(x.fen + x.line.join('')), fen: x.fen, line: x.line, plies: x.plies, d: x.d || (650 + x.plies * 110), topics: ['calc'], kind: 'blind' }));
    const vis = (calc || []).map(x => ({ ...x, d: x.d || x.rating, topics: ['vis'], kind: 'vis' }));
    for (const l of [save, threat, blind, vis]) for (const x of l) all.set(x.id, x);
    // laboratorio pattern: posizioni verificate offline con Stockfish 19 (lab.json) e dati già presenti
    const struct = [];
    for (const [type, list] of Object.entries(learn?.structure || {})) {
      if (!['isolated', 'doubled', 'backward', 'passed', 'outpost', 'worst'].includes(type)) continue;
      for (const x of list) if (Array.isArray(x.answer)) struct.push({ id: 'S:' + type + ':' + hash(x.fen + x.color), fen: x.fen, color: x.color, answer: x.answer, type, d: 900 + (x.answer.length > 1 ? 150 : 0) + (type === 'worst' || type === 'outpost' || type === 'backward' ? 200 : 0), kind: 'struct' });
    }
    const L = { cond: (lab?.cond || []).map(x => ({ ...x, kind: 'cond' })), cand: (lab?.cand || []).map(x => ({ ...x, kind: 'cand' })), struct };
    DATA = { all, by, save, threat, blind, vis, lab: L, themes: Object.keys(by) };
    return DATA;
  })();
}
let HARD_P = null;
/**
 * Serbatoio della Sfida avanzata: puzzle dell'app più ricchi (più motivi, più mosse) e puzzle difficili verificati
 * con Stockfish 19 (hard.json). Si carica solo quando serve. cx = complessità (mosse da trovare, motivi, mosse tranquille).
 */
export function loadHard() {
  return HARD_P ||= (async () => {
    const D = await loadData(), hard = await j('hard.json');
    const local = [...D.all.values()].filter(x => x.kind === 'line' && x.moves?.length >= 3 && x.topics.length)
      .map(x => ({ ...x, cx: +(Math.ceil(x.moves.length / 2) + 0.8 * Math.min(4, x.topics.length)).toFixed(1) }));
    const ext = (hard || []).map(x => ({ id: x.id, fen: x.fen, moves: x.moves, accept: x.accept || [], d: x.d, topics: x.topics, tags: x.tags || [], cx: x.cx, kind: 'line', hard: true }));
    for (const x of ext) D.all.set(x.id, x);
    return [...local, ...ext];
  })();
}
export const data = () => DATA;

/* ---------------- notazione italiana ---------------- */
const IT = { N: 'C', B: 'A', R: 'T', Q: 'D', K: 'R' };
export const itSan = san => san ? san.replace(/[NBRQK]/g, c => IT[c]) : '';

/* ---------------- interfaccia ---------------- */
export const $ = s => document.querySelector(s);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
export const pct = x => x == null ? '–' : Math.round(x * 100) + '%';

const P = {
  home: '<path d="M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
  flame: '<path d="M12 3c1 4 5 6 5 11a5 5 0 0 1-10 0c0-2 1-3.5 2-4.5 0 2 1 3 2 3 0-4-1-6 1-9.5z"/>',
  repeat: '<path d="M17 2l4 4-4 4"/><path d="M3 11V9a3 3 0 0 1 3-3h15"/><path d="M7 22l-4-4 4-4"/><path d="M21 13v2a3 3 0 0 1-3 3H3"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  scan: '<path d="M3 7V5a2 2 0 0 1 2-2h2M17 3h2a2 2 0 0 1 2 2v2M21 17v2a2 2 0 0 1-2 2h-2M7 21H5a2 2 0 0 1-2-2v-2"/><path d="M7 12h10"/>',
  shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M9 12l2 2 4-4"/>',
  flag: '<path d="M5 21V4M5 4h11l-2 4 2 4H5"/>',
  swords: '<path d="M14.5 17.5L3 6V3h3l11.5 11.5"/><path d="M13 19l6-6M16 16l4 4M19 21l2-2"/><path d="M9.5 17.5L21 6V3h-3L6.5 14.5"/><path d="M11 19l-6-6M8 16l-4 4M5 21l-2-2"/>',
  chart: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 6-7"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  x: '<path d="M18 6L6 18M6 6l12 12"/>',
  bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  play: '<path d="M7 4l13 8-13 8z"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  bulb: '<path d="M9 18h6M10 22h4"/><path d="M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  flip: '<path d="M7 4v16M7 4l-3 3M7 4l3 3M17 20V4M17 20l-3-3M17 20l3-3"/>',
  left: '<path d="M15 18l-6-6 6-6"/>', right: '<path d="M9 18l6-6-6-6"/>', first: '<path d="M18 18l-6-6 6-6M7 6v12"/>', last: '<path d="M6 18l6-6-6-6M17 6v12"/>',
  right: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  help: '<circle cx="12" cy="12" r="9"/><path d="M9.5 9a2.5 2.5 0 0 1 5 .5c0 1.5-2.5 2-2.5 3.5M12 17h.01"/>',
  brain: '<path d="M9 4a3 3 0 0 0-3 3 3 3 0 0 0-2 5 3 3 0 0 0 2 5 3 3 0 0 0 6 1V5a3 3 0 0 0-3-1zM15 4a3 3 0 0 1 3 3 3 3 0 0 1 2 5 3 3 0 0 1-2 5 3 3 0 0 1-6 1"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  pause: '<path d="M8 5v14M16 5v14"/>',
  up: '<path d="M12 19V5M5 12l7-7 7 7"/>',
  sync: '<path d="M21 12a9 9 0 0 1-15.5 6.3L3 16"/><path d="M3 12a9 9 0 0 1 15.5-6.3L21 8"/><path d="M21 3v5h-5M3 21v-5h5"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13"/><circle cx="3.5" cy="6" r="1"/><circle cx="3.5" cy="12" r="1"/><circle cx="3.5" cy="18" r="1"/>',
  map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
};
export const icon = (n, cls = '') => `<svg class="i ${cls}" viewBox="0 0 24 24" aria-hidden="true">${P[n] || ''}</svg>`;

let toastT = 0;
export function toast(msg, ms = 2400) {
  document.querySelector('.toast')?.remove(); clearTimeout(toastT);
  const d = document.createElement('div'); d.className = 'toast'; d.setAttribute('role', 'status'); d.textContent = msg; document.body.appendChild(d);
  toastT = setTimeout(() => d.remove(), ms);
}

/* ---------------- suoni (sintetizzati, niente file) ---------------- */
let AC = null;
export function sound(kind) {
  if (!S.pr.sound) return;
  try {
    AC ||= new (window.AudioContext || window.webkitAudioContext)();
    const t = AC.currentTime, o = AC.createOscillator(), g = AC.createGain();
    const spec = { move: [420, .05, 'triangle', .18], cap: [260, .07, 'square', .12], ok: [660, .16, 'sine', .22], bad: [180, .22, 'sawtooth', .12], tick: [880, .03, 'sine', .08], end: [520, .3, 'sine', .2] }[kind] || [440, .05, 'sine', .1];
    o.type = spec[2]; o.frequency.setValueAtTime(spec[0], t);
    if (kind === 'ok') o.frequency.exponentialRampToValueAtTime(990, t + .14);
    if (kind === 'bad') o.frequency.exponentialRampToValueAtTime(120, t + .2);
    g.gain.setValueAtTime(spec[3], t); g.gain.exponentialRampToValueAtTime(0.001, t + spec[1]);
    o.connect(g).connect(AC.destination); o.start(t); o.stop(t + spec[1] + .02);
  } catch { }
}

/** Foglio modale. Restituisce la funzione per chiuderlo. */
export function sheet(html, onMount) {
  const d = document.createElement('div'); d.className = 'sheet'; d.innerHTML = `<div class="pan" role="dialog" aria-modal="true">${html}</div>`;
  const close = () => { d.remove(); document.removeEventListener('keydown', key); };
  const key = e => { if (e.key === 'Escape') close(); };
  d.addEventListener('click', e => { if (e.target === d) close(); });
  document.addEventListener('keydown', key);
  document.body.appendChild(d); onMount?.(d.firstChild, close);
  return close;
}
export function confirmBox(title, text, yes = 'Sì', no = 'Annulla') {
  return new Promise(res => {
    sheet(`<h2>${esc(title)}</h2><p class="muted">${esc(text)}</p><div class="acts"><button class="btn" data-no>${esc(no)}</button><button class="btn pri" data-yes>${esc(yes)}</button></div>`, (p, close) => {
      p.querySelector('[data-yes]').onclick = () => { close(); res(true); };
      p.querySelector('[data-no]').onclick = () => { close(); res(false); };
    });
  });
}
