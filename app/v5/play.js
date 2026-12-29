// Gioca contro Stockfish 19 e analizza le partite.
import { Chess } from '../chess.js';
import { Board } from './board.js';
import { Engine, winP, fmtScore } from './engine.js';
import { S, LS, save, savePrefs, itSan, esc, icon, pct, sound, toast, confirmBox } from './core.js';
import * as C from './coach5.js';
import { Clock, fmt } from '../src/core/clock.js';
import { gameStatus } from '../src/core/rules.js';
import { engineSetup, goCommand, thinkTime, pickMove, levelName } from '../src/engine/strength.js';
import { moveIdeas } from '../src/review/explain.js';
import { newCard } from '../src/train/srs.js';

const main = () => document.getElementById('main');
const goHome = () => window.dispatchEvent(new CustomEvent('sf:nav', { detail: 'play' }));
const uciObj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
let ENG = null;

/** Motore condiviso: completo se scelto e disponibile, altrimenti Lite. */
export async function engine(onStatus) {
  ENG ||= new Engine();
  const want = S.pr.engine === 'full' ? 'full' : 'lite';
  if (ENG.w && ENG.kind === want) return ENG;
  try { await ENG.load(want, f => onStatus?.(`Scarico Stockfish 19 completo… ${Math.round(f * 100)}%`)); }
  catch (e) {
    if (want !== 'full') throw e;
    toast('Motore completo non disponibile: uso Stockfish 19 Lite');
    S.pr.engine = 'lite'; savePrefs(); await ENG.load('lite');
  }
  return ENG;
}
function checkSq(g) { if (!g.inCheck()) return null; for (const r of g.board()) for (const s of r) if (s && s.type === 'k' && s.color === g.turn()) return s.square; return null; }

/* ================= GIOCA ================= */

const TCS = [
  { id: '3+2', n: '3+2', base: 180, inc: 2 }, { id: '10+0', n: '10 min', base: 600, inc: 0 }, { id: '15+10', n: '15+10', base: 900, inc: 10 },
  { id: '30+0', n: '30 min', base: 1800, inc: 0 }, { id: 'none', n: 'Libera', base: null, inc: 0 },
];
const games = () => LS.get('games5') || [];

