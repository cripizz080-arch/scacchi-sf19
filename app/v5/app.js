// Scacchi SF19 5 — guscio dell'app: navigazione, home, progressi, impostazioni.
import * as C from './coach5.js';
import { S, LS, save, savePrefs, applyPrefs, loadData, data, esc, icon, pct, toast, sheet, confirmBox } from './core.js';
import { startSession, startFree, startPlanned, resumeSession, hasResume, previewPlan } from './drill.js';
import { gamesHTML, gamesMount } from './games.js';
import * as Q from './queue5.js';
import { buildPlan, sessionFor, TIERS } from './plan5.js';
import * as L from './lab5.js';
import { playHTML, playMount, analyzeHTML, analyzeMount, analyzeRequest } from './play.js';
import { hasFull } from './engine.js';
import { dueCards } from '../src/train/srs.js';

const VERSION = '5.2.0';
const TABS = [['train', 'Allenamento', 'target'], ['play', 'Gioca', 'swords'], ['games', 'Partite', 'search'], ['progress', 'Progressi', 'chart']];
let view = 'train';
const main = () => document.getElementById('main');

function shell() {
  document.getElementById('app').innerHTML = `
    <header class="top"><div class="brand"><b>SF</b>19 <span>Campo</span></div><span class="sp"></span>
      <span class="tag acc" id="rk"></span><button class="icobtn" id="set" aria-label="Impostazioni">${icon('gear')}</button></header>
    <main id="main"></main>
    <nav class="nav" id="nav" aria-label="Sezioni">${TABS.map(([k, n, ic]) => `<button data-v="${k}">${icon(ic)}<span>${n}</span></button>`).join('')}</nav>`;
  document.getElementById('nav').onclick = e => { const b = e.target.closest('[data-v]'); if (b) go(b.dataset.v); };
  document.getElementById('set').onclick = settings;
}
export function go(v) {
  view = v; document.body.classList.remove('focus');
  const tab = v === 'analyze' ? 'games' : v; // l'analisi di una singola partita sta dentro Partite
  document.querySelectorAll('#nav button').forEach(b => { if (b.dataset.v === tab) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
  const rk = C.rankOf(S.st.mu); const r = document.getElementById('rk'); if (r) r.textContent = `${Math.round(S.st.mu)} · ${rk.n}`;
  const m = main();
  if (v === 'train') { m.innerHTML = homeHTML(); homeMount(); }
  else if (v === 'play') { m.innerHTML = playHTML(); playMount(); }
  else if (v === 'analyze') { m.innerHTML = analyzeHTML(); analyzeMount(); }
  else if (v === 'games') { m.innerHTML = gamesHTML(); gamesMount(); }
  else if (v === 'progress') { m.innerHTML = progressHTML(); progressMount(); }
  window.scrollTo(0, 0);
}
window.addEventListener('sf:home', () => go('train'));
window.addEventListener('sf:nav', e => go(e.detail));
window.addEventListener('sf:analyze', e => { analyzeRequest(e.detail); go('analyze'); });

/* ================= HOME ================= */

function homeHTML() {
  const st = S.st, now = Date.now(), rk = C.rankOf(st.mu), today = st.days[C.dayKey(now)];
  const doneToday = (st.sessions || []).some(x => C.dayKey(x.t) === C.dayKey(now) && x.done);
  const wk = C.weekStats(st, now), streak = C.streak(st, now), res = hasResume();
  const series = C.muSeries(st, 30), first = series.length > 1 ? series[0].mu : st.mu, gain = Math.round(st.mu - first);
  const acc7 = (() => { const from = now - 7 * C.DAY, l = (st.log || []).filter(x => x.t >= from); return l.length ? l.filter(x => x.ok).length / l.length : null; })();
  const D = data(), weak = D ? C.weakThemes(st, D.themes, now, 4) : [];
  const due = dueCards(st.cards, now).length;
  return `<div class="view">
    ${res ? `<div class="card" style="border-color:var(--acc)"><div class="row"><span class="ico">${icon('pause')}</span><div class="grow"><b>Sessione da finire</b><div class="dim" style="font-size:13px">Blocco ${res.bi + 1} di ${res.plan.blocks.length} · ${res.res.length} esercizi fatti</div></div><button class="btn pri sm" id="resume">Riprendi</button></div></div>` : ''}
    <section class="hero">
      <span class="cap">${doneToday ? 'Sessione di oggi completata' : 'Sessione di oggi'}</span>
      <h1>${doneToday ? 'Ancora un giro?' : 'Allenamento automatico'}</h1>
      <p class="lead">${doneToday ? 'Il lavoro di oggi è fatto. Un’altra sessione si adatta a com’è andata la prima.' : 'Scegli quanto tempo hai: SF19 decide gli esercizi, regola la difficoltà e ti dice cosa migliorare.'}</p>
      <div class="chips" id="dur" role="group" aria-label="Durata">${C.DURATIONS.map(m => `<button class="chip" data-m="${m}" aria-pressed="${S.pr.min === m}">${m} min</button>`).join('')}</div>
      <div class="plan" id="plan"><div class="row"><span class="spin"></span><span class="dim">Preparo il programma…</span></div></div>
      <button class="btn pri big" id="start">${icon('play')} Inizia · ${S.pr.min} minuti</button>
    </section>
    <div class="card">
      <div class="lvl"><div><span class="cap">Livello</span><div class="num big">${Math.round(st.mu)}</div></div>
        <div class="t"><b>${esc(rk.n)}</b><span class="dim" style="font-size:13px">${rk.next ? `${rk.toNext} punti a ${esc(rk.next)}` : 'Categoria massima'}</span><div class="bar" style="margin-top:8px"><i style="width:${Math.round(rk.frac * 100)}%"></i></div></div>
        ${series.length > 1 ? `<span class="tag ${gain >= 0 ? 'acc' : 'bad'}">${gain >= 0 ? '+' : ''}${gain} in 30 g</span>` : ''}</div>
    </div>
    <div class="kpis">
      <div class="kpi"><span class="num">${pct(acc7)}</span><span>Precisione 7g</span></div>
      <div class="kpi"><span class="num">${today?.n || 0}</span><span>Esercizi oggi</span></div>
      <div class="kpi"><span class="num">${streak}</span><span>Giorni di fila</span></div>
      <div class="kpi"><span class="num">${wk.sessions}</span><span>Sessioni sett.</span></div>
    </div>
    ${planHTML(st, now, weak)}
    <div><span class="cap">Allenamento libero</span></div>
    <div class="free">
      <button class="fbtn" data-free="tac"><span class="ico">${icon('bolt')}</span><b>Tattica continua</b><small>Senza fine, la difficoltà segue te.</small></button>
      <button class="fbtn" data-free="calc"><span class="ico">${icon('eye')}</span><b>Calcolo alla cieca</b><small>Varianti intere senza muovere i pezzi.</small></button>
      <button class="fbtn" data-free="threat"><span class="ico">${icon('shield')}</span><b>Minacce e difesa</b><small>Leggi la mossa avversaria, poi fermala.</small></button>
      <button class="fbtn" data-free="review"><span class="ico">${icon('repeat')}</span><b>I miei errori</b><small>${due ? `${due} da ripassare adesso` : `${Object.keys(st.cards || {}).length} in memoria`}</small></button>
      <button class="fbtn wide" data-free="lab"><span class="ico">${icon('brain')}</span><b>Laboratorio pattern</b><small>Riconosci i motivi, trova le condizioni, confronta le candidate, leggi l’avversario. Prima della risposta dici quanto sei sicuro.</small></button>
      <button class="fbtn wide" data-hard><span class="ico">${icon('trophy')}</span><b>Sfida avanzata</b><small>Advanced, Expert, Elite: sopra il tuo livello ordinario, più motivi insieme, mosse tranquille e difese nascoste. Soluzioni verificate da Stockfish 19.</small></button>

    </div>
  </div>`;
}
async function homeMount() {
  const m = main();
  m.querySelector('#resume')?.addEventListener('click', () => resumeSession());
  m.querySelector('#start').onclick = () => startSession(S.pr.min);
  m.querySelectorAll('[data-free]').forEach(b => b.onclick = () => startFree(b.dataset.free));
  m.querySelector('[data-hard]')?.addEventListener('click', hardSheet);
  m.querySelectorAll('[data-pri]').forEach(b => b.onclick = () => startPri(b.dataset.pri));
  m.querySelector('#pgo')?.addEventListener('click', () => go('games'));
  m.querySelectorAll('[data-go]').forEach(b => b.onclick = () => go(b.dataset.go));
  m.querySelectorAll('#dur [data-m]').forEach(b => b.onclick = () => { S.pr.min = +b.dataset.m; savePrefs(); m.querySelectorAll('#dur [data-m]').forEach(x => x.setAttribute('aria-pressed', x === b)); m.querySelector('#start').innerHTML = `${icon('play')} Inizia · ${S.pr.min} minuti`; drawPlan(); });
  const hadData = !!data();
  await drawPlan();
  if (!hadData && view === 'train' && !document.body.classList.contains('focus')) { // i temi deboli servono i dati: si ridisegna una volta
    const w = main().querySelector('.weak'); if (w && data()) { const tmp = document.createElement('div'); tmp.innerHTML = homeHTML(); const nw = tmp.querySelector('.weak'); if (nw) w.replaceWith(nw); }
  }
}
async function drawPlan() {
  const p = await previewPlan(S.pr.min); const el = main().querySelector('#plan'); if (!el) return;
  el.innerHTML = p.blocks.map(b => { const i = C.BLOCKS[b.k]; const sub = b.k === 'focus' ? b.themes.map(C.themeName).join(' · ') + (p.fromGames?.length ? ' · dalle tue partite' : '') : i.why; return `<div class="pstep"><span class="ico">${icon(i.icon, 's')}</span><span class="t"><b>${esc(i.n)}</b><small>${esc(sub)}</small></span><span class="num">${b.n}</span></div>`; }).join('');
}

/* ================= IL MIO PIANO ================= */

let PLAN = [];
function planHTML(st, now, weak) {
  const gp = LS.get('gprof5'), D = data();
  const log30 = (st.log || []).filter(x => x.t >= now - 30 * C.DAY && String(x.topic).startsWith('lab:'));
  const by = {}; for (const x of log30) { const k = x.topic.slice(4); (by[k] ||= { n: 0, ok: 0 }).n++; by[k].ok += x.ok; }
  const labWeak = Object.entries(by).filter(([, v]) => v.n >= 8 && v.ok / v.n < 0.6).map(([k, v]) => ({ kind: k, name: L.KINDS[k]?.n || k, n: v.n, acc: v.ok / v.n })).sort((a, b) => a.acc - b.acc);
  PLAN = buildPlan(gp, st, { themeName: C.themeName, weakThemes: D ? C.weakThemes(st, D.themes, now, 6, gp?.bias) : weak, labWeak, now });
  const fmtD = t => new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' });
  const cards = Object.values(st.cards || {});
  const weakList = `<div class="weak">${weak.length ? weak.map(w => { const x = w.x; const v = x ? Math.round(x.mu) : null; const fr = x ? Math.max(.06, Math.min(1, (x.mu - 400) / 1800)) : .06; return `<div class="wrow"><b>${esc(C.themeName(w.t))}</b><span class="num">${x && x.n >= 3 ? v : '<span class="tag">nuovo</span>'}</span><div class="bar"><i style="width:${Math.round(fr * 100)}%;background:${x && x.n >= 3 && x.mu < st.mu - 80 ? 'var(--warn)' : 'var(--acc)'}"></i></div></div>`; }).join('') : '<p class="dim">Dopo la prima sessione qui compaiono i temi su cui lavorare.</p>'}</div>`;
  return `<div class="card"><div class="head"><h2>${icon('map', 's')} Il mio piano</h2><button class="btn sm ghost" data-go="progress">Progressi ${icon('right', 's')}</button></div>
    ${PLAN.length ? `<p class="dim" style="font-size:13px">Ogni priorità nasce da una debolezza osservata${gp?.games ? ` in ${gp.games} partite analizzate e` : ''} negli esercizi. La sessione automatica qui sopra ne tiene già conto.</p>
      <div class="prios">${PLAN.map((p, i) => { const gc = cards.filter(c => c.src?.origin?.w === p.id); const nx = gc.length ? Math.min(...gc.map(c => c.due)) : null;
        return `<div class="prio"><div class="row"><span class="num pn">${i + 1}</span><b class="grow">${esc(p.title)}</b><span class="tag ${p.src === 'partite' ? 'acc' : 'info'}">${p.src === 'partite' ? 'dalle partite' : 'dagli esercizi'}</span></div>
          <p class="dim" style="font-size:13px">${esc(p.why)}</p>
          <details><summary>Obiettivo, livello e ripasso</summary><ul class="pl">
            <li><b>Obiettivo:</b> ${esc(p.goal.text)}</li>
            <li><b>Cosa alleni:</b> ${esc([...p.themes.map(C.themeName), ...p.lab.map(k => L.KINDS[k]?.n || k)].join(', ') || 'posizioni delle tue partite')}</li>
            <li><b>Difficoltà:</b> ${p.level} (livello generale ${Math.round(st.mu)})</li>
            <li><b>Finora:</b> ${p.prev ? `${Math.round(p.prev.acc * 100)}% su ${p.prev.n} esercizi collegati` : 'nessun esercizio collegato ancora'}</li>
            <li><b>Confidenza della diagnosi:</b> ${esc(p.conf.k)}</li>
            <li><b>Prossimo ripasso:</b> ${nx ? (nx <= now ? 'adesso' : fmtD(nx)) : gc.length ? '–' : 'nessuna posizione delle tue partite in ripasso'}${gc.length ? ` · ${gc.length} posizioni tue` : ''}</li></ul></details>
          <button class="btn sm pri" data-pri="${i}">${icon('play', 's')} Allena questa priorità</button></div>`; }).join('')}</div>`
    : `<p class="dim" style="font-size:13px">${gp?.games ? 'Dalle partite analizzate non emerge ancora una debolezza con confidenza sufficiente.' : 'Collega Chess.com (o importa le tue partite) in <b>Partite</b>: il piano nascerà dai tuoi errori reali.'} Intanto, i temi su cui lavorare negli esercizi:</p>${weakList}
      ${gp?.games ? '' : `<button class="btn" id="pgo">${icon('link', 's')} Collega le mie partite</button>`}`}
  </div>`;
}
function startPri(i) {
  const p = PLAN[+i]; if (!p) return;
  const gc = Object.values(S.st.cards || {}).filter(c => c.src?.origin?.w === p.id).length;
  startPlanned(sessionFor(p, { min: S.pr.min, haveHard: true, gameCards: gc }));
}
function hardSheet() {
  const el = document.createElement('div'); el.className = 'sheet';
  el.innerHTML = `<div class="pan" role="dialog" aria-modal="true" aria-label="Sfida avanzata"><div class="head"><h2>${icon('trophy', 's')} Sfida avanzata</h2><button class="icobtn" data-x aria-label="Chiudi">${icon('x')}</button></div>
    <p class="muted">Le fasce sono relative al tuo livello di allenamento (${Math.round(S.st.mu)}) e sono etichette interne di SF19: non certificano un Elo.</p>
    ${Object.entries(TIERS).map(([k, t]) => `<button class="li" data-t="${k}"><span class="t"><b>${t.n}</b><small>${esc(t.why)} Difficoltà circa ${Math.round(S.st.mu + t.gap[0])}–${Math.round(S.st.mu + t.gap[1])}.</small></span>${icon('right', 's')}</button>`).join('')}</div>`;
  document.body.appendChild(el);
  el.onclick = e => { if (e.target === el) el.remove(); };
  el.querySelector('[data-x]').onclick = () => el.remove();
  el.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { el.remove(); startFree('hard', b.dataset.t); });
}

/* ================= PROGRESSI ================= */

function chartSVG(series) {
  if (series.length < 2) return '<p class="empty">Il grafico compare dopo il secondo giorno di allenamento.</p>';
  const W = 600, H = 170, pad = 22, ys = series.map(x => x.mu), lo = Math.min(...ys) - 30, hi = Math.max(...ys) + 30;
  const X = i => pad + i * (W - 2 * pad) / (series.length - 1), Y = v => H - pad - (v - lo) / (hi - lo) * (H - 2 * pad);
  const pts = series.map((x, i) => `${X(i).toFixed(1)},${Y(x.mu).toFixed(1)}`).join(' ');
  const grid = [lo + 30, (lo + hi) / 2, hi - 30].map(v => `<line x1="${pad}" x2="${W - pad}" y1="${Y(v)}" y2="${Y(v)}" stroke="#262D37" stroke-dasharray="3 5"/><text x="${W - pad}" y="${Y(v) - 4}" fill="#6D7885" font-size="11" text-anchor="end" font-family="Barlow Condensed">${Math.round(v)}</text>`).join('');
  const last = series[series.length - 1];
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Andamento del livello">
    <defs><linearGradient id="cg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#C8F031" stop-opacity=".28"/><stop offset="1" stop-color="#C8F031" stop-opacity="0"/></linearGradient></defs>
    ${grid}<polygon points="${X(0)},${H - pad} ${pts} ${X(series.length - 1)},${H - pad}" fill="url(#cg)"/>
    <polyline points="${pts}" fill="none" stroke="#C8F031" stroke-width="2.5" vector-effect="non-scaling-stroke" stroke-linejoin="round"/>
    <circle cx="${X(series.length - 1)}" cy="${Y(last.mu)}" r="4" fill="#C8F031"/></svg>
    <div class="row" style="justify-content:space-between"><span class="dim" style="font-size:12px">${series[0].k.split('-').reverse().slice(0, 2).join('/')}</span><span class="dim" style="font-size:12px">oggi</span></div>`;
}
function progressHTML() {
  const st = S.st, now = Date.now(), rk = C.rankOf(st.mu), areas = C.areaStats(st, now, 30), rr = C.repeatRate(st, now);
  const total = (st.n || 0) + Object.values(st.lab?.cells || {}).reduce((a, c) => a + c.n, 0), ses = st.sessions || [];
  const D = data(), tthemes = D ? D.themes : C.ORDER;
  const open = new Set(C.openThemes(st, tthemes));
  const all = [...C.ORDER.filter(t => tthemes.includes(t)), 'calc', 'vis', 'threat', 'save', ...(st.th.partite ? ['partite'] : [])];
  const shown = all.filter(t => st.th[t] || open.has(t) || !C.THEME[t] || ['calc', 'vis', 'threat', 'save', 'partite'].includes(t)), locked = all.length - shown.length;
  const tiles = shown.map(t => {
    const x = st.th[t], ok = x && x.n >= 3, acc = x && x.n ? x.ok / x.n : null;
    const col = !ok ? 'var(--fg3)' : x.mu >= st.mu + 50 ? 'var(--acc)' : x.mu >= st.mu - 80 ? 'var(--info)' : 'var(--warn)';
    return `<div class="th ${ok ? '' : 'new'}"><b>${esc(C.themeName(t))}</b><div class="row"><span class="num" style="color:${col}">${ok ? Math.round(x.mu) : '–'}</span><span class="dim" style="font-size:12px">${x ? `${x.n} es · ${pct(acc)}` : open.has(t) || !C.THEME[t] ? 'da provare' : 'si apre più avanti'}</span></div><div class="bar"><i style="width:${ok ? Math.round(Math.max(.05, Math.min(1, (x.mu - 400) / 1800)) * 100) : 0}%;background:${col}"></i></div></div>`;
  }).join('');
  return `<div class="view">
    <div class="card"><div class="head"><div><span class="cap">Livello di allenamento</span><div class="row" style="align-items:flex-end;gap:12px"><span class="num" style="font-size:56px;line-height:.9">${Math.round(st.mu)}</span><span class="tag acc">${esc(rk.n)}</span></div></div></div>
      ${chartSVG(C.muSeries(st, 90))}
      <p class="note">Stima interna di SF19 calcolata sugli esercizi (vittorie e sconfitte contro esercizi di difficoltà nota). Non è un Elo FIDE né un punteggio online.</p></div>
    <div class="kpis">
      <div class="kpi"><span class="num">${total}</span><span>Esercizi</span></div>
      <div class="kpi"><span class="num">${ses.length}</span><span>Sessioni</span></div>
      <div class="kpi"><span class="num">${rr == null ? '–' : pct(rr)}</span><span>Ripetuti</span></div>
      <div class="kpi"><span class="num">${Object.keys(st.cards || {}).length}</span><span>In ripasso</span></div>
    </div>
    ${labHTML(st, now)}
    <div class="card"><h2>Aree · ultimi 30 giorni</h2>
      ${Object.keys(C.BLOCKS).map(k => { const a = areas[k]; const acc = a ? a.ok / a.n : null; return `<div class="wrow"><b>${esc(C.BLOCKS[k].n)}</b><span class="num">${a ? pct(acc) : '–'}</span><div class="bar"><i style="width:${acc == null ? 0 : Math.round(acc * 100)}%;background:${acc == null ? 'transparent' : acc >= .75 ? 'var(--acc)' : acc >= .5 ? 'var(--warn)' : 'var(--bad)'}"></i></div></div>`; }).join('')}
    </div>
    <div class="card"><div class="head"><h2>Temi</h2><span class="dim" style="font-size:12px"><span style="color:var(--acc)">●</span> forte <span style="color:var(--info)">●</span> in linea <span style="color:var(--warn)">●</span> da migliorare</span></div><div class="themes">${tiles}</div>${locked ? `<p class="note">Altri ${locked} temi si aprono man mano che consolidi quelli di base.</p>` : ''}</div>
    <div class="card"><h2>Categorie</h2><div class="list">${C.RANKS.map((r, i) => `<div class="li"><span class="num" style="width:56px;color:${i === rk.i ? 'var(--acc)' : 'var(--fg3)'}">${r.min || '–'}</span><span class="t"><b style="${i === rk.i ? 'color:var(--acc)' : i > rk.i ? 'color:var(--fg3)' : ''}">${esc(r.n)}</b></span>${i < rk.i ? icon('check', 's') : i === rk.i ? '<span class="tag acc">ora</span>' : ''}</div>`).join('')}</div>
      <p class="note">Nomi ispirati alle categorie italiane per dare un’idea dei traguardi: sono soglie interne di SF19, non titoli.</p></div>
    <div class="card"><h2>Ultime sessioni</h2>${ses.length ? `<div class="list">${ses.slice(-10).reverse().map(x => `<div class="li"><span class="ico">${icon(x.done ? 'check' : 'pause')}</span><span class="t"><b>${new Date(x.t).toLocaleDateString('it-IT', { weekday: 'short', day: 'numeric', month: 'short' })} · ${x.min ? x.min + ' min' : 'libero'}</b><small>${x.ok}/${x.n} giusti${x.focus?.length ? ' · ' + esc(x.focus.map(C.themeName).join(', ')) : ''}</small></span><span class="num" style="font-size:20px;color:${x.mu1 >= x.mu0 ? 'var(--acc)' : 'var(--bad)'}">${x.mu1 >= x.mu0 ? '+' : ''}${x.mu1 - x.mu0}</span></div>`).join('')}</div>` : '<p class="empty">Nessuna sessione ancora.</p>'}</div>
  </div>`;
}
/** Cruscotto del laboratorio: 12 misure, calibrazione della fiducia, abitudini, matrice delle debolezze. */
function labHTML(st, now) {
  const M = L.metrics(st, now), cal = L.calibration(st.lab), H = L.habits(st.lab), W = L.weakCells(st.lab, now, 8), lab = st.lab || L.newLab();
  const fmt = m => m.v == null ? '–' : m.unit === 's' ? m.v.toFixed(1) + ' s' : pct(m.v);
  const col = m => m.v == null || m.unit ? 'var(--fg)' : (m.low ? 1 - m.v : m.v) >= .75 ? 'var(--acc)' : (m.low ? 1 - m.v : m.v) >= .5 ? 'var(--warn)' : 'var(--bad)';
  const tiles = M.map(m => `<div class="mt" title="${esc(m.def)}"><span class="num" style="color:${col(m)}">${fmt(m)}</span><b>${esc(m.n)}</b><small>${m.cnt ? `${m.cnt} prove` : 'nessun dato'}${m.extra ? ' · ' + esc(m.extra) : ''}</small></div>`).join('');
  const calRows = cal.lv.map(l => `<div class="wrow"><b>${esc(l.n)}</b><span class="num">${l.acc == null ? '–' : pct(l.acc)}</span><div class="bar cal"><i style="width:${l.acc == null ? 0 : Math.round(l.acc * 100)}%"></i><u style="left:${Math.round(l.p * 100)}%"></u></div></div>`).join('');
  const habs = H.filter(h => h.cnt > 0).map(h => `<div class="li"><span class="ico" style="${h.flag ? 'color:var(--warn)' : h.cnt < 8 ? 'color:var(--fg3)' : ''}">${icon(h.flag ? 'target' : h.cnt < 8 ? 'clock' : 'check')}</span><span class="t"><b>${esc(h.n)}</b><small>${esc(h.d)}</small></span><span class="num" style="font-size:18px">${h.r == null ? '–' : pct(h.r)}<small class="dim" style="font-size:11px;display:block;text-align:right">${h.cnt < 8 ? 'pochi casi' : h.cnt + ' casi'}</small></span></div>`).join('');
  const SN = { nuovo: 'nuovo', 'in corso': 'in corso', consolidato: 'consolidato', 'da verificare': 'da verificare' };
  const pName = p => p.startsWith('struct:') ? L.STRUCT[p.slice(7)] || p : p === 'cand' ? 'candidate' : p === 'threat' ? 'minacce' : p === 'mem' ? 'memoria' : C.themeName(p);
  const cells = W.map(x => `<div class="li"><span class="t"><b>${esc(pName(x.pattern))}</b><small>${esc(L.SKILLS[x.skill] || x.skill)} · ${x.c.n} esercizi · ${x.m.n || 0} posizioni diverse</small></span><span class="tag ${x.m.s === 'consolidato' ? 'acc' : x.m.s === 'da verificare' ? 'warn' : ''}">${esc(SN[x.m.s] || x.m.s)}</span></div>`).join('');
  const fs = (b) => b.n ? `${pct(b.ok / b.n)} su ${b.n}` : '–';
  return `<div class="card"><div class="head"><h2>Laboratorio pattern</h2><span class="dim" style="font-size:12px">ultimi 30 giorni</span></div>
    <div class="mts">${tiles}</div>
    <p class="note">Tutte queste sono misure: conteggi diretti delle tue risposte. I livelli per tema più sotto sono invece stime del modello. La velocità non è l’obiettivo principale.</p>
    <details class="more"><summary>Come si calcola ogni misura</summary><ul>${M.map(m => `<li><b>${esc(m.n)}</b>: ${esc(m.def)}</li>`).join('')}</ul></details>
  </div>
  <div class="card"><h2>Fiducia e risposte</h2>${cal.n ? `${calRows}<p class="note">La barra è la percentuale di risposte giuste; il segno verticale è quanto dovrebbe essere se la fiducia fosse ben calibrata. ${cal.over > 0.05 ? 'Per ora tendi a sentirti più sicuro di quanto risulti.' : cal.over < -0.05 ? 'Per ora risolvi più di quanto credi.' : 'Per ora la tua fiducia corrisponde ai risultati.'}</p>` : '<p class="empty">Nel laboratorio, prima di vedere la risposta, dici quanto sei sicuro: qui vedrai se la tua fiducia corrisponde ai risultati.</p>'}
    <div class="wrow"><b>D’istinto (10 s)</b><span class="num" style="font-size:16px">${fs(lab.fast)}</span></div><div class="wrow"><b>Con calma</b><span class="num" style="font-size:16px">${fs(lab.slow)}</span></div>
  </div>
  <div class="card"><h2>Abitudini nelle decisioni</h2>${habs ? `<div class="list">${habs}</div><p class="note">Comportamenti osservati negli esercizi, non giudizi sulla persona. Un segnale compare solo dopo almeno 8 casi.</p>` : '<p class="empty">Servono alcuni esercizi del laboratorio per vedere le prime tendenze.</p>'}</div>
  ${cells ? `<div class="card"><h2>Matrice delle debolezze</h2><div class="list">${cells}</div><p class="note">Un motivo è “consolidato” solo dopo almeno 4 posizioni diverse, in almeno 2 giorni, con l’80% di risposte giuste. Se passano 3 settimane o sbagli, torna “da verificare”.</p></div>` : ''}`;
}
function progressMount() { if (!data()) loadData().then(() => { if (view === 'progress' && !document.body.classList.contains('focus')) go('progress'); }); }

/* ================= IMPOSTAZIONI ================= */

async function settings() {
  const p = S.pr, full = await hasFull().catch(() => false);
  sheet(`<div class="row"><h2 class="grow">Impostazioni</h2><button class="icobtn" data-close aria-label="Chiudi">${icon('x')}</button></div>
    <div class="setrow"><div class="t"><b>Avvio automatico</b><small>All’apertura parte la sessione di oggi (puoi annullare).</small></div><label class="switch"><input type="checkbox" id="s-auto" ${p.auto ? 'checked' : ''}><i></i></label></div>
    <div class="setrow"><div class="t"><b>Suoni</b></div><label class="switch"><input type="checkbox" id="s-snd" ${p.sound ? 'checked' : ''}><i></i></label></div>
    <div class="setrow"><div class="t"><b>Coordinate sulla scacchiera</b></div><label class="switch"><input type="checkbox" id="s-co" ${p.coords ? 'checked' : ''}><i></i></label></div>
    <div><span class="cap">Scacchiera</span><div class="swatches" style="margin-top:8px">${[['torneo', '#EEEED2', '#769656'], ['grafite', '#D9DFE5', '#74859A'], ['legno', '#F0D9B5', '#B58863'], ['notte', '#9DA9B5', '#3E4B59']].map(([k, l, d]) => `<button data-b="${k}" aria-pressed="${p.board === k}" aria-label="${k}"><i style="background:${l}"></i><i style="background:${d}"></i><i style="background:${d}"></i><i style="background:${l}"></i></button>`).join('')}</div></div>
    <div><span class="cap">Motore</span><div class="seg" style="margin-top:8px" id="s-eng"><button data-e="lite" aria-pressed="${p.engine !== 'full'}">Stockfish 19 Lite</button><button data-e="full" aria-pressed="${p.engine === 'full'}">Completo</button></div>
      <p class="note" style="margin-top:6px">${full ? 'Il motore completo è già nel dispositivo.' : 'Il completo è più forte nelle analisi: sul sito va scaricato una volta (99 MB).'} Gli esercizi funzionano anche senza motore.</p></div>
    <div class="sep"></div>
    <div><span class="cap">I tuoi dati</span><p class="note" style="margin:6px 0 8px">Restano solo su questo dispositivo. Esportali per tenerne una copia o spostarli. Importa accetta anche i backup della versione 4.</p>
      <div class="acts"><button class="btn sm" id="s-exp">Esporta</button><button class="btn sm" id="s-imp">Importa</button></div><textarea id="s-txt" hidden aria-label="Dati"></textarea></div>
    <a class="btn sm ghost" href="classic.html" style="text-decoration:none">Versione precedente (4.0) con tutte le vecchie funzioni ${icon('right', 's')}</a>
    <button class="btn sm ghost" id="s-reset" style="color:var(--bad)">Azzera i progressi dell’allenamento</button>
    <p class="note">Scacchi SF19 ${VERSION} · Stockfish 19 (GPLv3) · esercizi da Lichess (CC0) verificati con Stockfish.</p>`, (pan, close) => {
    pan.querySelector('[data-close]').onclick = close;
    const sw = (id, k) => pan.querySelector(id).onchange = e => { S.pr[k] = e.target.checked; savePrefs(); };
    sw('#s-auto', 'auto'); sw('#s-snd', 'sound'); sw('#s-co', 'coords');
    pan.querySelectorAll('[data-b]').forEach(b => b.onclick = () => { S.pr.board = b.dataset.b; savePrefs(); pan.querySelectorAll('[data-b]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    pan.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { S.pr.engine = b.dataset.e; S.pr.engineSet = true; savePrefs(); pan.querySelectorAll('[data-e]').forEach(x => x.setAttribute('aria-pressed', x === b)); });
    const ta = pan.querySelector('#s-txt');
    pan.querySelector('#s-exp').onclick = () => { ta.hidden = false; ta.value = JSON.stringify({ app: 'sf19', v: VERSION, pro5: S.st, prefs: S.pr, games5: LS.get('games5') || [] }); ta.select(); try { navigator.clipboard?.writeText(ta.value); toast('Dati copiati: incollali dove vuoi conservarli'); } catch { } };
    pan.querySelector('#s-imp').onclick = () => {
      if (ta.hidden) { ta.hidden = false; ta.value = ''; ta.placeholder = 'Incolla qui i dati esportati e premi di nuovo Importa'; ta.focus(); return; }
      try {
        const d = JSON.parse(ta.value.trim());
        if (d.app === 'sf19' && d.pro5?.v) { S.st = d.pro5; if (d.games5) LS.set('games5', d.games5); }
        else if (d.app === 'scacchi-sf19' && d.train) { LS.set('train', d.train); if (d.prefs) LS.set('prefs', d.prefs); if (d.games) LS.set('games', d.games); S.st = C.migrate(d.train, Date.now()); } // backup della 4.0
        else throw 0;
        save(); toast('Dati importati'); close(); go(view);
      } catch { toast('Testo non valido'); }
    };
    pan.querySelector('#s-reset').onclick = async () => { close(); if (await confirmBox('Azzerare i progressi?', 'Livello, temi, ripassi e cronologia dell’allenamento verranno cancellati. Le partite salvate restano.', 'Azzera', 'Annulla')) { S.st = C.newState(); save(); LS.del('pro5sess'); toast('Progressi azzerati'); go(view); } };
  });
  // le modifiche alla scacchiera si vedono subito; le altre alla prossima schermata
}

/* ================= AVVIO ================= */

function autostart() {
  const now = Date.now();
  const doneToday = (S.st.sessions || []).some(x => C.dayKey(x.t) === C.dayKey(now));
  if (!S.pr.auto || doneToday || hasResume() || /[?&]noauto/.test(location.search)) return;
  let n = 5;
  const d = document.createElement('div'); d.className = 'auto'; d.setAttribute('role', 'dialog');
  d.innerHTML = `<span class="cap">Sessione di oggi · ${S.pr.min} minuti</span><span class="num" id="an">${n}</span><p>Si parte da solo. SF19 ha già preparato gli esercizi in base ai tuoi ultimi risultati.</p>
    <div class="acts" style="width:min(360px,100%)"><button class="btn" id="ano">Non ora</button><button class="btn pri" id="ago">${icon('play', 's')} Parti subito</button></div>
    <button class="btn sm ghost" id="aoff">Non avviare più da solo</button>`;
  document.body.appendChild(d);
  const t = setInterval(() => { n--; const e = d.querySelector('#an'); if (e) e.textContent = n; if (n <= 0) fire(); }, 1000);
  const stop = () => { clearInterval(t); d.remove(); };
  const fire = () => { stop(); startSession(S.pr.min); };
  d.querySelector('#ago').onclick = fire;
  d.querySelector('#ano').onclick = stop;
  d.querySelector('#aoff').onclick = () => { S.pr.auto = false; savePrefs(); stop(); toast('Avvio automatico disattivato (si riattiva dalle impostazioni)'); };
}

async function boot() {
  applyPrefs(); save(); shell(); go('train');
  if (!S.pr.engineSet) hasFull().then(f => { if (f && !S.pr.engineSet && S.pr.engine !== 'full') { S.pr.engine = 'full'; savePrefs(); } });
  loadData().then(() => { if (view === 'train' && !document.body.classList.contains('focus')) { const w = main().querySelector('.weak'); if (w) { const tmp = document.createElement('div'); tmp.innerHTML = homeHTML(); const nw = tmp.querySelector('.weak'); if (nw) w.replaceWith(nw); } } });
  setTimeout(autostart, 400);
  Q.autoStart(); // sincronizzazione e analisi delle partite in background
}
boot();
