// La sessione automatica: blocchi, intermezzi, esercizi, resoconto.
import { Chess } from '../chess.js';
import { Board } from './board.js';
import * as C from './coach5.js';
import { S, LS, save, loadData, loadHard, data, itSan, esc, icon, pct, sound, confirmBox, toast } from './core.js';
import { TIERS, tierPool, tierTarget } from './plan5.js';
import { TACTIC_THEORY } from '../src/train/tactics.js';
import { dueCards } from '../src/train/srs.js';
import * as Lab from './lab.js';
import * as L from './lab5.js';

let SES = null, PZ = null, board = null, tickT = 0, nextT = 0;
const main = () => document.getElementById('main');
const goHome = () => window.dispatchEvent(new CustomEvent('sf:home'));
const now = () => Date.now();
const MODE_N = { tac: 'Tattica continua', calc: 'Calcolo alla cieca', threat: 'Minacce e difesa', review: 'I miei errori', lab: 'Laboratorio pattern', hard: 'Sfida avanzata' };

/* ---------------- avvio ---------------- */

export function hasResume() {
  const x = LS.get('pro5sess');
  return x && now() - x.saved < 8 * 3600e3 && x.bi < x.plan.blocks.length ? x : null;
}
export async function previewPlan(min) {
  const D = await loadData();
  return C.planSession(S.st, { min, now: now(), themes: D.themes, bias: LS.get('gprof5')?.bias || null, have: { calc: D.blind.length > 0, vis: D.vis.length > 0, threat: D.threat.length > 0, lab: D.lab.cond.length > 0 } });
}
export async function startSession(min) {
  const plan = await previewPlan(min);
  SES = { mode: 'plan', plan, bi: 0, ii: 0, res: [], off: {}, mu0: S.st.mu, t0: now(), used: [], fi: 0 };
  enter(); inter();
}
export async function resumeSession() {
  const x = hasResume(); if (!x) return startSession(S.pr.min);
  await loadData();
  SES = { ...x, t0: now() - (x.elapsed || 0) };
  enter(); inter();
}
/** Sessione di una priorità del piano personale (plan5.sessionFor). */
export async function startPlanned(plan) {
  await loadData(); if (plan.blocks.some(b => b.k === 'hard')) await loadHard();
  SES = { mode: 'plan', plan, pri: plan.pri, bi: 0, ii: 0, res: [], off: {}, mu0: S.st.mu, t0: now(), used: [], fi: 0 };
  enter(); inter();
}
export async function startFree(mode, labKind = null) {
  await loadData();
  if (mode === 'hard') await loadHard();
  const k = { tac: 'test', calc: 'calc', threat: 'threat', review: 'review', lab: 'lab', hard: 'hard' }[mode];
  if (mode === 'review' && !Object.keys(S.st.cards || {}).length) { toast('Nessun errore da ripassare: ottimo!'); return; }
  SES = { mode: 'free', free: mode, labKind, plan: { min: 0, blocks: [mode === 'hard' ? { k, n: Infinity, tier: labKind || 'adv' } : { k, n: Infinity }], focus: [] }, bi: 0, ii: 0, res: [], off: {}, mu0: S.st.mu, t0: now(), used: [], fi: 0 };
  enter(); next();
}
function enter() { document.body.classList.add('focus'); window.scrollTo(0, 0); clearInterval(tickT); tickT = setInterval(tick, 500); }
function leave() { PZ?.unmount?.(); document.body.classList.remove('focus'); clearInterval(tickT); clearTimeout(nextT); SES = null; PZ = null; board = null; }
function persist() {
  if (!SES || SES.mode !== 'plan') return;
  LS.set('pro5sess', { mode: 'plan', plan: SES.plan, pri: SES.pri || null, bi: SES.bi, ii: SES.ii, res: SES.res, off: SES.off, mu0: SES.mu0, used: SES.used.slice(-200), fi: SES.fi, elapsed: now() - SES.t0, saved: now() });
}

/* ---------------- intermezzo fra i blocchi ---------------- */

