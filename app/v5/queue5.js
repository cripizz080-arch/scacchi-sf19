// Automazione: sincronizzazione con Chess.com e analisi delle partite in coda, in background.
// - un motore separato (Stockfish 19 Lite, oppure completo se scelto), così l'allenamento non si blocca;
// - si ferma da solo quando stai facendo un esercizio o una partita, quando l'app non è visibile o la batteria è scarica;
// - salva i progressi ogni poche posizioni: se la chiudi, riprende da dove era rimasta;
// - ogni partita si analizza una volta sola (versione dell'analisi salvata nella partita).
import { Engine, hasFull } from './engine.js';
import * as DB from './gamedb.js';
import * as CC from './chesscom.js';
import { pliesOf, reviewGame, summarize, gamesFromPgn, AN_VER } from './review5.js';
import { profile, gameBias, cardsFromGame } from './diagnose.js';
export { cardsFromGame };
import { S, LS, save } from './core.js';

export const QUALITY = { fast: { n: 'Rapida', ms: 120, depth: 12 }, normal: { n: 'Normale', ms: 300, depth: 14 }, deep: { n: 'Approfondita', ms: 700, depth: 18 } };
export const prefs = () => Object.assign({ freq: 'day', auto: true, q: 'normal', tcs: ['rapid', 'blitz', 'daily'], rated: false, cards: true, months: 6 }, LS.get('gq5prefs') || {});
export const setPrefs = p => LS.set('gq5prefs', { ...prefs(), ...p });
export const account = () => LS.get('cc5acc') || null;
export const setAccount = a => a ? LS.set('cc5acc', a) : localStorage.removeItem('cc5acc');

let ENG = null, running = false, ctl = null;
const state = { phase: 'idle', msg: '', done: 0, todo: 0, cur: null, err: null };
const emit = () => window.dispatchEvent(new CustomEvent('sf:gq', { detail: { ...state } }));
export const status = () => ({ ...state });
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Si può lavorare adesso senza disturbare? */
async function canRun() {
  if (typeof document === 'undefined') return true;
  if (document.visibilityState === 'hidden') return false;
  if (document.body.classList.contains('focus')) return false; // esercizio o partita in corso
  try { const b = await navigator.getBattery?.(); if (b && !b.charging && b.level < 0.2) return false; } catch { }
  return true;
}
async function waitRun(signal) { while (!(await canRun())) { if (signal.aborted) throw new Error('stop'); state.phase = 'paused'; emit(); await sleep(1500); } }

async function engineFor(q) {
  const want = q === 'deep' && S.pr.engine === 'full' && await hasFull() ? 'full' : 'lite';
  ENG ||= new Engine();
  if (!ENG.w || ENG.kind !== want) await ENG.load(want);
  await ENG.setup(['setoption name UCI_LimitStrength value false', 'setoption name MultiPV value 2', 'setoption name Hash value 16']);
  return ENG;
}

/** Analizza una partita (riprende un'analisi interrotta). */
export async function analyzeGame(g, signal, onProg) {
  const P = pliesOf(g.pgn); if (!P) { g.an = { v: AN_VER, at: Date.now(), bad: true, moves: [] }; await DB.putGames([g]); return g; }
  const me = g.me || 'w', q = prefs().q, Q = QUALITY[q] || QUALITY.normal;
  const part = (await DB.kvGet('anpart:' + g.id)) || { ev: [], q };
  const ev = part.q === q ? part.ev : [];
  const fens = [...P.plies.map(x => x.fen), P.plies[P.plies.length - 1].after];
  // servono le posizioni prima delle mie mosse e quelle dopo (per la risposta): le altre si saltano
  const need = new Set(); P.plies.forEach((p, k) => { if (p.fen.split(' ')[1] === me) { need.add(k); need.add(k + 1); } });
  const e = await engineFor(q);
  let n = 0;
  for (let k = 0; k < fens.length; k++) {
    if (!need.has(k) || ev[k]) continue;
    await waitRun(signal);
    if (signal.aborted) throw new Error('stop');
    const lines = await e.search(fens[k], `go depth ${Q.depth} movetime ${Q.ms}`);
    if (!lines) throw new Error('stop'); // ricerca annullata: non si salva una valutazione finta
    ev[k] = (lines || []).map(l => ({ s: l.s, pv: l.pv.slice(0, 10) }));
    if (!ev[k].length) ev[k] = [{ s: { cp: 0 }, pv: [] }];
    if (++n % 8 === 0) await DB.kvSet('anpart:' + g.id, { ev, q });
    onProg?.(k / fens.length);
  }
  // posizioni finali già decise (matto o stallo): il motore non dà linee
  for (let k = 0; k < fens.length; k++) if (need.has(k) && (!ev[k] || !ev[k].length)) ev[k] = [{ s: { cp: 0 }, pv: [] }];
  const moves = reviewGame(P.plies, ev, me, { base: P.base, inc: P.inc });
  g.an = { v: AN_VER, at: Date.now(), q, moves, sum: summarize(moves), clk: P.plies.some(p => p.clk != null) };
  await DB.putGames([g]); await DB.kvSet('anpart:' + g.id, null);
  return g;
}