export function playHTML() {
  const p = S.pr, elo = p.elo || Math.max(600, Math.round(S.st.mu / 100) * 100), col = p.col || 'r', tc = p.tc || '10+0';
  const list = games().slice(-8).reverse();
  return `<div class="view">
    <div class="card">
      <div class="head"><h2>Nuova partita</h2><span class="tag info">Stockfish 19</span></div>
      <div><div class="row"><span class="cap grow">Avversario</span><span class="num" style="font-size:26px" id="eloV">${elo}</span></div>
        <input type="range" min="400" max="3200" step="50" value="${elo}" id="elo" aria-label="Forza dell’avversario">
        <div class="row"><span class="dim" style="font-size:13px" id="eloN">${esc(levelName(elo))}</span><span class="grow"></span><span class="dim" style="font-size:13px">Il tuo livello di allenamento: ${Math.round(S.st.mu)}</span></div></div>
      <div><span class="cap">Colore</span><div class="seg" style="margin-top:6px" id="col">${[['w', 'Bianco'], ['r', 'A caso'], ['b', 'Nero']].map(([k, n]) => `<button data-v="${k}" aria-pressed="${col === k}">${n}</button>`).join('')}</div></div>
      <div><span class="cap">Tempo</span><div class="seg" style="margin-top:6px" id="tc">${TCS.map(t => `<button data-v="${t.id}" aria-pressed="${tc === t.id}">${t.n}</button>`).join('')}</div></div>
      <button class="btn pri big" id="go">${icon('play')} Gioca</button>
    </div>
    <div class="card"><div class="head"><h2>Le tue partite</h2><span class="dim" style="font-size:13px">${games().length}</span></div>
      ${list.length ? `<div class="list">${list.map((g, i) => `<button class="li" data-g="${games().length - 1 - i}"><span class="ico">${icon(g.res === '1/2-1/2' ? 'flag' : (g.res === '1-0') === (g.me === 'w') ? 'trophy' : 'x')}</span><span class="t"><b>${g.res === '1/2-1/2' ? 'Patta' : (g.res === '1-0') === (g.me === 'w') ? 'Vittoria' : 'Sconfitta'} con ${g.me === 'w' ? 'il Bianco' : 'il Nero'}</b><small>Stockfish ${g.elo} · ${esc(g.tc)} · ${new Date(g.t).toLocaleDateString('it-IT')} · ${esc(g.why || '')}</small></span>${icon('search', 's')}</button>`).join('')}</div>` : '<p class="empty">Ancora nessuna partita. Le partite finite si salvano qui e si analizzano con un tocco.</p>'}
    </div></div>`;
}
export function playMount() {
  const r = main();
  const elo = r.querySelector('#elo');
  elo.oninput = () => { r.querySelector('#eloV').textContent = elo.value; r.querySelector('#eloN').textContent = levelName(+elo.value); };
  for (const id of ['col', 'tc']) r.querySelectorAll(`#${id} button`).forEach(b => b.onclick = () => { r.querySelectorAll(`#${id} button`).forEach(x => x.setAttribute('aria-pressed', x === b)); });
  r.querySelector('#go').onclick = () => {
    const col = r.querySelector('#col [aria-pressed="true"]').dataset.v, tc = r.querySelector('#tc [aria-pressed="true"]').dataset.v;
    S.pr.elo = +elo.value; S.pr.col = col; S.pr.tc = tc; savePrefs();
    startGame(+elo.value, col === 'r' ? (Math.random() < .5 ? 'w' : 'b') : col, TCS.find(t => t.id === tc));
  };
  r.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = games()[+b.dataset.g]; window.dispatchEvent(new CustomEvent('sf:analyze', { detail: { pgn: g.pgn, me: g.me } })); });
}