function inter() {
  clearTimeout(nextT);
  const b = SES.plan.blocks[SES.bi], info = C.BLOCKS[b.k], N = SES.plan.blocks.length;
  const extra = (b.k === 'focus' ? `<div class="chips">${b.themes.map(t => `<span class="tag acc">${esc(C.themeName(t))}</span>`).join('')}</div>` : '')
    + (b.k === 'hard' ? `<div class="chips"><span class="tag acc">${esc(TIERS[b.tier || 'adv'].n)}</span></div><p class="dim">${esc(TIERS[b.tier || 'adv'].why)}</p>` : '')
    + (SES.pri ? `<p class="note">${icon('map', 's')} Piano: ${esc(SES.pri.title)}</p>` : '');
  const secs = 4;
  main().innerHTML = `<div class="inter" role="status">
    <div class="row"><span class="cap">Blocco ${SES.bi + 1} di ${N}</span><span class="grow"></span><button class="icobtn" data-exit aria-label="Esci">${icon('x')}</button></div>
    <div class="ico" style="width:64px;height:64px;border-radius:18px">${icon(info.icon)}</div>
    <h1>${esc(info.n)}</h1>
    <p>${esc(info.why)}</p>${extra}
    <p class="num" style="font-size:22px;color:var(--fg)">${b.n} esercizi</p>
    <div class="cd"><i style="animation-duration:${secs}s"></i></div>
    <button class="btn pri big" data-go>${icon('play')} Via</button>
  </div>`;
  main().querySelector('[data-go]').onclick = () => next();
  main().querySelector('[data-exit]').onclick = quit;
  nextT = setTimeout(() => next(), secs * 1000);
  persist();
}

/* ---------------- scelta dell'esercizio ---------------- */

async function choose() {
  const D = await loadData(), b = SES.plan.blocks[SES.bi], st = S.st, off = SES.off[b.k] || 0, used = new Set(SES.used);
  const pickFrom = (list, target) => C.pick(list, target + off, st.seen, Math.random, used);
  let it = null, topic = null;
  if (b.k === 'review') {
    const mine = c => !b.origin || c.src?.origin?.w === b.origin; // sessione del piano: solo le posizioni di quella debolezza
    const due = dueCards(st.cards, now()).filter(c => !used.has(c.id) && mine(c));
    const list = due.length ? due : (SES.mode === 'free' || b.origin ? Object.values(st.cards).filter(c => !used.has(c.id) && mine(c)).sort((a, b) => a.due - b.due) : []);
    for (const c of list) {
      if (c.src?.kind === 'lab') { it = Lab.variant({ ...c.src, id: c.id }, D, st, used); topic = 'lab'; break; }
      it = c.src ? { ...c.src, id: c.id } : D.all.get(c.id); if (it) { topic = c.topic || it.topics?.[0]; break; }
    }
    if (!it) { // niente più da ripassare: si passa a un esercizio del tema più debole
      const w = C.weakThemes(st, D.themes, now(), 1)[0]?.t || D.themes[0];
      it = pickFrom(D.by[w], C.targetFor(st, 'focus', w)); topic = w;
    }
  } else if (b.k === 'focus') {
    const t = b.themes[SES.ii % b.themes.length] || D.themes[0];
    it = pickFrom(D.by[t] || [], C.targetFor(st, 'focus', t)); topic = t;
  } else if (b.k === 'hard') {
    // Sfida avanzata: fascia relativa al tuo livello, complessità minima, temi del piano se indicati
    const pool = await loadHard(), tier = b.tier || 'adv';
    let list = tierPool(pool, st.mu, tier);
    if (b.themes?.length) { const f = list.filter(x => x.topics.some(t => b.themes.includes(t))); if (f.length >= 8) list = f; }
    it = C.pick(list, tierTarget(st.mu, tier, off), st.seen, Math.random, used); topic = it?.topics?.[0] || 'combination';
  } else if (b.k === 'warm' || b.k === 'test') {
    const open = C.openThemes(st, D.themes);
    let themes = b.k === 'test' && b.themes?.length ? b.themes.filter(t => D.by[t]?.length) : open;
    if (!themes.length) themes = open;
    if (b.k === 'warm') { const strong = open.filter(t => st.th[t] && st.th[t].n >= 3 && st.th[t].mu >= st.mu - 50); if (strong.length >= 3) themes = strong; }
    const t = themes[Math.floor(Math.random() * themes.length)];
    it = pickFrom(D.by[t], C.targetFor(st, b.k, t)); topic = t;
  } else if (b.k === 'calc') {
    const want = C.calcPlies(st.th.calc?.mu ?? st.mu, off);
    let list = D.blind.filter(x => x.plies === want); if (list.length < 10) list = D.blind;
    it = C.pick(list, C.targetFor(st, 'calc'), st.seen, Math.random, used); topic = 'calc';
  } else if (b.k === 'vis') {
    it = pickFrom(D.vis, C.targetFor(st, 'vis')); topic = 'vis';
  } else if (b.k === 'lab') {
    // interleaving: mai lo stesso tipo di esercizio due volte di fila
    const hv = Lab.have(D);
    const last = SES.labLast;
    for (let k = 0; k < 6 && !it; k++) {
      const av = { ...hv }; if (last && !SES.labKind) av[last] = false;
      if (b.kinds?.length) for (const x of Object.keys(av)) if (!b.kinds.includes(x)) av[x] = false;
      const kind = L.planKinds(st, 1, av, Math.random, SES.labKind)[0] || b.kinds?.find(x => hv[x]) || 'fp';
      it = Lab.build(kind, D, st, used, off);
    }
    if (it) SES.labLast = it.lk; topic = 'lab';
  } else if (b.k === 'threat') {
    const useThreat = SES.ii % 3 !== 2 || !D.save.length;
    it = pickFrom(useThreat ? D.threat : D.save, C.targetFor(st, 'threat')); topic = useThreat ? 'threat' : 'save';
  }
  return it ? { it, topic } : null;
}

