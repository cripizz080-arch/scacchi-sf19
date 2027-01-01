// Laboratorio pattern: costruzione e interfaccia degli esercizi.
// Tutte le posizioni vengono da dati verificati (puzzle Lichess controllati, lab.json generato
// e valutato offline con Stockfish 19); qui si scelgono, si pongono le domande e si danno i riscontri.
import { Chess } from '../chess.js';
import * as L from './lab5.js';
import * as C from './coach5.js';
import { S, itSan, esc, icon, sound } from './core.js';
import { TACTIC_THEORY } from '../src/train/tactics.js';

const PN = { p: 'pedone', n: 'cavallo', b: 'alfiere', r: 'torre', q: 'donna', k: 're' };
const PNa = { p: 'il pedone', n: 'il cavallo', b: 'l’alfiere', r: 'la torre', q: 'la donna', k: 'il re' };
const COL = { w: 'bianco', b: 'nero' }, COLf = { w: 'bianca', b: 'nera' };
const fem = t => t === 'r' || t === 'q';
export const pieceName = (code, sq) => `${PNa[code[1]]} ${fem(code[1]) ? COLf[code[0]] : COL[code[0]]}${sq ? ' in ' + sq : ''}`;
const uciObj = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
const sanOf = (fen, u) => { try { return itSan(new Chess(fen).move(uciObj(u)).san); } catch { return u; } };
function lineSan(fen, pv, n = 6) {
  const g = new Chess(fen), out = [];
  for (const u of pv.slice(0, n)) { try { const w = g.turn() === 'w', num = g.moveNumber(); const m = g.move(uciObj(u)); out.push((w ? num + '.' : out.length ? '' : num + '…') + itSan(m.san)); } catch { break; } }
  return out.join(' ');
}
const evalTxt = s => Math.abs(s) >= 9000 ? (s > 0 ? 'matto forzato' : 'matto subito') : `${s > 0 ? '+' : ''}${(s / 100).toFixed(1)}`;
const sideTo = fen => fen.split(' ')[1] === 'w' ? 'al Bianco' : 'al Nero';
const rnd = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => a.map(x => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map(x => x[1]);
const hashS = s => { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h).toString(36); };

/* ---------------- costruzione degli esercizi ---------------- */

/** Quali tipi hanno dati disponibili. */
export function have(D) {
  const l = D?.lab || {};
  return { fp: true, cond: (l.cond || []).length > 0, works: (l.cond || []).length > 0, diff: (l.cond || []).length > 0, cand: (l.cand || []).length > 0, opp: (D?.threat || []).length > 0, struct: (l.struct || []).length > 0, mem: true };
}

/** Sceglie l'elemento più vicino alla difficoltà voluta fra quelli non visti di recente. */
function near(list, target, st, used) {
  return C.pick(list, target, st.seen || [], Math.random, used);
}

/**
 * Costruisce un esercizio del laboratorio di tipo `kind`.
 * @returns {object|null} esercizio con kind 'lab', lk = tipo, id stabile, d = difficoltà.
 */