let G = null;
async function startGame(elo, me, tc) {
  document.body.classList.add('focus'); window.scrollTo(0, 0);
  const g = new Chess();
  G = { g, me, elo, tc, clock: new Clock(tc.base == null ? null : tc.base * 1000, tc.inc * 1000), over: false, thinking: false, tk: 0 };
  main().innerHTML = `<div class="drill">
    <div class="dhead"><button class="x" id="gx" aria-label="Esci">${icon('x')}</button><span class="cap grow">Contro Stockfish 19 · ${elo}</span><button class="x" id="gflip" aria-label="Gira la scacchiera">${icon('flip')}</button></div>
    <div style="display:flex;flex-direction:column;gap:8px">
      <div class="pbar"><span class="av">SF</span><span class="nm">Stockfish 19<small>${esc(levelName(elo))}</small></span><span class="clock" id="ck-op"></span></div>
      <div class="bwrap"><div id="bd"></div></div>
      <div class="pbar"><span class="av" style="background:var(--acc);color:var(--acc-ink)">TU</span><span class="nm">Tu<small>${Math.round(S.st.mu)}</small></span><span class="clock" id="ck-me"></span></div>
    </div>
    <div class="task">
      <div class="tbox"><div class="row"><span class="cap grow" id="gst">Tocca a te</span><span id="gspin"></span></div><div class="moves" id="mv"></div></div>
      <div class="acts"><button class="btn" id="gres">${icon('flag', 's')} Abbandona</button></div>
    </div></div>`;
  const b = new Board(document.getElementById('bd'), { coords: S.pr.coords, dests: sq => (!G || G.over || G.thinking || G.g.turn() !== G.me) ? [] : G.g.moves({ square: sq, verbose: true }).map(m => m.to), onMove: (f, t, p) => userMove(f + t + (p || '')) });
  G.b = b; b.setFlip(me === 'b'); b.set(g.fen(), { animate: false }); b.lock(false);
  document.getElementById('gx').onclick = async () => { if (G.over || G.g.history().length < 2 || await confirmBox('Uscire dalla partita?', 'La partita conta come abbandonata e viene salvata.', 'Esci', 'Resta')) { if (!G.over && G.g.history().length >= 2) end({ resign: G.me }); quitGame(); } };
  document.getElementById('gflip').onclick = () => b.setFlip(!b.flip);
  document.getElementById('gres').onclick = async () => { if (!G.over && await confirmBox('Abbandonare?', 'La partita viene salvata e puoi analizzarla.', 'Abbandona', 'Continua')) end({ resign: G.me }); };
  G.tk = setInterval(clockTick, 200); clockTick();
  try { document.getElementById('gspin').innerHTML = '<span class="spin"></span>'; await engine(t => { document.getElementById('gst').textContent = t; }); } catch { toast('Il motore non si avvia'); }
  document.getElementById('gspin').innerHTML = '';
  if (G.me === 'b') { G.clock.start('w', performance.now()); engineMove(); } else status();
}
function quitGame() { if (G) clearInterval(G.tk); G = null; document.body.classList.remove('focus'); goHome(); }
function clockTick() {
  if (!G) return;
  const t = performance.now(), c = G.clock;
  for (const [id, col] of [['ck-me', G.me], ['ck-op', G.me === 'w' ? 'b' : 'w']]) {
    const el = document.getElementById(id); if (!el) continue;
    const ms = c.remaining(col, t);
    el.textContent = ms == null ? '∞' : fmt(ms);
    el.className = 'clock' + (c.running && c.turn === col && !G.over ? ' on' : '') + (ms != null && ms < 20000 ? ' low' : '');
  }
  if (!G.over) { const f = c.flagged(t); if (f) end({ flag: f }); }
}
function movesHTML(g) {
  const h = g.history(); let s = '';
  for (let i = 0; i < h.length; i++) { if (i % 2 === 0) s += `<span class="n">${i / 2 + 1}.</span>`; s += `<button tabindex="-1" class="${i === h.length - 1 ? 'cur' : ''}">${esc(itSan(h[i]))}</button>`; }
  return s;
}
function status() {
  const el = document.getElementById('gst'); if (!el || !G) return;
  el.textContent = G.over ? 'Partita finita' : G.g.turn() === G.me ? (G.g.inCheck() ? 'Sei sotto scacco' : 'Tocca a te') : 'Stockfish pensa…';
  const mv = document.getElementById('mv'); if (mv) { mv.innerHTML = movesHTML(G.g); mv.scrollTop = mv.scrollHeight; }
}
function apply(uci) {
  const mv = G.g.move(uciObj(uci));
  const t = performance.now();
  if (!G.clock.running) G.clock.start(G.g.turn() === 'w' ? 'b' : 'w', t);
  G.clock.press(t);
  G.b.set(G.g.fen(), { last: [mv.from, mv.to], check: checkSq(G.g) });
  sound(mv.captured ? 'cap' : 'move');
  const st = gameStatus(G.g); if (st.over) { end({}, st); return true; }
  status(); return false;
}
function userMove(uci) { if (!G || G.over) return; try { if (apply(uci)) return; } catch { return; } engineMove(); }
async function engineMove() {
  if (!G || G.over) return;
  G.thinking = true; G.b.lock(true); status();
  const myG = G, fen = G.g.fen(), legal = G.g.moves({ verbose: true }).map(m => m.from + m.to + (m.promotion || ''));
  const t0 = performance.now();
  const ms = thinkTime({ remainingMs: G.clock.remaining(G.g.turn(), t0), incMs: G.tc.inc * 1000, legal: legal.length, ply: G.g.history().length });
  let uci = legal[0];
  try {
    const e = await engine(); await e.setup(engineSetup(G.elo));
    const lines = await e.search(fen, goCommand(G.elo, ms));
    uci = pickMove(lines || [], G.elo, Math.random, legal) || legal[0];
  } catch { }
  const wait = ms - (performance.now() - t0); if (wait > 0) await new Promise(r => setTimeout(r, wait));
  if (G !== myG || G.over) return;
  G.thinking = false;
  if (!apply(uci)) { G.b.lock(false); status(); }
}
function end(ev, st0) {
  if (!G || G.over) return;
  const st = st0 || gameStatus(G.g, ev);
  G.over = true; G.clock.stop(performance.now()); G.b.lock(true); clockTick(); status(); sound('end');
  G.g.header('White', G.me === 'w' ? 'Tu' : 'Stockfish 19 (' + G.elo + ')', 'Black', G.me === 'b' ? 'Tu' : 'Stockfish 19 (' + G.elo + ')', 'Result', st.result, 'Date', new Date().toISOString().slice(0, 10).replace(/-/g, '.'));
  const pgn = G.g.pgn();
  const list = games(); list.push({ t: Date.now(), pgn, me: G.me, elo: G.elo, tc: G.tc.n, res: st.result, why: st.reason });
  LS.set('games5', list.slice(-40));
  const win = st.winner === G.me, draw = st.result === '1/2-1/2';
  const card = document.createElement('div'); card.className = 'sheet';
  card.innerHTML = `<div class="pan" role="dialog" aria-modal="true" style="text-align:center;align-items:center">
    <span class="ico" style="width:64px;height:64px;border-radius:18px;color:${win ? 'var(--acc)' : draw ? 'var(--info)' : 'var(--bad)'}">${icon(win ? 'trophy' : draw ? 'flag' : 'x')}</span>
    <h2 style="font-family:var(--num);font-size:40px;text-transform:uppercase">${win ? 'Vittoria' : draw ? 'Patta' : 'Sconfitta'}</h2>
    <p class="muted">${esc(st.reason || '')} · ${st.result}</p>
    <button class="btn pri big" id="ga">${icon('search')} Analizza la partita</button>
    <div class="acts" style="width:100%"><button class="btn" id="gr">${icon('repeat', 's')} Rivincita</button><button class="btn" id="gc">Chiudi</button></div></div>`;
  document.body.appendChild(card);
  const meCol = G.me, elo = G.elo, tc = G.tc;
  card.querySelector('#ga').onclick = () => { card.remove(); quitGame(); window.dispatchEvent(new CustomEvent('sf:analyze', { detail: { pgn, me: meCol, auto: true } })); };
  card.querySelector('#gr').onclick = () => { card.remove(); clearInterval(G.tk); startGame(elo, meCol === 'w' ? 'b' : 'w', tc); };
  card.querySelector('#gc').onclick = () => card.remove();
}