/* ---------------- esercizio ---------------- */

async function next() {
  clearTimeout(nextT);
  if (!SES) return;
  const b = SES.plan.blocks[SES.bi];
  if (SES.ii >= b.n) { SES.bi++; SES.ii = 0; if (SES.bi >= SES.plan.blocks.length) return finish(true); return inter(); }
  const c = await choose();
  if (!c) { SES.bi++; SES.ii = 0; if (SES.bi >= SES.plan.blocks.length) return finish(true); return inter(); }
  SES.used.push(c.it.id);
  render(c.it, c.topic, b);
}

function segsHTML() {
  if (SES.mode === 'free') {
    const n = SES.res.length, ok = SES.res.filter(r => r.ok).length;
    return `<span class="cap" style="flex:1">${esc(MODE_N[SES.free])} · <span class="num" style="font-size:16px;color:var(--fg)">${ok}/${n}</span></span>`;
  }
  return `<div class="segs" aria-label="Avanzamento">${SES.plan.blocks.map((bb, i) => `<i><u style="width:${i < SES.bi ? 100 : i === SES.bi ? Math.round(SES.ii / bb.n * 100) : 0}%"></u></i>`).join('')}</div>`;
}

function render(it, topic, b) {
  if (it.kind === 'lab') return renderLab(it, b);
  const g = new Chess(it.kind === 'vis' ? it.fen : it.fen);
  const me = it.kind === 'threat' ? (g.turn() === 'w' ? 'b' : 'w') : g.turn();
  PZ = { it, topic, b, g, me, i: 0, t0: now(), hint: false, over: false, phase: 'main', threatOk: null };
  const showTheme = b.k === 'focus' || (SES.mode === 'free' && SES.free !== 'tac');
  main().innerHTML = `<div class="drill">
    <div class="dhead"><button class="x" data-exit aria-label="Esci">${icon('x')}</button>${segsHTML()}<span class="timer" id="tmr">0:00</span></div>
    <div class="bwrap"><div id="bd"></div></div>
    <div class="task">
      <div class="tbox" id="tbox"></div>
      <div id="fb"></div>
      <div class="acts" id="acts"></div>
      ${showTheme && C.THEME[topic] ? `<p class="note">${icon('target', 's')} ${esc(C.themeName(topic))}</p>` : ''}
    </div></div>`;
  main().querySelector('[data-exit]').onclick = quit;
  board = new Board(document.getElementById('bd'), { onMove, dests, coords: S.pr.coords });
  board.setFlip(me === 'b');
  board.hideDests = it.kind === 'blind' || it.kind === 'vis';
  if (it.kind === 'vis') board.set(it.show, { animate: false });
  else board.set(it.fen, { animate: false });
  board.lock(false);
  setActs([['bulb', 'Suggerimento', hint], ['eye', 'Soluzione', giveUp]]);
  intro();
  // da dove viene l'esercizio (origine diagnostica), visibile prima del tentativo senza svelare la soluzione
  const o = it.origin, why = o ? `Da una tua partita${o.opp ? ' contro ' + esc(o.opp) : ''}${o.end ? ' del ' + new Date(o.end).toLocaleDateString('it-IT') : ''}, mossa ${Math.floor(o.k / 2) + 1}.` : it.hard ? `Sfida avanzata · difficoltà ${it.d} · soluzione verificata da Stockfish 19.` : '';
  if (why) { const n = document.createElement('p'); n.className = 'note'; n.innerHTML = `${icon('help', 's')} ${why}`; $('.task').appendChild(n); }
}

const sideName = c => c === 'w' ? 'il Bianco' : 'il Nero';
const SideTag = c => `<span class="side ${c}"></span>`;