export function build(kind, D, st, used = new Set(), off = 0) {
  const T = L.target(st, kind) + off;
  if (kind === 'fp') {
    const themes = L.FP_THEMES.filter(t => D.by[t]?.length);
    const weak = Object.entries(st.lab?.cells || {}).filter(([k]) => k.endsWith('|ric')).sort((a, b) => a[1].mu - b[1].mu).map(([k]) => k.split('|')[0]).filter(t => themes.includes(t));
    const open = C.openThemes(st, themes);
    const t = weak.length && Math.random() < 0.4 ? weak[0] : rnd(open.length ? open : themes);
    const it = near(D.by[t], L.target(st, 'fp', t) + off, st, used); if (!it) return null;
    return { kind: 'lab', lk: 'fp', id: 'F:' + it.id, fen: it.fen, moves: it.moves, truth: t, topics: it.topics, pattern: t, d: it.d };
  }
  if (kind === 'cond' || kind === 'works' || kind === 'diff') {
    const pool = D.lab.cond.filter(x => kind !== 'diff' || x.ess.some(e => e.em <= 0));
    const x = near(pool.map(p => ({ ...p, id: (kind === 'cond' ? 'K:' : kind === 'works' ? 'W:' : 'D:') + p.id, d: p.d + (kind === 'cond' ? 150 : kind === 'diff' ? 100 : 50) })), T, st, used);
    if (!x) return null;
    const base = { kind: 'lab', lk: kind, id: x.id, fen: x.fen, m: x.m, line: x.line, pattern: x.topic, topics: x.topics, d: x.d, e0: x.e0, ess: x.ess, irr: x.irr };
    if (kind === 'works') {
      const truth = Math.random() < 0.5;
      const e = rnd(x.ess);
      return truth ? { ...base, truth: true, id: x.id + ':s' } : { ...base, truth: false, id: x.id + ':' + e.sq, show: e.fen, miss: e };
    }
    if (kind === 'diff') {
      const e = rnd(x.ess.filter(e => e.em <= 0).length ? x.ess.filter(e => e.em <= 0) : x.ess);
      const aWorks = Math.random() < 0.5;
      return { ...base, miss: e, A: aWorks ? x.fen : e.fen, B: aWorks ? e.fen : x.fen, good: aWorks ? 'A' : 'B', id: x.id + ':' + e.sq };
    }
    return base;
  }
  if (kind === 'cand') {
    const x = near(D.lab.cand, T, st, used); if (!x) return null;
    return { kind: 'lab', lk: 'cand', id: 'Q:' + x.id, fen: x.fen, opts: shuffle(x.opts), ok: x.ok, pattern: 'cand', d: x.d };
  }
  if (kind === 'opp') {
    const x = near(D.threat, T, st, used); if (!x) return null;
    const g = new Chess(x.fen); let mv; try { mv = g.move(uciObj(x.setupMove)); } catch { return null; }
    // il punto di vista dell'avversario: la sua minaccia fra altre sue mosse plausibili
    const fen2 = g.fen().split(' '); fen2[1] = fen2[1] === 'w' ? 'b' : 'w'; fen2[3] = '-';
    let opp; try { opp = new Chess(fen2.join(' ')); } catch { return null; }
    const ok = new Set([x.threat, ...(x.threatAccept || [])].map(u => u.slice(0, 4)));
    const legal = opp.moves({ verbose: true }).filter(m => !ok.has(m.from + m.to) && !m.san.includes('#'));
    const score = m => (m.captured ? 3 : 0) + (m.san.includes('+') ? 2 : 0) + (m.piece !== 'p' ? 1 : 0) + Math.random() * 2;
    const others = legal.sort((a, b) => score(b) - score(a)).slice(0, 3).map(m => m.from + m.to + (m.promotion || ''));
    if (others.length < 2) return null;
    const thr = opp.moves({ verbose: true }).find(m => m.from + m.to === x.threat.slice(0, 4));
    return { kind: 'lab', lk: 'opp', id: 'O:' + x.id, fen: x.fen, setup: x.setupMove, setupSan: itSan(mv.san), after: g.fen(), oppFen: fen2.join(' '), threat: x.threat, defense: x.moves[0], opts: shuffle([x.threat, ...others]), pattern: 'threat', d: x.d, thrSan: thr ? itSan(thr.san) : '' };
  }
  if (kind === 'struct') {
    const x = near(D.lab.struct, T, st, used); if (!x) return null;
    return { kind: 'lab', lk: 'struct', id: x.id, fen: x.fen, color: x.color, answer: x.answer, type: x.type, pattern: 'struct:' + x.type, d: x.d };
  }
  if (kind === 'mem') {
    const src = near([...D.lab.cond, ...(D.by.fork || []), ...(D.by['pin-abs'] || [])].filter(x => { const n = x.fen.split(' ')[0].replace(/[^a-zA-Z]/g, '').length; return n >= 8 && n <= 20; }), T, st, used);
    if (!src) return null;
    const g = new Chess(src.fen), pcs = g.board().flat().filter(Boolean);
    const count = {}; for (const p of pcs) count[p.color + p.type] = (count[p.color + p.type] || 0) + 1;
    // domande su pezzi unici e significativi (non pedoni): re, donne, torri, pezzi minori
    const uniq = shuffle(pcs.filter(p => p.type !== 'p' && count[p.color + p.type] === 1));
    const kings = uniq.filter(p => p.type === 'k'), others = uniq.filter(p => p.type !== 'k');
    const qs = [...others.slice(0, 2), ...kings.slice(0, 1), ...others.slice(2)].slice(0, 3);
    if (qs.length < 2) return null;
    const n = pcs.length, secs = Math.round(Math.max(4, Math.min(10, 3 + n * 0.35 - ((st.mu || 1000) - 1000) / 400)));
    return { kind: 'lab', lk: 'mem', id: 'M:' + src.id, fen: src.fen, qs: qs.map(p => ({ code: p.color + p.type, sq: p.square })), secs, pattern: 'mem', d: 700 + n * 45 - secs * 30 };
  }
  return null;
}