/* ================= ANALISI ================= */

let A = null; // { pgn, me, plies:[{fen, uci, san, best:[lines]}], ev:[] , i }
export function analyzeHTML() {
  if (A && A.done) return reviewHTML();
  const list = games().slice(-6).reverse();
  return `<div class="view">
    <div class="card"><div class="head"><h2>Analizza una partita</h2><span class="tag info">Stockfish 19</span></div>
      <p class="muted">Incolla il PGN di una partita (da Chess.com, Lichess o giocata qui). Ogni errore viene spiegato e diventa un esercizio del tuo ripasso.</p>
      <textarea id="pgn" placeholder="[Event ...]\n1. e4 e5 2. Cf3 ..." aria-label="PGN">${esc(A?.pgn || '')}</textarea>
      <div><span class="cap">Tu eri</span><div class="seg" style="margin-top:6px" id="me">${[['w', 'Bianco'], ['b', 'Nero'], ['', 'Entrambi']].map(([k, n]) => `<button data-v="${k}" aria-pressed="${(A?.me ?? 'w') === k}">${n}</button>`).join('')}</div></div>
      <button class="btn pri big" id="an">${icon('search')} Analizza</button>
      <div id="anp"></div>
    </div>
    ${list.length ? `<div class="card"><h2>Partite giocate qui</h2><div class="list">${list.map((g, i) => `<button class="li" data-g="${games().length - 1 - i}"><span class="t"><b>${g.res} · con ${g.me === 'w' ? 'il Bianco' : 'il Nero'}</b><small>Stockfish ${g.elo} · ${new Date(g.t).toLocaleDateString('it-IT')}</small></span>${icon('right', 's')}</button>`).join('')}</div></div>` : ''}
  </div>`;
}
export function analyzeMount() {
  const r = main();
  if (A && A.done) return reviewMount();
  r.querySelectorAll('#me button').forEach(b => b.onclick = () => r.querySelectorAll('#me button').forEach(x => x.setAttribute('aria-pressed', x === b)));
  r.querySelector('#an').onclick = () => runAnalysis(r.querySelector('#pgn').value, r.querySelector('#me [aria-pressed="true"]').dataset.v);
  r.querySelectorAll('[data-g]').forEach(b => b.onclick = () => { const g = games()[+b.dataset.g]; runAnalysis(g.pgn, g.me); });
}
export function analyzeRequest(d) { A = { pgn: d.pgn, me: d.me, done: false }; if (d.auto) setTimeout(() => runAnalysis(d.pgn, d.me), 50); }