function intro() {
  const { it, me, topic, b } = PZ, t = $('#tbox');
  if (it.kind === 'line') {
    const mateTask = topic === 'mate1' && b.k === 'focus' ? 'Matto in una.' : topic === 'save' ? 'Un tuo pezzo è in pericolo: trova la mossa che non perde nulla.' : 'Trova la mossa più forte e gioca tutta la combinazione.';
    t.innerHTML = `<div class="k">${SideTag(me)}<span class="cap">Tocca ${me === 'w' ? 'al Bianco' : 'al Nero'}</span></div><h2>${mateTask}</h2>`;
  } else if (it.kind === 'threat') {
    t.innerHTML = `<div class="k">${SideTag(me === 'w' ? 'b' : 'w')}<span class="cap">Mossa avversaria</span></div><h2>Guarda la mossa ${me === 'w' ? 'del Nero' : 'del Bianco'}.</h2>`;
    board.lock(true);
    setTimeout(() => {
      if (!PZ || PZ.it !== it) return;
      const mv = PZ.g.move(uciObj(it.setupMove)); sound(mv.captured ? 'cap' : 'move');
      board.set(PZ.g.fen(), { last: [mv.from, mv.to], check: checkSq(PZ.g) });
      PZ.phase = 'see'; PZ.t0 = now();
      t.innerHTML = `<div class="k">${SideTag(me === 'w' ? 'b' : 'w')}<span class="cap">Fase 1 di 2 · la minaccia</span></div><h2>Cosa minaccia ${me === 'w' ? 'il Nero' : 'il Bianco'} con ${itSan(mv.san)}?</h2><p>Muovi tu il suo pezzo: gioca la mossa che vorrebbe fare.</p>`;
      board.lock(false);
    }, 700);
  } else if (it.kind === 'blind') {
    const mine = Math.ceil(it.line.length / 2);
    t.innerHTML = `<div class="k">${SideTag(me)}<span class="cap">Alla cieca · ${mine} ${mine === 1 ? 'mossa' : 'mosse'} tue</span></div><h2>Gioca tutta la variante senza vedere i pezzi muoversi.</h2><p>Le risposte dell’avversario compaiono qui sotto: tienile a mente.</p><div class="blindline" id="bl"></div>`;
    blindLine();
  } else if (it.kind === 'vis') {
    const sg = new Chess(it.show), parts = [];
    for (const u of it.line) { const n = sg.moveNumber(), w = sg.turn() === 'w'; const m = sg.move(uciObj(u)); parts.push((w ? n + '.' : (parts.length ? '' : n + '…')) + itSan(m.san)); }
    t.innerHTML = `<div class="k">${SideTag(me)}<span class="cap">Visualizzazione</span></div><h2>Immagina: ${esc(parts.join(' '))}</h2><p>I pezzi restano dove sono. Dopo queste mosse tocca ${me === 'w' ? 'al Bianco' : 'al Nero'}: ${it.task === 'mate1' ? 'dai matto in una' : 'trova la mossa migliore'}.</p>`;
  }
}
const $ = s => document.querySelector(s);
const uciObj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
function checkSq(g) { if (!g.inCheck()) return null; for (const r of g.board()) for (const s of r) if (s && s.type === 'k' && s.color === g.turn()) return s.square; return null; }
function swapTurn(fen) { const p = fen.split(' '); p[1] = p[1] === 'w' ? 'b' : 'w'; p[3] = '-'; return p.join(' '); }

function dests(sq) {
  if (!PZ || PZ.over) return [];
  let g = PZ.g;
  if (PZ.phase === 'see') { try { g = new Chess(swapTurn(g.fen())); } catch { return []; } }
  else if (g.turn() !== PZ.me) return [];
  try { return g.moves({ square: sq, verbose: true }).map(m => m.to); } catch { return []; }
}

function setActs(list) {
  const a = $('#acts'); if (!a) return;
  a.innerHTML = list.map(([ic, n], i) => `<button class="btn ${i === list.length - 1 && list.length > 1 && /Avanti|Continua|Prossimo/.test(n) ? 'pri' : ''}" data-a="${i}">${icon(ic, 's')} ${esc(n)}</button>`).join('');
  a.querySelectorAll('[data-a]').forEach(b => b.onclick = () => list[+b.dataset.a][2]());
}
function fb(kind, title, text = '') { const f = $('#fb'); if (f) f.innerHTML = `<div class="fb ${kind}" role="status"><b>${esc(title)}</b>${text ? `<p>${text}</p>` : ''}</div>`; }