/** Profilo (riassunto) salvato per la Home e per la sessione automatica. */
export async function refreshProfile() {
  const games = (await DB.allGames()).filter(g => g.an?.moves && !g.an.bad);
  const P = profile(games);
  const lite = { t: Date.now(), games: P.games, bias: gameBias(P), weak: P.weak.slice(0, 8).map(w => ({ ...w, ex: (w.ex || []).slice(0, 2) })) };
  LS.set('gprof5', lite);
  return P;
}

/** Partite che aspettano l'analisi, dalle più recenti, secondo le preferenze. */
export async function pending() {
  const p = prefs();
  return (await DB.allGames()).filter(g => (!g.an || g.an.v < AN_VER) && (g.src !== 'chesscom' || p.tcs.includes(g.tc)) && (!p.rated || g.rated !== false))
    .sort((a, b) => (b.end || 0) - (a.end || 0));
}

/** Sincronizza (se serve o se richiesto) e poi analizza la coda. Una sola esecuzione alla volta. */
export async function run({ force = false, syncOnly = false } = {}) {
  if (running) { if (force) state.wantSync = true; return; }
  running = true; ctl = new AbortController(); state.err = null;
  const signal = ctl.signal;
  try {
    const acc = account(), p = prefs();
    if (acc?.user && (force || CC.syncDue(acc, Date.now(), p.freq))) {
      state.phase = 'sync'; state.msg = 'Cerco nuove partite su Chess.com…'; emit();
      const r = await CC.sync(acc, { put: DB.putGames, has: async id => !!(await DB.getGame(id)) }, { signal, maxMonths: acc.months && Object.keys(acc.months).length ? null : (p.months || null), onProgress: x => { state.msg = `Archivio ${x.month} (${x.i + 1} di ${x.n})`; emit(); } });
      setAccount({ ...acc, months: r.months, last: Date.now(), lastAdded: r.added });
      state.msg = r.added ? `${r.added} partite nuove` : 'Nessuna partita nuova'; emit();
    }
    if (syncOnly) return;
    await mirrorLocal();
    if (!p.auto && !force) return;
    let list = await pending();
    state.todo = list.length; state.done = 0; emit();
    for (const g of list) {
      if (signal.aborted) break;
      state.phase = 'analyze'; state.cur = g.id; state.msg = `Analizzo la partita con ${g.opp?.name || '?'}…`; emit();
      await analyzeGame(g, signal, f => { state.frac = f; emit(); });
      if (prefs().cards) { const r = cardsFromGame(g, S.st); if (r.n) { S.st.cards = r.cards; save(); } }
      state.done++;
      if (state.done % 3 === 0 || state.done === list.length) await refreshProfile();
      emit();
    }
    if (state.done) await refreshProfile();
    state.phase = 'idle'; state.cur = null; state.msg = state.done ? `${state.done} partite analizzate` : state.msg; emit();
  } catch (e) {
    if (e.message === 'stop' || e.kind === 'abort') { state.phase = 'stopped'; state.msg = 'Interrotto: riprende la prossima volta'; }
    else { state.phase = 'error'; state.err = e.message || String(e); state.msg = e.message || 'Errore'; }
    emit();
  } finally { running = false; ctl = null; if (['sync', 'analyze', 'paused'].includes(state.phase)) { state.phase = 'idle'; emit(); } }
}
export function stop() { ctl?.abort(); ENG?.stop?.(); }
export const isRunning = () => running;

/** Le partite giocate qui contro Stockfish entrano nell'archivio (copia: l'elenco originale resta com'è). */
export async function mirrorLocal() {
  const loc = LS.get('games5') || [], out = [];
  for (const x of loc) {
    const id = 'sf19:' + x.t; if (!x.pgn || await DB.getGame(id)) continue;
    const r = /1-0/.test(x.res) ? 'w' : /0-1/.test(x.res) ? 'b' : null;
    out.push({ id, src: 'sf19', url: null, end: x.t, tc: 'sf19', tcs: '', rated: false, me: x.me, res: r ? (r === x.me ? 'W' : 'L') : 'D', how: null, myRating: null, opp: { name: 'Stockfish ' + x.elo, rating: x.elo }, eco: null, pgn: x.pgn, an: null });
  }
  if (out.length) await DB.putGames(out);
  return out.length;
}

/** Importazione manuale: uno o più PGN incollati (anche tutti insieme). Nessun doppione. */
export async function importPgn(text, me, tc = 'pgn') {
  const out = [];
  for (const g of gamesFromPgn(text, me, tc)) if (!(await DB.getGame(g.id))) out.push(g);
  await DB.putGames(out);
  return out.length;
}

/** Avvio automatico all'apertura dell'app (dopo qualche secondo, per non rallentare la prima schermata). */
export function autoStart() {
  setTimeout(() => { if (account() || prefs().auto) run().catch(() => { }); }, 6000);
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && !running) setTimeout(() => run().catch(() => { }), 3000); });
}