/** Ripasso: a volte una posizione diversa dello stesso tipo e motivo, per verificare il principio e non il ricordo. */
export function variant(it, D, st, used) {
  if (Math.random() < 0.5) return it;
  if (it.lk === 'fp' && D.by[it.truth]) {
    const alt = near(D.by[it.truth].filter(x => 'F:' + x.id !== it.id), it.d, st, used);
    if (alt) return { ...it, id: 'F:' + alt.id, fen: alt.fen, moves: alt.moves, topics: alt.topics, d: alt.d, variantOf: it.id, orig: it };
  }
  if (['cond', 'works', 'diff'].includes(it.lk)) {
    const pool = D.lab.cond.filter(x => x.topic === it.pattern && !it.id.includes(x.id));
    if (pool.length) { const b = build(it.lk, { ...D, lab: { ...D.lab, cond: pool } }, st, used); if (b) return { ...b, variantOf: it.id, orig: it }; }
  }
  return it;
}

/* ---------------- interfaccia ---------------- */

/**
 * Monta l'esercizio nel riquadro compito. ctx: { board, tbox, fb, acts, setActs, done(result), fast }
 * done riceve { ok, part, conf, chosen, tempted, truth, said } e deve restituire void.
 */
export function mount(it, ctx) {
  const X = { it, ctx, t0: Date.now(), answered: false, conf: null, fast: !!ctx.fast, timer: 0 };
  const { board } = ctx;
  board.tapMode = false; board.o.onTap = null; board.lock(true); board.arrows([]); board.setMarks({ good: null, wrong: null, pick: null });
  const flip = c => board.setFlip(c === 'b');
  const head = (cap, h, p = '') => { ctx.tbox.innerHTML = `<div class="k"><span class="cap">${icon(L.KINDS[it.lk].icon, 's')} ${esc(L.KINDS[it.lk].n)}${cap ? ' · ' + esc(cap) : ''}</span>${X.fast ? '<span class="tag warn" id="fastT">10 s</span>' : ''}</div><h2>${h}</h2>${p ? `<p>${p}</p>` : ''}`; };
  const choices = (list, onPick) => { // elenco di opzioni: tocco = scelta, poi fiducia
    ctx.fb.innerHTML = `<div class="opts" role="group">${list.map((o, i) => `<button class="opt" data-o="${i}">${o.html}</button>`).join('')}</div>`;
    ctx.fb.querySelectorAll('[data-o]').forEach(b => b.onclick = () => {
      if (X.answered) return;
      ctx.fb.querySelectorAll('[data-o]').forEach(x => x.setAttribute('aria-pressed', 'false')); b.setAttribute('aria-pressed', 'true');
      onPick(list[+b.dataset.o], +b.dataset.o);
    });
  };
  X.askConf = submit => { // passo 4 del ciclo: quanto sei sicuro, prima di ogni verifica
    if (X.fast) return submit(2); // a tempo non si chiede: conta l'istinto
    ctx.setActs(L.CONF.map(c => [c.k === 1 ? 'help' : c.k === 2 ? 'check' : 'bolt', c.n, () => submit(c.k)]));
    const a = document.getElementById('acts'); a?.classList.add('conf'); a?.setAttribute('aria-label', 'Quanto sei sicuro?');
    if (!a?.previousElementSibling?.classList?.contains('confq')) a?.insertAdjacentHTML('beforebegin', '<p class="confq cap">Quanto sei sicuro? La risposta si vede dopo.</p>');
  };
  X.finish = (res, html) => {
    if (X.answered) return; X.answered = true; clearInterval(X.timer);
    document.querySelector('.confq')?.remove(); document.getElementById('acts')?.classList.remove('conf');
    board.tapMode = false; board.lock(true);
    sound(res.ok ? 'ok' : res.part ? 'tick' : 'bad'); board.flash(res.ok ? 'ok' : 'bad');
    const kind = res.ok ? 'ok' : res.part ? 'info' : 'bad';
    const confNote = X.conf ? calibNote(X.conf, res.ok) : '';
    const tail = `${confNote}<details class="more"><summary>Perché questo esercizio</summary><p>${esc(L.KINDS[it.lk].why)}</p><p class="dim">Base: ${evTxt(L.KINDS[it.lk].ev)}</p></details>`;
    ctx.fb.innerHTML = `<div class="fb ${kind}" role="status"><b>${esc(res.title)}</b><div class="lab-fb">${html}</div>${tail}</div>`;
    ctx.done({ ...res, conf: X.conf, ms: Date.now() - X.t0, fast: X.fast });
  };
  if (X.fast) {
    X.timer = setInterval(() => {
      const left = 10 - Math.floor((Date.now() - X.t0) / 1000), el = document.getElementById('fastT');
      if (el) el.textContent = Math.max(0, left) + ' s';
      if (left <= 0 && !X.answered) { clearInterval(X.timer); X.timeout?.(); }
    }, 250);
  }
  ({ fp, cond, works, diff, cand, opp, struct, mem })[it.lk](X, { head, choices, flip });
  return () => { clearInterval(X.timer); X.answered = true; board.tapMode = false; };
}
const evTxt = ev => ({ solida: 'risultato ben replicato nella ricerca.', parziale: 'risultati promettenti ma limitati.', ipotesi: 'scelta di progetto di SF19, da verificare.' }[ev] || '');
function calibNote(c, ok) {
  if (c === 3 && !ok) return '<p class="calib bad">Eri sicuro, ma era sbagliata: questi sono gli errori più utili da rivedere.</p>';
  if (c === 1 && ok) return '<p class="calib">Giusta anche se non eri sicuro: fidati un po’ di più.</p>';
  if (c === 3 && ok) return '<p class="calib ok">Sicuro e giusto.</p>';
  return '';
}
function seeLine(X, fen, pv, color = '#3DDC84') {
  const { board } = X.ctx; board.set(fen, { animate: false });
  if (pv?.[0]) board.arrows([[pv[0].slice(0, 2), pv[0].slice(2, 4), color]]);
}