function parsePgn(txt) {
  const g = new Chess();
  try { g.loadPgn(txt.trim()); } catch {
    // PGN senza intestazioni o con commenti strani: si prova a leggere solo le mosse
    const body = txt.replace(/\[[^\]]*\]/g, ' ').replace(/\{[^}]*\}/g, ' ').replace(/\([^)]*\)/g, ' ').replace(/\$\d+/g, ' ').replace(/\d+\.(\.\.)?/g, ' ').replace(/(1-0|0-1|1\/2-1\/2|\*)/g, ' ');
    const t = new Chess(); for (const s of body.split(/\s+/).filter(Boolean)) { try { t.move(s.replace(/[CATDR]/g, c => ({ C: 'N', A: 'B', T: 'R', D: 'Q', R: 'K' }[c]))); } catch { break; } }
    if (!t.history().length) return null;
    return t;
  }
  return g;
}
async function runAnalysis(txt, me) {
  const g = parsePgn(txt || ''); const p = document.getElementById('anp');
  if (!g || g.history().length < 2) { if (p) p.innerHTML = '<p class="fb bad"><b>PGN non valido</b></p>'; return; }
  const hist = g.history({ verbose: true }), start = new Chess(g.getHeaders?.().FEN || undefined);
  const plies = []; const w = new Chess(start.fen());
  for (const m of hist) { const fen = w.fen(); w.move(m.san); plies.push({ fen, uci: m.from + m.to + (m.promotion || ''), san: m.san, after: w.fen() }); }
  A = { pgn: txt, me, plies, ev: [], done: false, i: plies.length, head: g.getHeaders?.() || {} };
  const btn = document.getElementById('an'); if (btn) btn.disabled = true;
  if (p) p.innerHTML = `<div class="row"><span class="spin"></span><span class="muted" id="anpt">Avvio il motore…</span></div><div class="bar" style="margin-top:10px"><i id="anpb" style="width:0"></i></div>`;
  let e; try { e = await engine(t => { const x = document.getElementById('anpt'); if (x) x.textContent = t; }); } catch { if (p) p.innerHTML = '<p class="fb bad"><b>Il motore non si avvia</b></p>'; return; }
  await e.setup(['setoption name UCI_LimitStrength value false', 'setoption name MultiPV value 2']);
  const fens = [...plies.map(x => x.fen), plies[plies.length - 1].after];
  const mt = e.kind === 'full' ? 500 : 350;
  for (let k = 0; k < fens.length; k++) {
    const gg = new Chess(fens[k]);
    if (gg.isGameOver()) { A.ev[k] = gg.isCheckmate() ? [{ s: { mate: 0 }, pv: [] }] : [{ s: { cp: 0 }, pv: [] }]; }
    else A.ev[k] = await e.search(fens[k], `go depth 16 movetime ${mt}`) || [];
    const x = document.getElementById('anpt'), b = document.getElementById('anpb');
    if (x) x.textContent = `Analizzo la mossa ${Math.min(k + 1, plies.length)} di ${plies.length}…`; if (b) b.style.width = Math.round(k / (fens.length - 1) * 100) + '%';
  }
  classify(); A.done = true; A.i = 0;
  window.dispatchEvent(new CustomEvent('sf:nav', { detail: 'analyze' }));
}
const LABEL = { best: 'Migliore', good: 'Buona', inacc: 'Imprecisione', mist: 'Errore', blun: 'Errore grave' };
function wp(lines, fen) { // probabilità del Bianco
  const s = lines?.[0]?.s; if (!s) return 0.5;
  const white = fen.split(' ')[1] === 'w';
  if (s.mate === 0) return white ? 0 : 1; // chi muove è matto
  const p = winP(s); return white ? p : 1 - p;
}
function classify() {
  const P = A.plies;
  A.wp = A.ev.map((l, k) => wp(l, k < P.length ? P[k].fen : P[P.length - 1].after));
  A.acc = { w: [], b: [] }; A.cnt = { w: { inacc: 0, mist: 0, blun: 0 }, b: { inacc: 0, mist: 0, blun: 0 } };
  P.forEach((x, k) => {
    const col = x.fen.split(' ')[1], before = col === 'w' ? A.wp[k] : 1 - A.wp[k], after = col === 'w' ? A.wp[k + 1] : 1 - A.wp[k + 1];
    const loss = Math.max(0, before - after), best = A.ev[k]?.[0]?.pv?.[0];
    x.loss = loss; x.best = best; x.alt = A.ev[k]?.[1]?.pv?.[0];
    x.cls = best && x.uci.slice(0, 4) === best.slice(0, 4) ? 'best' : loss >= .3 ? 'blun' : loss >= .2 ? 'mist' : loss >= .1 ? 'inacc' : 'good';
    if (A.cnt[col][x.cls] !== undefined) A.cnt[col][x.cls]++;
    A.acc[col].push(Math.max(0, Math.min(100, 103.1668 * Math.exp(-0.04354 * loss * 100) - 3.1669)));
  });
  const avg = a => a.length ? a.reduce((s, v) => s + v, 0) / a.length : null;
  A.accW = avg(A.acc.w); A.accB = avg(A.acc.b);
  A.key = P.map((x, k) => ({ ...x, k })).filter(x => (x.cls === 'mist' || x.cls === 'blun') && (!A.me || x.fen.split(' ')[1] === A.me));
}
function sanOf(fen, uci) { try { return itSan(new Chess(fen).move(uciObj(uci)).san); } catch { return uci; } }
function reviewHTML() {
  const P = A.plies, me = A.me, mine = me ? A.cnt[me] : null;
  const nm = v => v && v !== '?' ? v : null, name = c => c === 'w' ? (nm(A.head.White) || 'Bianco') : (nm(A.head.Black) || 'Nero');
  return `<div class="view">
    <div class="row"><button class="btn sm" id="anew">${icon('left', 's')} Nuova analisi</button><span class="grow"></span><span class="tag info">${P.length} semimosse</span></div>
    <div class="acc2"><div><span class="num">${A.accW == null ? '–' : Math.round(A.accW)}</span><span>Precisione · ${esc(name('w'))}</span></div><div><span class="num">${A.accB == null ? '–' : Math.round(A.accB)}</span><span>Precisione · ${esc(name('b'))}</span></div></div>
    <div class="drill" style="padding:0">
      <div style="display:flex;flex-direction:column;gap:8px"><div class="evalbar"><i id="evb"></i></div><div class="bwrap"><div id="bd"></div></div>
        <div class="navbtns"><button class="btn" data-n="first" aria-label="Inizio">${icon('first')}</button><button class="btn" data-n="prev" aria-label="Indietro">${icon('left')}</button><button class="btn" data-n="next" aria-label="Avanti">${icon('right')}</button><button class="btn" data-n="last" aria-label="Fine">${icon('last')}</button></div></div>
      <div class="task">
        <div class="tbox" id="exp"></div>
        <div class="tbox"><div class="moves" id="mv" style="max-height:220px"></div></div>
        ${mine ? `<div class="kpis" style="grid-template-columns:repeat(3,1fr)"><div class="kpi"><span class="num" style="color:var(--warn)">${mine.inacc}</span><span>Imprecisioni</span></div><div class="kpi"><span class="num" style="color:#FF9A4D">${mine.mist}</span><span>Errori</span></div><div class="kpi"><span class="num" style="color:var(--bad)">${mine.blun}</span><span>Errori gravi</span></div></div>` : ''}
        <div class="card"><div class="head"><h2>Momenti chiave${me ? ' (tuoi)' : ''}</h2><span class="dim">${A.key.length}</span></div>
          ${A.key.length ? A.key.map(x => `<button class="moment" data-k="${x.k + 1}"><span class="num" style="color:${x.cls === 'blun' ? 'var(--bad)' : '#FF9A4D'}">${Math.floor(x.k / 2) + 1}${x.k % 2 ? '…' : '.'}</span><span><b>${esc(itSan(x.san))} · ${LABEL[x.cls]}</b><small>Meglio ${esc(x.best ? sanOf(x.fen, x.best) : '–')}${x.best ? ': ' + esc(moveIdeas(x.fen, x.best, x.k + 1).join(', ') || 'mossa più solida') : ''}</small></span></button>`).join('') : '<p class="empty">Nessun errore serio: bella partita.</p>'}
          ${A.key.length ? `<button class="btn pri" id="train">${icon('repeat', 's')} ${A.key.length === 1 ? 'Allena questo errore' : `Allena questi ${A.key.length} errori`}</button><p class="note">Diventano esercizi del blocco “Ripasso errori”, a partire dalla prossima sessione.</p>` : ''}
        </div>
      </div></div></div>`;
}
let RB = null;
function reviewMount() {
  const r = main();
  RB = new Board(document.getElementById('bd'), { coords: S.pr.coords, dests: () => [] });
  RB.setFlip(A.me === 'b'); RB.lock(true);
  r.querySelector('#anew').onclick = () => { A = { pgn: A.pgn, me: A.me, done: false }; window.dispatchEvent(new CustomEvent('sf:nav', { detail: 'analyze' })); };
  r.querySelectorAll('[data-n]').forEach(b => b.onclick = () => { const n = A.plies.length; A.i = { first: 0, prev: Math.max(0, A.i - 1), next: Math.min(n, A.i + 1), last: n }[b.dataset.n]; show(); });
  r.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { A.i = +b.dataset.k; show(); window.scrollTo({ top: 0, behavior: 'smooth' }); });
  r.querySelector('#train')?.addEventListener('click', trainErrors);
  r.querySelector('#mv').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { A.i = +b.dataset.i; show(); } };
  show();
}
function show() {
  const P = A.plies, i = A.i, fen = i < P.length ? P[i].fen : P[P.length - 1].after;
  const last = i > 0 ? P[i - 1] : null;
  const err = last && ['inacc', 'mist', 'blun'].includes(last.cls) && last.best;
  if (err) { const pv = i > 1 ? P[i - 2] : null; RB.set(last.fen, { last: pv ? [pv.uci.slice(0, 2), pv.uci.slice(2, 4)] : null, check: checkSq(new Chess(last.fen)) }); } // sugli errori: la posizione prima della mossa
  else RB.set(fen, { last: last ? [last.uci.slice(0, 2), last.uci.slice(2, 4)] : null, check: checkSq(new Chess(fen)) });
  const lines = A.ev[i];
  if (err) RB.arrows([[last.uci.slice(0, 2), last.uci.slice(2, 4), '#FF5C61'], [last.best.slice(0, 2), last.best.slice(2, 4), '#3DDC84']]);
  else if (lines?.[0]?.pv?.length && i < P.length) RB.arrows([[lines[0].pv[0].slice(0, 2), lines[0].pv[0].slice(2, 4), '#3DDC84']]);
  document.getElementById('evb').style.width = Math.round((A.wp[i] ?? .5) * 100) + '%';
  let mv = '';
  P.forEach((x, k) => { if (k % 2 === 0) mv += `<span class="n">${k / 2 + 1}.</span>`; mv += `<button data-i="${k + 1}" class="${k + 1 === i ? 'cur ' : ''}${x.cls}">${esc(itSan(x.san))}</button>`; });
  const m = document.getElementById('mv'); m.innerHTML = mv; m.querySelector('.cur')?.scrollIntoView({ block: 'nearest' });
  const ex = document.getElementById('exp');
  if (!last) { ex.innerHTML = `<span class="cap">Posizione iniziale</span><p>Usa le frecce o tocca una mossa. Freccia verde: la mossa migliore secondo Stockfish 19. Sugli errori vedi la posizione di prima: in rosso la mossa giocata, in verde quella giusta.</p>`; return; }
  const k = i - 1, white = last.fen.split(' ')[1] === 'w', sc = A.ev[i]?.[0]?.s;
  const evTxt = sc ? fmtScore(sc, fen.split(' ')[1] === 'w') : '';
  const ideas = moveIdeas(last.fen, last.uci, k + 1);
  const bestIdeas = last.best && last.cls !== 'best' ? moveIdeas(last.fen, last.best, k + 1) : [];
  const col = { best: 'ok', good: 'info', inacc: 'warn', mist: 'warn', blun: 'bad' }[last.cls];
  ex.innerHTML = `<div class="row"><span class="tag ${col}">${LABEL[last.cls]}</span><span class="grow"></span><span class="num" style="font-size:18px">${esc(evTxt)}</span></div>
    <h2>${Math.floor(k / 2) + 1}${white ? '.' : '…'} ${esc(itSan(last.san))}</h2>
    ${ideas.length ? `<p>La mossa ${esc(ideas.join(', '))}.</p>` : ''}
    ${last.cls === 'inacc' || last.cls === 'mist' || last.cls === 'blun' ? `<p>Probabilità di vittoria persa: <b>${Math.round(last.loss * 100)}%</b>. Meglio <b>${esc(sanOf(last.fen, last.best))}</b>${bestIdeas.length ? ', che ' + esc(bestIdeas.join(', ')) : ''}.</p>` : ''}`;
}
function trainErrors() {
  const now = Date.now(); let n = 0;
  for (const x of A.key) {
    if (!x.best) continue;
    const id = 'G' + x.fen.split(' ').slice(0, 4).join('').replace(/\//g, '') + x.best;
    if (S.st.cards[id]) continue;
    const src = { id, fen: x.fen, moves: [x.best], accept: x.alt && A.ev[x.k]?.[1] && Math.abs((A.ev[x.k][0].s.cp ?? 0) - (A.ev[x.k][1].s.cp ?? 0)) < 40 ? [x.alt] : [], d: Math.round(S.st.mu), topics: ['partite'], kind: 'line' };
    const c = newCard(id, { topic: 'partite', src, d: src.d });
    S.st.cards = { ...S.st.cards, [id]: { ...c, due: now } }; n++;
  }
  save();
  toast(n ? (n === 1 ? '1 posizione aggiunta al ripasso' : `${n} posizioni aggiunte al ripasso`) : 'Questi errori sono già nel ripasso');
}