function onMove(from, to, promo) {
  if (!PZ || PZ.over) return;
  const { it } = PZ;
  const uci = from + to + (promo || '');
  if (it.kind === 'threat') return threatMove(uci);
  if (it.kind === 'blind') return blindMove(uci);
  if (it.kind === 'vis') return visMove(uci);
  return lineMove(uci);
}
const same = (a, b) => a && b && a.slice(0, 4) === b.slice(0, 4) && (a[4] || 'q') === (b[4] || 'q');

function play(g, uci, show = true) {
  const mv = g.move(uciObj(uci));
  if (show) { board.set(g.fen(), { last: [mv.from, mv.to], check: checkSq(g) }); sound(mv.captured ? 'cap' : 'move'); }
  return mv;
}
function matesWith(g, uci) { const t = new Chess(g.fen()); try { t.move(uciObj(uci)); return t.isCheckmate(); } catch { return false; } }

function lineMove(uci) {
  const { it, g } = PZ, exp = it.moves[PZ.i];
  let ok = same(uci, exp), alt = false;
  if (!ok && PZ.i === 0 && (it.accept || []).some(a => same(a, uci))) ok = alt = true;
  if (!ok && matesWith(g, uci)) ok = alt = true;
  if (!ok) return fail(uci);
  play(g, uci); PZ.i++;
  if (alt || PZ.i >= it.moves.length) return solved();
  board.lock(true);
  setTimeout(() => { if (!PZ || PZ.it !== it) return; play(g, it.moves[PZ.i]); PZ.i++; if (PZ.i >= it.moves.length) return solved(); board.lock(false); }, 420);
}

function threatMove(uci) {
  const { it, g } = PZ;
  if (PZ.phase === 'see') {
    const good = [it.threat, ...(it.threatAccept || [])].some(a => same(a, uci));
    PZ.threatOk = good; PZ.tSee = now() - PZ.t0;
    const sg = new Chess(swapTurn(g.fen())); let san = ''; try { san = itSan(sg.move(uciObj(it.threat)).san); } catch { }
    board.arrows([[it.threat.slice(0, 2), it.threat.slice(2, 4), '#FF5C61']]);
    if (good) { sound('ok'); fb('info', 'Sì, è proprio quella', `Minaccia <b>${esc(san)}</b>.`); }
    else { sound('bad'); fb('bad', 'Non è questa la minaccia', `L’avversario vuole <b>${esc(san)}</b> (freccia rossa).`); }
    PZ.phase = 'def'; board.lock(true);
    setTimeout(() => {
      if (!PZ || PZ.it !== it) return;
      $('#tbox').innerHTML = `<div class="k">${SideTag(PZ.me)}<span class="cap">Fase 2 di 2 · la difesa</span></div><h2>Ora fermala: tocca ${PZ.me === 'w' ? 'al Bianco' : 'al Nero'}.</h2>`;
      board.lock(false);
    }, good ? 900 : 1500);
    return;
  }
  const good = [it.moves[0], ...(it.accept || [])].some(a => same(a, uci));
  if (!good) return fail(uci);
  play(g, uci);
  solved(PZ.threatOk === false ? 'half' : true);
}

function blindLine() {
  const el = $('#bl'); if (!el) return;
  const { it } = PZ, sg = new Chess(it.fen), out = [];
  for (let k = 0; k < it.line.length; k++) {
    const m = sg.move(uciObj(it.line[k])), mine = k % 2 === 0;
    if (k < PZ.i) out.push(`<span class="${mine ? 'me' : 'op'}">${esc(itSan(m.san))}</span>`);
    else out.push(`<span class="wait">${mine ? '?' : '…'}</span>`);
  }
  el.innerHTML = out.join('');
}
function blindMove(uci) {
  const { it, g } = PZ, exp = it.line[PZ.i];
  let ok = same(uci, exp), alt = false;
  if (!ok && matesWith(g, uci)) ok = alt = true;
  if (!ok) return fail(uci);
  play(g, uci, false); PZ.i++; sound('move'); blindLine();
  board.flash('ok');
  if (alt || PZ.i >= it.line.length) return solved();
  board.lock(true);
  setTimeout(() => { if (!PZ || PZ.it !== it) return; play(g, it.line[PZ.i], false); PZ.i++; blindLine(); sound('move'); if (PZ.i >= it.line.length) return solved(); board.lock(false); }, 550);
}
function visMove(uci) {
  const { it, g } = PZ;
  const ok = [it.moves[0], ...(it.accept || [])].some(a => same(a, uci)) || matesWith(g, uci);
  if (!ok) return fail(uci);
  board.set(g.fen(), { animate: true });
  setTimeout(() => { if (!PZ || PZ.it !== it) return; play(g, uci); solved(); }, 450);
}