/* ----- Riconosci il motivo ----- */
function fp(X, u) {
  const { it, ctx } = X; const g = new Chess(it.fen); u.flip(g.turn());
  ctx.board.set(it.fen, { animate: false });
  const opts = L.fpOptions(S.st.lab, it.truth, it.topics.filter(t => t !== it.truth), S.st.mu);
  u.head(X.fast ? 'd’istinto' : '', 'Che motivo c’è in questa posizione?', `Tocca ${sideTo(it.fen)}. Non serve trovare la mossa: dai un nome all’idea.`);
  ctx.setActs([]);
  u.choices(opts.map(t => ({ t, html: esc(C.themeName(t)) })), o => { X.pick = o.t; X.askConf(k => { X.conf = k; res(); }); });
  X.timeout = () => { X.pick = null; res(); };
  function res() {
    const ok = !!X.pick && it.topics.includes(X.pick);
    const th = TACTIC_THEORY[it.truth] || ['', ''];
    const sol = lineSan(it.fen, it.moves, 7);
    const wrong = X.pick && !ok ? `<p>Hai scelto <b>${esc(C.themeName(X.pick))}</b>. ${esc((TACTIC_THEORY[X.pick] || [''])[0])}</p>` : !X.pick ? '<p>Tempo scaduto.</p>' : '';
    X.finish({ ok, title: ok ? `Sì: ${C.themeName(it.truth)}` : `Era: ${C.themeName(it.truth)}`, chosen: X.pick },
      `${wrong}<p><b>L’idea:</b> ${esc(th[0])}</p><p><b>L’indizio da cercare:</b> ${esc(th[1])}</p><p><b>La combinazione:</b> ${esc(sol)}</p>${it.topics.length > 1 ? `<p class="dim">In questa posizione ci sono anche: ${it.topics.filter(t => t !== it.truth).map(t => esc(C.themeName(t))).join(', ')}.</p>` : ''}`);
    seeLine(X, it.fen, it.moves);
  }
}

/* ----- Condizioni necessarie: tocca il pezzo indispensabile ----- */
function cond(X, u) {
  const { it, ctx } = X, b = ctx.board; const g = new Chess(it.fen); u.flip(g.turn());
  b.set(it.fen, { animate: false }); b.arrows([[it.m.slice(0, 2), it.m.slice(2, 4), '#45C8F0']]);
  const san = sanOf(it.fen, it.m);
  u.head('', `La combinazione inizia con ${esc(san)}. Quale pezzo serve davvero perché funzioni?`, 'Tocca un pezzo (non il re, non quello che muove): senza di lui la combinazione non vincerebbe più.');
  ctx.setActs([]);
  b.tapMode = true; b.lock(false);
  b.o.onTap = sq => {
    if (X.answered) return;
    const p = g.get(sq);
    if (!p || p.type === 'k' || sq === it.m.slice(0, 2) || sq === it.m.slice(2, 4)) return;
    X.sq = sq; b.setMarks({ pick: sq });
    X.askConf(k => { X.conf = k; res(); });
  };
  X.timeout = () => res();
  function res() {
    const e = it.ess.find(x => x.sq === X.sq), irr = it.irr.find(x => x.sq === X.sq);
    const p = X.sq ? g.get(X.sq) : null, name = p ? pieceName(p.color + p.type, X.sq) : '';
    b.setMarks({ pick: null, good: it.ess.map(x => x.sq), wrong: e || !X.sq ? null : X.sq });
    const list = it.ess.map(x => `<li><b>${esc(pieceName(x.p, x.sq))}</b>: senza, dopo ${esc(san)} Stockfish 19 dà ${esc(evalTxt(x.em))}${x.pv?.length ? ` (${esc(lineSan(after(x.fen, it.m), x.pv, 4))})` : ''}</li>`).join('');
    const why = e ? `<p>Esatto: ${esc(name)} è una condizione della combinazione.</p>` : irr ? `<p>${esc(name)} non è decisivo: anche senza, ${esc(san)} vince ancora.</p>` : X.sq ? `<p>${esc(name)} cambia la valutazione ma non decide da solo se la combinazione funziona.</p>` : '';
    X.finish({ ok: !!e, title: e ? 'Sì, è una condizione necessaria' : 'Non è il pezzo decisivo' },
      `${why}<p><b>Pezzi indispensabili</b> (in verde), verificati togliendoli uno per uno:</p><ul>${list}</ul><p class="dim">Valutazioni in pedoni per chi fa la combinazione. Con tutti i pezzi, ${esc(san)} vale ${esc(evalTxt(it.e0))}. ${esc((TACTIC_THEORY[it.pattern] || [''])[0])}</p>`);
  }
}
const after = (fen, u) => { const g = new Chess(fen); g.move(uciObj(u)); return g.fen(); };

/* ----- Funziona o no? ----- */
function works(X, u) {
  const { it, ctx } = X, fen = it.truth ? it.fen : it.show, b = ctx.board; u.flip(new Chess(fen).turn());
  b.set(fen, { animate: false }); b.arrows([[it.m.slice(0, 2), it.m.slice(2, 4), '#45C8F0']]);
  const san = sanOf(fen, it.m);
  u.head(X.fast ? 'd’istinto' : '', `${esc(san)} vince davvero?`, `Tocca ${sideTo(fen)}. Sembra ${esc(C.themeName(it.pattern))}: controlla se ci sono tutte le condizioni.`);
  ctx.setActs([]);
  u.choices([{ v: true, html: `${icon('check', 's')} Sì, vince` }, { v: false, html: `${icon('x', 's')} No, non funziona` }], o => { X.said = o.v; X.askConf(k => { X.conf = k; res(); }); });
  X.timeout = () => { X.said = null; res(); };
  function res() {
    const ok = X.said === it.truth;
    let html;
    if (it.truth) html = `<p>Funziona: Stockfish 19 valuta ${esc(san)} ${esc(evalTxt(it.e0))}. Linea: ${esc(lineSan(fen, it.line, 7))}</p><p>Le condizioni presenti: ${it.ess.map(x => esc(pieceName(x.p, x.sq))).join(', ')}.</p>`;
    else {
      const m = it.miss, aft = (() => { try { return after(fen, it.m); } catch { return null; } })();
      html = `<p>Non funziona: rispetto alla posizione tipica manca <b>${esc(pieceName(m.p, m.sq))}</b>, che rendeva possibile il motivo.</p>${aft && m.pv?.length ? `<p>Dopo ${esc(san)} la risposta migliore è: ${esc(lineSan(aft, m.pv, 5))} (valutazione ${esc(evalTxt(m.em))}).</p>` : ''}<p class="dim">Lo schema sembrava lo stesso: il riconoscimento va sempre controllato.</p>`;
      b.setMarks({ wrong: m.sq });
    }
    X.finish({ ok, title: ok ? (it.truth ? 'Giusto: funziona' : 'Giusto: non funziona') : (it.truth ? 'Invece funzionava' : 'Invece non funziona'), truth: it.truth, said: X.said }, html);
  }
}