function hint() {
  if (!PZ || PZ.over) return;
  const { it } = PZ;
  let u = it.kind === 'blind' ? it.line[PZ.i] : it.kind === 'threat' ? (PZ.phase === 'see' ? it.threat : it.moves[0]) : it.moves[PZ.i];
  if (!u) return;
  PZ.hint = true;
  if (it.kind === 'blind' || it.kind === 'vis') { const g = PZ.g, p = g.get(u.slice(0, 2)); fb('info', 'Suggerimento', `Muove ${p ? ({ p: 'un pedone', n: 'un cavallo', b: 'un alfiere', r: 'una torre', q: 'la donna', k: 'il re' }[p.type]) : 'un pezzo'} da ${u.slice(0, 2)}.`); }
  else board.setMarks({ good: u.slice(0, 2) });
  const th = TACTIC_THEORY[PZ.topic]; if (th && it.kind === 'line') fb('info', 'Suggerimento', esc(th[1]));
}
function giveUp() { if (!PZ || PZ.over) return; PZ.hint = true; fail(null); }

function solutionText() {
  const { it } = PZ;
  const g = new Chess(it.kind === 'vis' ? it.fen : it.fen);
  if (it.kind === 'threat') { g.move(uciObj(it.setupMove)); return itSan(g.move(uciObj(it.moves[0])).san); }
  const line = it.kind === 'blind' ? it.line : it.kind === 'vis' ? [it.moves[0]] : it.moves;
  const out = []; for (let k = 0; k < line.length; k++) { try { const m = g.move(uciObj(line[k])); out.push(k % 2 === 0 ? `<b>${esc(itSan(m.san))}</b>` : esc(itSan(m.san))); } catch { break; } }
  return out.join(' ');
}
function idea() {
  const th = TACTIC_THEORY[PZ.topic];
  if (th) return `${esc(C.themeName(PZ.topic))}: ${esc(th[0])}`;
  return { calc: 'Calcolare alla cieca significa tenere l’immagine della posizione dopo ogni mossa: conta i pezzi che si sono spostati.', vis: 'Prima di cercare la mossa, “sposta” davvero i pezzi nella tua testa e ricontrolla chi attacca cosa.', threat: 'Prima di ogni tua mossa chiediti: cosa vuole fare l’avversario con la sua ultima mossa?', save: 'Un pezzo attaccato si salva spostandolo, difendendolo o con una contro-minaccia più forte.' }[PZ.topic] || '';
}