/* ----- Differenza minima ----- */
function diff(X, u) {
  const { it, ctx } = X, b = ctx.board; u.flip(new Chess(it.fen).turn());
  let cur = 'A';
  const show = k => { cur = k; b.set(it[k], { animate: false }); b.arrows([[it.m.slice(0, 2), it.m.slice(2, 4), '#45C8F0']]); ctx.tbox.querySelectorAll('[data-pos]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.pos === k))); };
  const san = sanOf(it.fen, it.m);
  u.head('', `Due posizioni quasi uguali. In quale ${esc(san)} funziona?`, 'Passa da A a B e cerca la differenza: un solo pezzo cambia tutto.');
  ctx.tbox.insertAdjacentHTML('beforeend', `<div class="seg2" role="group"><button data-pos="A">Posizione A</button><button data-pos="B">Posizione B</button></div>`);
  ctx.tbox.querySelectorAll('[data-pos]').forEach(x => x.onclick = () => show(x.dataset.pos));
  show('A');
  ctx.setActs([]);
  u.choices([{ v: 'A', html: 'Funziona in A' }, { v: 'B', html: 'Funziona in B' }], o => { X.said = o.v; X.askConf(k => { X.conf = k; res(); }); });
  X.timeout = () => { X.said = null; res(); };
  function res() {
    const ok = X.said === it.good, m = it.miss;
    show(it.good === 'A' ? 'B' : 'A'); b.setMarks({ wrong: m.sq });
    X.finish({ ok, title: ok ? `Sì, in ${it.good}` : `Era la ${it.good}`, truth: true, said: ok },
      `<p>La differenza: nella posizione ${it.good === 'A' ? 'B' : 'A'} manca <b>${esc(pieceName(m.p, m.sq))}</b> (casa segnata).</p><p>Con quel pezzo ${esc(san)} vale ${esc(evalTxt(it.e0))}; senza, ${esc(evalTxt(m.em))}.</p><p class="dim">Confrontare configurazioni simili aiuta a capire quali dettagli contano.</p>`);
  }
}

/* ----- Candidate a confronto ----- */
function cand(X, u) {
  const { it, ctx } = X, b = ctx.board; u.flip(new Chess(it.fen).turn());
  b.set(it.fen, { animate: false });
  const cols = ['#45C8F0', '#FFB547', '#C08CFF'];
  u.head(X.fast ? 'd’istinto' : '', 'Quale di queste mosse è la migliore?', `Tocca ${sideTo(it.fen)}. Confrontale tutte prima di scegliere: guarda anche la risposta dell’avversario.`);
  b.arrows(it.opts.map((o, i) => [o.u.slice(0, 2), o.u.slice(2, 4), cols[i]]));
  ctx.setActs([]);
  u.choices(it.opts.map((o, i) => ({ o, html: `<i class="dotc" style="background:${cols[i]}"></i>${esc(sanOf(it.fen, o.u))}` })), (o, i) => {
    X.pick = o.o; b.arrows([[o.o.u.slice(0, 2), o.o.u.slice(2, 4), cols[i]]]);
    X.askConf(k => { X.conf = k; res(); });
  });
  X.timeout = () => { X.pick = null; res(); };
  function res() {
    const best = it.opts.find(o => o.best), tempt = it.opts.find(o => o.tempt);
    const ok = !!X.pick && (X.pick.best || it.ok.includes(X.pick.u));
    const rows = it.opts.slice().sort((a, b) => b.s - a.s).map(o => `<li><b>${esc(sanOf(it.fen, o.u))}</b> ${esc(evalTxt(o.s))}${o.best ? ' · la migliore' : o.tempt ? ' · la trappola' : ''}<br><span class="dim">${esc(lineSan(it.fen, o.pv, 5))}</span></li>`).join('');
    seeLine(X, it.fen, best.pv);
    X.finish({ ok, title: ok ? 'Sì, la migliore' : X.pick?.tempt ? 'Era la mossa che attira, non la migliore' : 'Non la migliore', tempted: !!X.pick?.tempt },
      `<p>${X.pick?.tempt ? 'Lo scacco o la cattura attirano l’occhio, ma l’avversario ha una risposta.' : 'La mossa più forte qui non è una mossa forzante.'}</p><ul>${rows}</ul><p class="dim">Valutazioni di Stockfish 19 in pedoni, dal punto di vista di chi muove (+ = meglio per chi muove). Perché ${esc(sanOf(it.fen, tempt.u))} non va: ${esc(lineSan(it.fen, tempt.pv, 4))}.</p>`);
  }
}

/* ----- Prospettiva avversaria ----- */
function opp(X, u) {
  const { it, ctx } = X, b = ctx.board, g0 = new Chess(it.fen);
  const me = g0.turn() === 'w' ? 'b' : 'w'; u.flip(me);
  b.set(it.fen, { animate: false });
  u.head('', `L’avversario gioca ${esc(it.setupSan)}. Cosa minaccia?`, 'Mettiti dalla sua parte: quale mossa vorrebbe fare adesso?');
  setTimeout(() => { if (!X.answered) b.set(it.after, { last: [it.setup.slice(0, 2), it.setup.slice(2, 4)] }); }, 500);
  ctx.setActs([]);
  u.choices(it.opts.map(o => ({ o, html: esc(sanOf(it.oppFen, o)) })), o => { X.pick = o.o; b.arrows([[o.o.slice(0, 2), o.o.slice(2, 4), '#FFB547']]); X.askConf(k => { X.conf = k; res(); }); });
  X.timeout = () => { X.pick = null; res(); };
  function res() {
    const ok = X.pick === it.threat;
    b.arrows([[it.threat.slice(0, 2), it.threat.slice(2, 4), '#FF5C61'], [it.defense.slice(0, 2), it.defense.slice(2, 4), '#3DDC84']]);
    X.finish({ ok, title: ok ? 'Sì, è la sua minaccia' : 'La minaccia era un’altra' },
      `<p>L’avversario vuole <b>${esc(it.thrSan || sanOf(it.oppFen, it.threat))}</b> (freccia rossa).</p><p>La difesa migliore è <b>${esc(sanOf(it.after, it.defense))}</b> (freccia verde).</p><p class="dim">Abitudine da costruire: dopo ogni mossa avversaria chiediti “cosa vuole fare adesso?”.</p>`);
  }
}

/* ----- Strutture ----- */
function struct(X, u) {
  const { it, ctx } = X, b = ctx.board; u.flip(it.color);
  b.set(it.fen, { animate: false });
  const who = it.color === 'w' ? 'del Bianco' : 'del Nero';
  const Q = { isolated: `Tocca tutti i pedoni isolati ${who}.`, doubled: `Tocca tutti i pedoni doppiati ${who}.`, backward: `Tocca i pedoni arretrati ${who}.`, passed: `Tocca i pedoni passati ${who}.`, outpost: `Tocca le case avamposto ${who === 'del Bianco' ? 'per il Bianco' : 'per il Nero'}: case protette da un pedone che nessun pedone avversario può più attaccare.`, worst: `Tocca il pezzo peggiore ${who}: quello con meno mosse utili.` }[it.type];
  const one = it.type === 'worst';
  u.head('', esc(Q), one ? '' : 'Tocca le case, poi “Conferma”. Se non ce ne sono, conferma senza toccare nulla.');
  const picked = new Set();
  b.tapMode = true; b.lock(false);
  b.o.onTap = sq => { if (X.answered) return; if (one) { picked.clear(); picked.add(sq); } else picked.has(sq) ? picked.delete(sq) : picked.add(sq); b.setMarks({ pick: [...picked] }); if (one) X.askConf(k => { X.conf = k; res(); }); };
  if (!one) ctx.setActs([['check', 'Conferma', () => X.askConf(k => { X.conf = k; res(); })]]); else ctx.setActs([]);
  X.timeout = () => res();
  function res() {
    const ans = new Set(it.answer), hit = [...picked].filter(s => ans.has(s)).length, extra = [...picked].filter(s => !ans.has(s));
    const ok = hit === ans.size && !extra.length, part = ans.size ? hit / ans.size * (extra.length ? 0.5 : 1) : 0;
    b.setMarks({ pick: null, good: [...ans], wrong: extra });
    const expl = { isolated: 'Un pedone è isolato quando sulle colonne vicine non ci sono pedoni dello stesso colore: nessun pedone può difenderlo.', doubled: 'Due pedoni dello stesso colore sulla stessa colonna: si ostacolano e sono più difficili da difendere.', backward: 'Un pedone arretrato è rimasto indietro rispetto ai vicini: non può essere difeso da un pedone e la casa davanti a lui è debole.', passed: 'Nessun pedone avversario davanti a lui o sulle colonne vicine: può avanzare fino alla promozione.', outpost: 'Un pezzo (spesso un cavallo) su un avamposto non può essere scacciato dai pedoni.', worst: 'Migliorare il pezzo peggiore è spesso il piano più semplice quando non c’è tattica.' }[it.type];
    X.finish({ ok, part: ok ? 0 : part, title: ok ? 'Esatto' : ans.size === 0 ? 'Non ce n’erano' : `Giusti ${hit} su ${ans.size}` },
      `<p>${ans.size ? `Risposta: ${[...ans].join(', ')} (in verde).` : 'In questa posizione non ce ne sono.'}${extra.length ? ` Non lo erano: ${extra.join(', ')}.` : ''}</p><p class="dim">${esc(expl)}</p>`);
  }
}

/* ----- Memoria della posizione ----- */
function mem(X, u) {
  const { it, ctx } = X, b = ctx.board; const g = new Chess(it.fen); u.flip(g.turn());
  b.set(it.fen, { animate: false });
  u.head('', `Osserva la posizione: sparisce fra ${it.secs} secondi.`, 'Guarda soprattutto le relazioni: chi attacca cosa, dove sono i re e i pezzi pesanti.');
  ctx.setActs([['eye', 'Sono pronto', () => hide()]]);
  const hideT = setTimeout(hide, it.secs * 1000);
  let qi = 0; const ans = [];
  function hide() {
    clearTimeout(hideT); if (X.answered || X.hidden) return; X.hidden = true;
    b.set('8/8/8/8/8/8/8/8 w - - 0 1', { animate: false }); ctx.setActs([]); ask();
    X.t0 = Date.now();
  }
  function ask() {
    const q = it.qs[qi];
    u.head(`domanda ${qi + 1} di ${it.qs.length}`, `Dov’era ${esc(pieceName(q.code))}?`, 'Tocca la casa.');
    b.tapMode = true; b.lock(false);
    b.o.onTap = sq => {
      if (X.answered) return;
      ans.push(sq); b.setMarks({ pick: [...ans] });
      qi++;
      if (qi < it.qs.length) ask(); else { b.tapMode = false; X.askConf(k => { X.conf = k; res(); }); }
    };
  }
  X.timeout = () => res();
  function res() {
    const right = it.qs.map((q, i) => ans[i] === q.sq);
    const k = right.filter(Boolean).length, ok = k === it.qs.length;
    b.set(it.fen, { animate: false }); b.setMarks({ pick: null, good: it.qs.map(q => q.sq), wrong: ans.filter((s, i) => !right[i]) });
    X.finish({ ok, part: ok ? 0 : k / it.qs.length, title: ok ? 'Tutto giusto' : `${k} su ${it.qs.length}` },
      `<ul>${it.qs.map((q, i) => `<li>${esc(pieceName(q.code))}: ${q.sq}${right[i] ? ' ✓' : ` (hai detto ${ans[i] || '–'})`}</li>`).join('')}</ul><p class="dim">I giocatori forti ricordano meglio le posizioni sensate perché le vedono come gruppi di pezzi collegati, non come pezzi sparsi.</p>`);
  }
}

/** Testo breve per il riepilogo. */
export const kindName = lk => L.KINDS[lk]?.n || lk;
export { hashS };