function fail(uci) {
  PZ.over = true; board.lock(true); sound('bad'); board.flash('bad');
  if (uci) board.setMarks({ wrong: uci.slice(2, 4) });
  const { it } = PZ;
  const u = it.kind === 'blind' ? it.line[PZ.i] : it.kind === 'threat' ? it.moves[0] : it.moves[PZ.i];
  if (u && it.kind !== 'blind' && it.kind !== 'vis') board.arrows([[u.slice(0, 2), u.slice(2, 4), '#3DDC84']]);
  fb('bad', uci ? 'Non è la mossa giusta' : 'Ecco la soluzione', `Soluzione: ${solutionText()}<br><span class="dim">${idea()}</span>`);
  done(false);
  setActs([['play', 'Rivedi', replay], ['right', SES.mode === 'free' ? 'Prossimo' : 'Avanti', advance]]);
}
function solved(kind = true) {
  PZ.over = true; board.lock(true);
  const half = kind === 'half';
  sound(half ? 'tick' : 'ok'); board.flash(half ? 'bad' : 'ok');
  const ms = now() - PZ.t0, fast = ms < C.expectedFor(PZ.it) * 0.5;
  const title = half ? 'Difesa giusta, ma la minaccia ti era sfuggita' : PZ.hint ? 'Risolto con aiuto' : fast ? 'Esatto, e veloce' : 'Esatto';
  fb(half || PZ.hint ? 'info' : 'ok', title, idea());
  if (PZ.it.kind === 'blind') replay();
  done(!half && !PZ.hint);
  if (half || PZ.hint) { setActs([['play', 'Rivedi', replay], ['right', 'Avanti', advance]]); return; }
  setActs([['right', 'Avanti', advance]]);
  nextT = setTimeout(advance, PZ.it.kind === 'blind' ? 2400 : 1300);
}
function renderLab(it, b) {
  PZ = { it, topic: 'lab', b, g: new Chess(it.fen), me: 'w', i: 0, t0: now(), hint: false, over: false, phase: 'lab' };
  main().innerHTML = `<div class="drill">
    <div class="dhead"><button class="x" data-exit aria-label="Esci">${icon('x')}</button>${segsHTML()}<span class="timer" id="tmr">0:00</span></div>
    <div class="bwrap"><div id="bd"></div></div>
    <div class="task"><div class="tbox" id="tbox"></div><div id="fb"></div><div class="acts" id="acts"></div></div></div>`;
  main().querySelector('[data-exit]').onclick = quit;
  board = new Board(document.getElementById('bd'), { onMove: () => {}, dests: () => [], coords: S.pr.coords });
  // risposte d'istinto (10 secondi) ogni tanto, per confrontare intuito e ragionamento: mai nei ripassi
  SES.labN = (SES.labN || 0) + 1;
  const fast = ['fp', 'works', 'cand'].includes(it.lk) && SES.labN % 4 === 0 && b.k !== 'review';
  PZ.unmount = Lab.mount(it, { board, tbox: $('#tbox'), fb: $('#fb'), setActs, fast, done: r => doneLab(r) });
}
function doneLab(r) {
  const { it, b } = PZ; PZ.over = true;
  S.st = L.record(S.st, { kind: it.lk, pattern: it.pattern, id: it.id, cardId: it.variantOf || null, d: it.d, ok: r.ok, part: r.part, ms: r.ms, conf: r.conf, fast: r.fast, chosen: r.chosen, truth: r.truth, said: r.said, tempted: r.tempted, src: it.orig || it }, now(), S.st.mu);
  save();
  SES.res.push({ k: b.k, ok: r.ok, ms: r.ms, topic: null, lab: it.lk, id: it.id, dmu: 0 });
  SES.off[b.k] = C.adjust(SES.off[b.k] || 0, r.ok, false);
  SES.ii++; persist();
  setActs([['right', SES.mode === 'free' ? 'Prossimo' : 'Avanti', advance]]);
}
function done(ok) {
  const { it, topic, b, hint: h } = PZ, ms = now() - PZ.t0;
  // abitudini osservate negli esercizi classici
  if (it.kind === 'line' && it.moves.length >= 3) S.st = L.observe(S.st, { type: 'line', len: it.moves.length, ok, failAt: PZ.i });
  if (it.kind === 'threat') S.st = L.observe(S.st, { type: 'threat', seeOk: PZ.threatOk });
  const exp = C.expectedFor(it);
  const before = S.st.mu;
  S.st = C.record(S.st, { id: it.id, topic, d: it.d || S.st.mu, ok, ms, hint: h, exp, block: b.k, src: it.src ? it : null }, now());
  save();
  SES.res.push({ k: b.k, ok, ms, topic, id: it.id, dmu: S.st.mu - before });
  SES.off[b.k] = C.adjust(SES.off[b.k] || 0, ok, ok && ms < exp * 0.6);
  SES.ii++; persist();
}
function advance() { clearTimeout(nextT); PZ?.unmount?.(); next(); }
function replay() {
  if (!PZ) return;
  const { it } = PZ, g = new Chess(it.kind === 'vis' ? it.fen : it.fen);
  const line = it.kind === 'blind' ? it.line : it.kind === 'threat' ? [it.setupMove, it.moves[0]] : it.kind === 'vis' ? [it.moves[0]] : it.moves;
  board.arrows([]); board.setMarks({ wrong: null, good: null });
  board.set(g.fen(), { animate: false });
  let k = 0;
  const step = () => { if (!PZ || PZ.it !== it || k >= line.length) return; try { play(g, line[k++]); } catch { return; } setTimeout(step, 650); };
  setTimeout(step, 450);
}

function tick() {
  const el = document.getElementById('tmr'); if (!el || !PZ) return;
  const s = Math.floor((PZ.over ? 0 : now() - PZ.t0) / 1000);
  if (!PZ.over) el.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/* ---------------- fine ---------------- */

async function quit() {
  clearTimeout(nextT);
  if (!SES.res.length) { LS.del('pro5sess'); leave(); goHome(); return; }
  if (SES.mode === 'plan' && !(await confirmBox('Fermarsi qui?', 'Gli esercizi fatti sono già salvati. Puoi riprendere la sessione più tardi dalla home.', 'Fermati', 'Continua'))) {
    if (PZ?.over) setActs([['right', 'Avanti', advance]]);
    return;
  }
  finish(false);
}
function finish(complete) {
  clearTimeout(nextT);
  const sum = C.summary(SES.res, SES.mu0, S.st.mu);
  if (SES.res.length) { S.st = C.closeSession(S.st, { min: SES.plan.min, sum, mu0: SES.mu0, focus: SES.plan.focus, done: complete }, now()); save(); }
  if (complete || SES.mode === 'free') LS.del('pro5sess'); else persist();
  sound('end');
  report(sum, complete);
}
function report(sum, complete) {
  const D = C.weakThemes(S.st, data()?.themes || [], now(), 2);
  const up = sum.delta >= 0, rk = C.rankOf(S.st.mu), mins = Math.max(1, Math.round((now() - SES.t0) / 60000));
  const title = SES.mode === 'free' ? MODE_N[SES.free] : complete ? 'Sessione completata' : 'Sessione interrotta';
  main().innerHTML = `<div class="rep view">
    <div class="row"><span class="cap">${esc(title)}</span><span class="grow"></span><span class="tag">${mins} min</span></div>
    <div class="card" style="background:radial-gradient(120% 100% at 100% 0%,${up ? 'rgba(200,240,49,.14)' : 'rgba(255,92,97,.12)'},transparent 60%),var(--s1)">
      <span class="cap">Livello di allenamento</span>
      <div class="row" style="align-items:flex-end;gap:16px"><span class="num" style="font-size:64px;line-height:.85">${Math.round(S.st.mu)}</span><span class="delta ${up ? 'up' : 'down'}" style="font-size:36px">${up ? '+' : ''}${sum.delta}</span></div>
      <div class="row"><span class="tag acc">${esc(rk.n)}</span>${rk.next ? `<span class="dim" style="font-size:13px">${rk.toNext} punti a ${esc(rk.next)}</span>` : ''}</div>
      <div class="bar"><i style="width:${Math.round(rk.frac * 100)}%"></i></div>
    </div>
    <div class="kpis" style="grid-template-columns:repeat(3,1fr)">
      <div class="kpi"><span class="num">${sum.n}</span><span>Esercizi</span></div>
      <div class="kpi"><span class="num">${pct(sum.acc)}</span><span>Precisione</span></div>
      <div class="kpi"><span class="num">${Math.round(sum.ms / 1000)}s</span><span>Tempo medio</span></div>
    </div>
    ${sum.blocks.length > 1 || SES.mode === 'plan' ? `<div class="card"><h2>Blocco per blocco</h2><div>${sum.blocks.map(b => `<div class="brow"><span class="ico" style="width:34px;height:34px">${icon(C.BLOCKS[b.k]?.icon || 'target', 's')}</span><div><b>${esc(C.BLOCKS[b.k]?.n || b.k)}</b><div class="bar" style="margin-top:6px"><i style="width:${Math.round(b.acc * 100)}%;background:${b.acc >= .75 ? 'var(--acc)' : b.acc >= .5 ? 'var(--warn)' : 'var(--bad)'}"></i></div></div><span class="num">${b.ok}/${b.n}</span></div>`).join('')}</div></div>` : ''}
    <div class="card"><h2>Cosa porti a casa</h2>
      ${sum.best ? `<p>${icon('check', 's')} Punto forte oggi: <b>${esc(C.themeName(sum.best))}</b>.</p>` : ''}
      ${sum.worst ? `<p>${icon('target', 's')} Da rivedere: <b>${esc(C.themeName(sum.worst))}</b>. Gli errori tornano nel ripasso al momento giusto.</p>` : ''}
      ${D.length ? `<p class="muted">Prossima sessione: lavoro su ${D.map(x => `<b>${esc(C.themeName(x.t))}</b>`).join(' e ')}.</p>` : ''}
      <p class="note">Il livello di allenamento è una stima interna di SF19 sugli esercizi, non un Elo FIDE o online.</p>
    </div>
    <div class="acts"><button class="btn" data-h>${icon('home', 's')} Home</button><button class="btn pri" data-more>${icon('bolt', 's')} Altri 10 minuti</button></div>
  </div>`;
  main().querySelector('[data-h]').onclick = () => { leave(); goHome(); };
  main().querySelector('[data-more]').onclick = () => { leave(); startSession(10); };
}

// per le prove automatiche: stato dell'esercizio corrente (sola lettura)
window.__sf19 = { pz: () => PZ && { kind: PZ.it.kind, it: PZ.it, i: PZ.i, phase: PZ.phase, me: PZ.me, over: PZ.over, fen: PZ.g.fen() }, ses: () => SES && { bi: SES.bi, ii: SES.ii, n: SES.res.length }, lab: k => startFree('lab', k), tn: t => C.themeName(t) };
