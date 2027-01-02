// Sezione "Partite": collegamento a Chess.com, archivio con filtri, "La mia intelligenza scacchistica".
import { Chess } from '../chess.js';
import { S, LS, esc, icon, pct, toast, confirmBox, itSan } from './core.js';
import * as C from './coach5.js';
import * as L from './lab5.js';
import * as DB from './gamedb.js';
import * as CC from './chesscom.js';
import * as Q from './queue5.js';
import { profile, filterGames, weakName, weakWhy, TC_NAME } from './diagnose.js';
import { CATS, subName, CLS_NAME } from './review5.js';

const main = () => document.getElementById('main');
const nav = v => window.dispatchEvent(new CustomEvent('sf:nav', { detail: v }));
let TAB = null, F = { tc: 'all', color: 'all', res: 'all', opp: '', from: '', to: '', eloMin: '', eloMax: '' }, SHOW = 40, IF = { tc: 'all', color: 'all' };
const fmtD = t => t ? new Date(t).toLocaleDateString('it-IT', { day: 'numeric', month: 'short', year: 'numeric' }) : '–';
const fmtDT = t => t ? new Date(t).toLocaleString('it-IT', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : 'mai';
const sanOf = (fen, u) => { try { return itSan(new Chess(fen).move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] }).san); } catch { return u; } };

export function gamesHTML() {
  const acc = Q.account();
  TAB ||= acc ? 'intel' : 'conn';
  return `<div class="view">
    <div class="seg" id="gtab" role="tablist">${[['intel', 'Intelligenza'], ['arch', 'Archivio'], ['conn', 'Collegamento']].map(([k, n]) => `<button data-t="${k}" aria-pressed="${TAB === k}">${n}</button>`).join('')}</div>
    <div id="gq" class="gq"></div>
    <div id="gbody"><div class="row"><span class="spin"></span><span class="dim">Carico le partite…</span></div></div>
  </div>`;
}
export async function gamesMount() {
  const r = main();
  r.querySelectorAll('#gtab [data-t]').forEach(b => b.onclick = () => { TAB = b.dataset.t; r.querySelectorAll('#gtab [data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); draw(); });
  qStatus(Q.status());
  await draw();
}
window.addEventListener('sf:gq', e => { qStatus(e.detail); if (e.detail.phase === 'idle' && document.getElementById('gbody') && TAB !== 'conn') draw(); });
function qStatus(s) {
  const el = document.getElementById('gq'); if (!el) return;
  const busy = ['sync', 'analyze', 'paused'].includes(s.phase);
  el.innerHTML = busy || s.phase === 'error' || s.phase === 'stopped' ? `<div class="row">${busy && s.phase !== 'paused' ? '<span class="spin"></span>' : icon(s.phase === 'error' ? 'x' : 'pause', 's')}
    <span class="grow dim" style="font-size:13px">${esc(s.phase === 'paused' ? 'Analisi in pausa: riprende quando esci dall’esercizio o dalla partita' : s.msg || '')}${s.phase === 'analyze' && s.todo ? ` · ${s.done} di ${s.todo}` : ''}</span>
    ${busy ? `<button class="btn sm ghost" id="gqs">Ferma</button>` : ''}</div>${s.phase === 'analyze' ? `<div class="bar" style="margin-top:6px"><i style="width:${Math.round((s.frac || 0) * 100)}%"></i></div>` : ''}` : '';
  el.querySelector('#gqs')?.addEventListener('click', () => Q.stop());
}
async function draw() {
  const b = document.getElementById('gbody'); if (!b) return;
  const games = await DB.allGames();
  if (TAB === 'conn') { b.innerHTML = connHTML(games); connMount(b); }
  else if (TAB === 'arch') { b.innerHTML = archHTML(games); archMount(b, games); }
  else { b.innerHTML = intelHTML(games); intelMount(b, games); }
}

/* ================= COLLEGAMENTO ================= */

function connHTML(games) {
  const acc = Q.account(), p = Q.prefs();
  const nCC = games.filter(g => g.src === 'chesscom').length, pend = games.filter(g => !g.an).length;
  const chips = (id, opts, cur, multi) => `<div class="chips" id="${id}">${opts.map(([k, n]) => `<button class="chip" data-v="${k}" aria-pressed="${multi ? cur.includes(k) : cur === k}">${n}</button>`).join('')}</div>`;
  const prefsBlock = `
    <div><span class="cap">Cadenze da importare e analizzare</span>${chips('ptc', [['rapid', 'Rapid'], ['blitz', 'Blitz'], ['bullet', 'Bullet'], ['daily', 'Daily']], p.tcs, true)}</div>
    <label class="tog"><input type="checkbox" id="prated" ${p.rated ? 'checked' : ''}> Solo partite classificate</label>
    <div><span class="cap">Sincronizzazione automatica</span>${chips('pfreq', [['open', 'A ogni apertura'], ['day', 'Ogni giorno'], ['week', 'Ogni settimana'], ['manual', 'Solo a mano']], p.freq)}</div>
    <label class="tog"><input type="checkbox" id="pauto" ${p.auto ? 'checked' : ''}> Analizza da sola le partite nuove (in pausa durante esercizi e partite)</label>
    <div><span class="cap">Profondità dell’analisi</span>${chips('pq', Object.entries(Q.QUALITY).map(([k, v]) => [k, `${v.n} · ${v.ms} ms`]), p.q)}</div>
    <label class="tog"><input type="checkbox" id="pcards" ${p.cards ? 'checked' : ''}> I miei errori diventano esercizi di ripasso</label>`;
  return `
  ${acc ? `<div class="card"><div class="head"><h2>${icon('link', 's')} Chess.com</h2><span class="tag ok">Collegato</span></div>
      <div class="row"><div class="grow"><b style="font-size:18px">${esc(acc.name || acc.user)}</b><div class="dim" style="font-size:13px">Ultima sincronizzazione: ${fmtDT(acc.last)}${acc.lastAdded != null ? ` · ${acc.lastAdded} nuove` : ''}</div></div>
        <a class="btn sm ghost" href="${esc(acc.url || 'https://www.chess.com/member/' + acc.user)}" target="_blank" rel="noopener">Profilo</a></div>
      <div class="kpis" style="grid-template-columns:repeat(3,1fr)"><div class="kpi"><span class="num">${nCC}</span><span>Importate</span></div><div class="kpi"><span class="num">${pend}</span><span>Da analizzare</span></div><div class="kpi"><span class="num">${games.filter(g => g.an && !g.an.bad).length}</span><span>Analizzate</span></div></div>
      ${acc.ratings ? `<p class="note">Rating Chess.com al collegamento (dati del sito, non calcolati da SF19): ${['rapid', 'blitz', 'bullet', 'daily'].filter(k => acc.ratings[k]).map(k => `${TC_NAME[k]} ${acc.ratings[k]}`).join(' · ') || 'nessuno'}.</p>` : ''}
      <div class="acts"><button class="btn pri" id="csync">${icon('sync', 's')} Sincronizza ora</button><button class="btn" id="canal">${icon('search', 's')} Analizza la coda</button><button class="btn ghost" id="cunl">Scollega</button></div>
    </div>
    <div class="card"><h2>Preferenze</h2>${prefsBlock}</div>`
  : `<div class="card"><div class="head"><h2>${icon('link', 's')} Collega Chess.com</h2><span class="tag info">API pubblica</span></div>
      <p class="muted">Scrivi il tuo nome utente. SF19 legge solo le partite pubbliche con l’API ufficiale di Chess.com: nessuna password, nessun accesso al tuo account.</p>
      <div class="row"><input id="ccu" class="inp grow" placeholder="nome utente" autocomplete="off" autocapitalize="none" spellcheck="false" aria-label="Nome utente Chess.com"><button class="btn pri" id="ccv">Verifica</button></div>
      <div id="ccp"></div>
    </div>`}
  <div class="card"><h2>Importa PGN</h2>
    <p class="muted">Per partite non pubbliche o di altri siti: incolla uno o più PGN (anche un file intero). Le partite già presenti vengono saltate.</p>
    <textarea id="ipgn" placeholder="[Event ...]\n1. e4 e5 ..." aria-label="PGN da importare"></textarea>
    <div><span class="cap">Nelle partite incollate eri</span><div class="seg" style="margin-top:6px" id="ime">${[['w', 'Bianco'], ['b', 'Nero']].map(([k, n], i) => `<button data-v="${k}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div></div>
    <div class="acts"><button class="btn pri" id="iimp">${icon('up', 's')} Importa nell’archivio</button><button class="btn ghost" id="idet">Analisi di una sola partita</button></div>
  </div>`;
}
function connMount(b) {
  const acc = Q.account();
  const chipsMulti = (id, key) => b.querySelectorAll(`#${id} [data-v]`).forEach(x => x.onclick = () => { x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'); Q.setPrefs({ [key]: [...b.querySelectorAll(`#${id} [aria-pressed="true"]`)].map(y => y.dataset.v) }); });
  const chipsOne = (id, key) => b.querySelectorAll(`#${id} [data-v]`).forEach(x => x.onclick = () => { b.querySelectorAll(`#${id} [data-v]`).forEach(y => y.setAttribute('aria-pressed', y === x)); Q.setPrefs({ [key]: x.dataset.v }); });
  if (acc) {
    chipsMulti('ptc', 'tcs'); chipsOne('pfreq', 'freq'); chipsOne('pq', 'q');
    for (const [id, k] of [['prated', 'rated'], ['pauto', 'auto'], ['pcards', 'cards']]) b.querySelector('#' + id).onchange = e => Q.setPrefs({ [k]: e.target.checked });
    b.querySelector('#csync').onclick = () => { Q.run({ force: true }); toast('Sincronizzazione avviata'); };
    b.querySelector('#canal').onclick = () => { Q.run({ force: false }).then(() => draw()); toast('Analisi avviata'); };
    b.querySelector('#cunl').onclick = async () => { if (await confirmBox('Scollegare Chess.com?', 'Le partite già importate e le analisi restano nell’archivio.')) { Q.stop(); Q.setAccount(null); TAB = 'conn'; draw(); } };
  } else {
    const inp = b.querySelector('#ccu'), out = b.querySelector('#ccp');
    const verify = async () => {
      const u = CC.cleanUser(inp.value);
      if (!u) { out.innerHTML = '<p class="fb bad"><b>Nome utente non valido</b> (3–25 lettere, cifre, _ o -).</p>'; return; }
      out.innerHTML = '<div class="row"><span class="spin"></span><span class="dim">Cerco il profilo…</span></div>';
      try {
        const p = await CC.fetchProfile(u);
        out.innerHTML = `<div class="prof"><div class="row">${p.avatar ? `<img src="${esc(p.avatar)}" alt="" width="52" height="52" class="av">` : `<span class="ico">${icon('swords')}</span>`}
          <div class="grow"><b style="font-size:18px">${esc(p.name)}</b><div class="dim" style="font-size:13px">${p.realName ? esc(p.realName) + ' · ' : ''}iscritto dal ${fmtD(p.joined)}</div></div></div>
          <div class="kpis" style="grid-template-columns:repeat(4,1fr)">${['rapid', 'blitz', 'bullet', 'daily'].map(k => `<div class="kpi"><span class="num">${p.ratings[k] ?? '–'}</span><span>${TC_NAME[k]}</span></div>`).join('')}</div>
          <p class="note">Rating di Chess.com, mostrati come sono: SF19 non li modifica e non li confonde con il suo livello interno.</p>
          <div><span class="cap">Quante partite importare</span><div class="chips" id="cmon">${[[3, 'Ultimi 3 mesi'], [6, '6 mesi'], [12, '12 mesi'], [0, 'Tutte']].map(([k, n]) => `<button class="chip" data-v="${k}" aria-pressed="${k === 6}">${n}</button>`).join('')}</div></div>
          <div><span class="cap">Cadenze</span><div class="chips" id="ctc">${[['rapid', 'Rapid'], ['blitz', 'Blitz'], ['bullet', 'Bullet'], ['daily', 'Daily']].map(([k, n]) => `<button class="chip" data-v="${k}" aria-pressed="${k !== 'bullet'}">${n}</button>`).join('')}</div></div>
          <button class="btn pri big" id="cgo">${icon('link')} Collega e importa</button></div>`;
        out.querySelectorAll('#cmon [data-v]').forEach(x => x.onclick = () => out.querySelectorAll('#cmon [data-v]').forEach(y => y.setAttribute('aria-pressed', y === x)));
        out.querySelectorAll('#ctc [data-v]').forEach(x => x.onclick = () => x.setAttribute('aria-pressed', x.getAttribute('aria-pressed') !== 'true'));
        out.querySelector('#cgo').onclick = () => {
          const months = +out.querySelector('#cmon [aria-pressed="true"]').dataset.v, tcs = [...out.querySelectorAll('#ctc [aria-pressed="true"]')].map(x => x.dataset.v);
          Q.setPrefs({ months: months || null, tcs: tcs.length ? tcs : ['rapid', 'blitz', 'daily'] });
          Q.setAccount({ user: p.user, name: p.name, url: p.url, ratings: p.ratings, since: Date.now(), months: {} });
          TAB = 'conn'; draw(); Q.run({ force: true });
        };
      } catch (e) { out.innerHTML = `<p class="fb bad"><b>${esc(e.message || 'Errore')}</b>${e.kind === 'network' ? '<br>Se stai usando la versione nel browser di claude.ai, il collegamento esterno può essere bloccato: usa l’app Android o importa il PGN qui sotto.' : ''}</p>`; }
    };
    b.querySelector('#ccv').onclick = verify; inp.onkeydown = e => { if (e.key === 'Enter') verify(); };
  }
  b.querySelectorAll('#ime [data-v]').forEach(x => x.onclick = () => b.querySelectorAll('#ime [data-v]').forEach(y => y.setAttribute('aria-pressed', y === x)));
  b.querySelector('#iimp').onclick = async () => {
    const n = await Q.importPgn(b.querySelector('#ipgn').value, b.querySelector('#ime [aria-pressed="true"]').dataset.v);
    toast(n ? `${n} ${n === 1 ? 'partita importata' : 'partite importate'}: l’analisi parte da sola` : 'Nessuna partita nuova (PGN non valido o già presente)');
    if (n) { b.querySelector('#ipgn').value = ''; Q.run({ force: false }); }
  };
  b.querySelector('#idet').onclick = () => nav('analyze');
}

/* ================= ARCHIVIO ================= */

function archHTML(games) {
  const list = filterGames(games, { ...F, from: F.from ? Date.parse(F.from) : null, to: F.to ? Date.parse(F.to) + 86400000 : null, eloMin: +F.eloMin || null, eloMax: +F.eloMax || null })
    .sort((a, b) => (b.end || 0) - (a.end || 0));
  const sel = (id, opts, cur) => `<select id="${id}" class="inp">${opts.map(([k, n]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${n}</option>`).join('')}</select>`;
  const tcs = [...new Set(games.map(g => g.tc))];
  return `<div class="card filt">
      <div class="fgrid">${sel('ftc', [['all', 'Tutte le cadenze'], ...tcs.map(t => [t, TC_NAME[t] || t])], F.tc)}${sel('fcol', [['all', 'Entrambi i colori'], ['w', 'Col Bianco'], ['b', 'Col Nero']], F.color)}
        ${sel('fres', [['all', 'Ogni risultato'], ['W', 'Vittorie'], ['L', 'Sconfitte'], ['D', 'Patte']], F.res)}<input id="fopp" class="inp" placeholder="Avversario" value="${esc(F.opp)}">
        <label class="fl"><span class="cap">Dal</span><input id="ffrom" type="date" class="inp" value="${esc(F.from)}"></label><label class="fl"><span class="cap">Al</span><input id="fto" type="date" class="inp" value="${esc(F.to)}"></label>
        <input id="femin" class="inp" inputmode="numeric" placeholder="Elo avversario da" value="${esc(F.eloMin)}"><input id="femax" class="inp" inputmode="numeric" placeholder="Elo avversario a" value="${esc(F.eloMax)}"></div>
    </div>
    <div class="head"><span class="cap">${list.length} partite</span><span class="dim" style="font-size:12px">${games.length} nell’archivio</span></div>
    ${list.length ? `<div class="list">${list.slice(0, SHOW).map(g => rowHTML(g)).join('')}</div>${list.length > SHOW ? `<button class="btn ghost" id="fmore">Mostra altre ${Math.min(40, list.length - SHOW)}</button>` : ''}`
      : `<p class="empty">${games.length ? 'Nessuna partita con questi filtri.' : 'L’archivio è vuoto: collega Chess.com o importa un PGN.'}</p>`}`;
}
function rowHTML(g) {
  const col = { W: 'var(--acc)', L: 'var(--bad)', D: 'var(--info)' }[g.res] || 'var(--fg3)';
  const an = g.an && !g.an.bad ? `${g.an.sum?.acc != null ? Math.round(g.an.sum.acc) + '%' : ''} · ${g.an.sum?.cnt ? g.an.sum.cnt.mist + g.an.sum.cnt.blun : 0} errori` : g.an?.bad ? 'PGN non leggibile' : 'in coda';
  return `<button class="li grow2" data-id="${esc(g.id)}"><span class="res" style="background:${col}">${{ W: 'V', L: 'S', D: 'P' }[g.res] || '?'}</span>
    <span class="t"><b>${g.me === 'w' ? '⚪' : '⚫'} ${esc(g.opp?.name || '?')}${g.opp?.rating ? ` (${g.opp.rating})` : ''}</b><small>${esc(TC_NAME[g.tc] || g.tc)}${g.rated === false ? ' · amichevole' : ''} · ${fmtD(g.end)} · ${an}</small></span>${icon('right', 's')}</button>`;
}
function archMount(b, games) {
  const set = (id, k, ev = 'change') => { const el = b.querySelector('#' + id); el.addEventListener(ev, () => { F[k] = el.value; SHOW = 40; const sy = window.scrollY; b.innerHTML = archHTML(games); archMount(b, games); window.scrollTo(0, sy); if (ev === 'input') { const n = b.querySelector('#' + id); n.focus(); n.setSelectionRange(n.value.length, n.value.length); } }); };
  set('ftc', 'tc'); set('fcol', 'color'); set('fres', 'res'); set('fopp', 'opp', 'input'); set('ffrom', 'from'); set('fto', 'to'); set('femin', 'eloMin'); set('femax', 'eloMax');
  b.querySelector('#fmore')?.addEventListener('click', () => { SHOW += 40; b.innerHTML = archHTML(games); archMount(b, games); });
  b.querySelectorAll('[data-id]').forEach(x => x.onclick = () => gameSheet(games.find(g => g.id === x.dataset.id)));
}
function gameSheet(g) {
  if (!g) return;
  const ms = g.an?.moves || [], errs = ms.filter(x => x.err || x.cls === 'inacc' || (x.opp && !x.opp.taken));
  const el = document.createElement('div'); el.className = 'sheet';
  el.innerHTML = `<div class="pan" role="dialog" aria-modal="true" aria-label="Partita">
    <div class="head"><h2>${g.me === 'w' ? 'Bianco' : 'Nero'} contro ${esc(g.opp?.name || '?')}</h2><button class="icobtn" data-x aria-label="Chiudi">${icon('x')}</button></div>
    <p class="dim">${esc(TC_NAME[g.tc] || g.tc)} ${esc(g.tcs || '')} · ${fmtD(g.end)} · ${{ W: 'Vittoria', L: 'Sconfitta', D: 'Patta' }[g.res] || ''}${g.how && CC.RES_TEXT[g.how] ? ' (' + CC.RES_TEXT[g.how] + ')' : ''}${g.eco ? ' · ' + esc(g.eco) : ''}</p>
    ${g.an && !g.an.bad ? `<div class="kpis" style="grid-template-columns:repeat(4,1fr)"><div class="kpi"><span class="num">${g.an.sum.acc != null ? Math.round(g.an.sum.acc) : '–'}</span><span>Precisione</span></div><div class="kpi"><span class="num" style="color:var(--warn)">${g.an.sum.cnt.inacc}</span><span>Imprec.</span></div><div class="kpi"><span class="num" style="color:#FF9A4D">${g.an.sum.cnt.mist}</span><span>Errori</span></div><div class="kpi"><span class="num" style="color:var(--bad)">${g.an.sum.cnt.blun}</span><span>Gravi</span></div></div>
      <div class="list">${errs.length ? errs.map(x => momentHTML(x)).join('') : '<p class="empty">Nessun errore serio e nessuna occasione mancata.</p>'}</div>
      <p class="note">Analisi di Stockfish 19 (${esc(Q.QUALITY[g.an.q]?.n || '')}). Le cause sono stime dagli indizi della posizione, non certezze su cosa pensavi.</p>`
      : `<p class="muted">${g.an?.bad ? 'Il PGN di questa partita non è leggibile.' : 'Non ancora analizzata: è nella coda.'}</p>`}
    <div class="acts">${g.an && !g.an.bad ? `<button class="btn pri" data-rev>${icon('search', 's')} Rivedi sulla scacchiera</button>` : `<button class="btn pri" data-an>${icon('search', 's')} Analizza adesso</button>`}${g.url ? `<a class="btn ghost" href="${esc(g.url)}" target="_blank" rel="noopener">Chess.com</a>` : ''}</div>
  </div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.onclick = e => { if (e.target === el) close(); };
  el.querySelector('[data-x]').onclick = close;
  el.querySelector('[data-rev]')?.addEventListener('click', () => { close(); window.dispatchEvent(new CustomEvent('sf:analyze', { detail: { pgn: g.pgn, me: g.me, auto: true } })); });
  el.querySelector('[data-an]')?.addEventListener('click', () => { close(); window.dispatchEvent(new CustomEvent('sf:analyze', { detail: { pgn: g.pgn, me: g.me, auto: true } })); });
}
function momentHTML(x) {
  const n = `${Math.floor(x.k / 2) + 1}${x.k % 2 ? '…' : '.'}`;
  const col = { blun: 'var(--bad)', mist: '#FF9A4D', inacc: 'var(--warn)' }[x.cls] || 'var(--info)';
  const title = x.err ? `${CLS_NAME[x.cls]} · ${subName(x.err.cat, x.err.sub)}` : x.opp && !x.opp.taken ? `Occasione mancata${x.opp.topics.length ? ' · ' + x.opp.topics.map(C.themeName).join(', ') : ''}` : CLS_NAME[x.cls];
  const best = x.best && x.fen ? sanOf(x.fen, x.best) : null;
  return `<div class="moment static"><span class="num" style="color:${col}">${n}</span><span><b>${esc(itSan(x.san))} · ${esc(title)}</b>
    <small>${best ? `Meglio ${esc(best)}. ` : ''}${x.err ? esc((x.err.evidence || []).join('; ')) : ''}${x.err?.time ? ` · ${esc(subName('time', x.err.time))}` : ''}${x.lost ? ' · partita già persa, conta poco' : ''}</small></span></div>`;
}

/* ================= INTELLIGENZA ================= */

function intelHTML(games) {
  const acc = Q.account(), st = S.st, now = Date.now();
  const an = games.filter(g => g.an?.moves && !g.an.bad);
  const sel = filterGames(an, IF);
  const P = profile(sel, now);
  const tcs = ['all', ...new Set(an.map(g => g.tc))];
  const pend = games.filter(g => !g.an).length;
  // esercizi: difficoltà media e calcolo (ultimi 30 giorni)
  const log30 = (st.log || []).filter(x => x.t >= now - 30 * C.DAY);
  const dAvg = log30.length ? Math.round(log30.reduce((a, x) => a + (x.d || 0), 0) / log30.length) : null;
  const M = Object.fromEntries(L.metrics(st, now).map(m => [m.k, m]));
  const calcG = P.moves ? Object.entries(P.subs).filter(([k]) => k.startsWith('calc:')).reduce((a, [, e]) => a + e.n, 0) * 100 / P.moves : null;
  const topics = Object.entries(P.byTopic).map(([t, e]) => ({ t, ...e, rate: e.miss / e.opp }));
  const weakT = topics.filter(x => x.opp >= 2 && x.miss >= 1).sort((a, b) => b.rate - a.rate || b.opp - a.opp).slice(0, 5);
  const strongT = topics.filter(x => x.opp >= 3 && x.rate <= 0.2).sort((a, b) => b.opp - a.opp).slice(0, 5);
  const mastered = Object.entries(st.lab?.cells || {}).filter(([, c]) => L.mastery(c, now).s === 'consolidato').map(([k]) => k.split('|')[0]);
  const recur = Object.entries(P.subs).filter(([, e]) => e.n >= 2).sort((a, b) => b[1].n - a[1].n).slice(0, 5);
  const trend = P.acc.sort((a, b) => a.t - b.t).slice(-30);
  const half = trend.length >= 6 ? [trend.slice(0, trend.length >> 1), trend.slice(trend.length >> 1)].map(a => a.reduce((s, x) => s + x.acc, 0) / a.length) : null;
  const series = C.muSeries(st, 30), muGain = series.length > 1 ? Math.round(st.mu - series[0].mu) : null;
  const confTag = c => `<span class="tag ${c.v === 3 ? 'ok' : c.v === 2 ? 'info' : ''}">confidenza ${c.k}</span>`;
  const chip = (id, opts, cur) => `<div class="chips" id="${id}">${opts.map(([k, n]) => `<button class="chip" data-v="${k}" aria-pressed="${cur === k}">${n}</button>`).join('')}</div>`;
  return `
  <section class="hero slim"><span class="cap">La mia intelligenza scacchistica</span><h1>${P.games ? `${P.games} partite analizzate` : 'Ancora nessuna partita analizzata'}</h1>
    <p class="lead">${P.games ? 'Tutto quello che segue viene dalle tue partite e dai tuoi esercizi: numeri contati, non giudizi.' : acc ? 'L’analisi delle partite importate è in corso: questa pagina si riempie da sola.' : 'Collega Chess.com o importa un PGN: SF19 analizza le partite con Stockfish 19 e trova i tuoi punti deboli.'}</p>
    ${an.length ? chip('itc', tcs.map(t => [t, t === 'all' ? 'Tutte' : TC_NAME[t] || t]), IF.tc) + chip('icol', [['all', 'Entrambi'], ['w', 'Bianco'], ['b', 'Nero']], IF.color) : `<button class="btn pri" data-t="conn">${icon('link', 's')} Collega o importa</button>`}
    ${IF.tc === 'all' && Object.keys(P.tc).length > 1 ? '<p class="note">Stai vedendo tutte le cadenze insieme: per un profilo preciso scegline una (gli errori in bullet non valgono quelli in rapid).</p>' : ''}</section>
  <div class="ig">
    <div class="it"><span class="cap">1 · Chess.com</span><b>${acc ? esc(acc.name || acc.user) : 'Non collegato'}</b><small>${acc ? 'collegato, solo dati pubblici' : 'tocca Collegamento'}</small></div>
    <div class="it"><span class="cap">2 · Partite importate</span><b class="num">${games.length}</b><small>${games.filter(g => g.src === 'chesscom').length} da Chess.com</small></div>
    <div class="it"><span class="cap">3 · Da analizzare</span><b class="num">${pend}</b><small>${pend ? (Q.isRunning() ? 'analisi in corso' : 'in coda') : 'tutto analizzato'}</small></div>
    <div class="it"><span class="cap">4 · Ultima sincronizzazione</span><b>${acc ? fmtDT(acc.last) : '–'}</b><small>${acc ? { open: 'a ogni apertura', day: 'ogni giorno', week: 'ogni settimana', manual: 'solo a mano' }[Q.prefs().freq] : ''}</small></div>
  </div>
  ${P.games ? `
  <div class="card"><div class="head"><h2>5 · Errori ricorrenti</h2><span class="dim" style="font-size:12px">${P.moves} tue mosse</span></div>
    ${recur.length ? recur.map(([k, e]) => `<div class="wrow"><b>${esc(subName(e.cat, e.sub))}</b><span class="num">${e.n}</span><div class="bar"><i style="width:${Math.min(100, e.n * 100 / Math.max(...recur.map(r => r[1].n)))}%;background:var(--warn)"></i></div></div><p class="dim" style="font-size:12px;margin:-4px 0 6px">${(e.n * 100 / P.moves).toFixed(1)} ogni 100 mosse · in ${e.games.size} partite · ${esc(CATS[e.cat].n.toLowerCase())}</p>`).join('') : '<p class="empty">Nessun errore che si ripeta almeno due volte.</p>'}</div>
  <div class="card"><h2>6 · Motivi più deboli</h2><p class="dim" style="font-size:13px">Occasioni che la posizione ti offriva e che non hai sfruttato. Senza occasioni un motivo non viene giudicato.</p>
    ${weakT.length ? weakT.map(x => `<div class="wrow"><b>${esc(C.themeName(x.t))}</b><span class="num">${Math.round(x.miss)}/${x.opp}</span><div class="bar"><i style="width:${Math.round(x.rate * 100)}%;background:var(--bad)"></i></div></div>`).join('') : '<p class="empty">Servono più partite con occasioni tattiche.</p>'}</div>
  <div class="card"><h2>7 · Motivi consolidati</h2>
    ${strongT.length || mastered.length ? `${strongT.map(x => `<span class="tag ok">${esc(C.themeName(x.t))} · ${x.opp - Math.round(x.miss)}/${x.opp} in partita</span>`).join(' ')} ${[...new Set(mastered)].slice(0, 6).map(t => `<span class="tag acc">${esc(C.themeName(t))} · consolidato negli esercizi</span>`).join(' ')}` : '<p class="empty">Ancora nessuno: servono almeno 3 occasioni sfruttate all’80% (partite) o la padronanza verificata (esercizi).</p>'}</div>
  <div class="card"><div class="head"><h2>8 · Andamento delle prestazioni</h2>${half ? `<span class="tag ${half[1] >= half[0] ? 'acc' : 'bad'}">${half[1] >= half[0] ? '+' : ''}${(half[1] - half[0]).toFixed(1)} punti</span>` : ''}</div>${sparkSVG(trend.map(x => x.acc))}<p class="note">Precisione delle tue mosse partita per partita (calcolata da SF19 con Stockfish 19, non quella di Chess.com).</p></div>` : ''}
  <div class="ig">
    <div class="it"><span class="cap">9 · Difficoltà media degli esercizi</span><b class="num">${dAvg ?? '–'}</b><small>ultimi 30 giorni · livello ${Math.round(st.mu)}</small></div>
    <div class="it"><span class="cap">11 · Qualità del calcolo</span><b class="num">${M.calc?.v != null ? pct(M.calc.v) : '–'}</b><small>varianti alla cieca${calcG != null ? ` · in partita ${calcG.toFixed(1)} errori di calcolo ogni 100 mosse` : ''}</small></div>
    <div class="it"><span class="cap">12 · Progressi nel tempo</span><b class="num">${muGain == null ? '–' : (muGain >= 0 ? '+' : '') + muGain}</b><small>livello di allenamento in 30 giorni (stima interna)</small></div>
    <div class="it"><span class="cap">Trasferimento</span><b class="num">${M.trans?.v != null ? pct(M.trans.v) : '–'}</b><small>giuste su posizioni mai viste</small></div>
  </div>
  ${P.games ? `<div class="card"><h2>10 · Precisione per categoria</h2>
    ${Object.entries(CATS).filter(([k]) => k !== 'time').map(([k, c]) => { const n = P.cats[k]?.n || 0; return `<div class="wrow"><b>${esc(c.n)}</b><span class="num">${(n * 100 / P.moves).toFixed(1)}</span><div class="bar"><i style="width:${Math.min(100, n * 100 / P.moves * 20)}%;background:var(--warn)"></i></div></div>`; }).join('')}
    <p class="dim" style="font-size:12px">Errori ogni 100 mosse (più basso è meglio).</p>
    <div class="kpis" style="grid-template-columns:repeat(3,1fr)">
      <div class="kpi"><span class="num">${topics.length ? pct(1 - topics.reduce((a, x) => a + x.miss, 0) / Math.max(1, topics.reduce((a, x) => a + x.opp, 0))) : '–'}</span><span>Occasioni sfruttate</span></div>
      <div class="kpi"><span class="num">${P.only.n ? pct(1 - P.only.miss / P.only.n) : '–'}</span><span>Uniche mosse trovate</span></div>
      <div class="kpi"><span class="num">${P.cats.tactic ? P.cats.tactic.n : 0}</span><span>Errori tattici</span></div></div>
    <div class="kpis" style="grid-template-columns:repeat(2,1fr)">${['w', 'b'].map(c => `<div class="kpi"><span class="num">${P.color[c].m ? (P.color[c].err * 100 / P.color[c].m).toFixed(1) : '–'}</span><span>Errori % col ${c === 'w' ? 'Bianco' : 'Nero'}</span></div>`).join('')}</div>
    <div class="kpis" style="grid-template-columns:repeat(3,1fr)">${['open', 'mid', 'end'].map(f => `<div class="kpi"><span class="num">${P.phase[f].m ? (P.phase[f].err * 100 / P.phase[f].m).toFixed(1) : '–'}</span><span>${{ open: 'Apertura', mid: 'Mediogioco', end: 'Finale' }[f]} · err %</span></div>`).join('')}</div>
    ${P.time.clocks ? `<p class="note">${icon('clock', 's')} Orologi disponibili in ${P.time.clocks} partite: ${P.time.zeitnot} errori con meno di 30 secondi, ${P.time.hasty} mosse troppo rapide in momenti critici.</p>` : '<p class="note">La gestione del tempo si valuta solo con gli orologi nel PGN (le partite di Chess.com li hanno).</p>'}</div>
  <div class="card"><h2>Debolezze diagnosticate</h2><p class="dim" style="font-size:13px">Ordinate per confidenza e importanza. Con confidenza bassa sono solo da osservare: entrano nel piano da “media” in su.</p>
    ${P.weak.length ? P.weak.slice(0, 8).map(w => `<div class="wk"><div class="row"><b class="grow">${esc(weakName(w, C.themeName))}</b>${confTag(w.conf)}</div><p class="dim" style="font-size:13px">${esc(weakWhy(w, C.themeName))}</p></div>`).join('') : '<p class="empty">Nessuna debolezza ricorrente per ora.</p>'}
    <button class="btn pri" data-go="train">${icon('map', 's')} Vai al mio piano</button></div>` : ''}`;
}
function intelMount(b, games) {
  b.querySelectorAll('#itc [data-v]').forEach(x => x.onclick = () => { IF.tc = x.dataset.v; draw(); });
  b.querySelectorAll('#icol [data-v]').forEach(x => x.onclick = () => { IF.color = x.dataset.v; draw(); });
  b.querySelector('[data-t="conn"]')?.addEventListener('click', () => { TAB = 'conn'; main().querySelectorAll('#gtab [data-t]').forEach(y => y.setAttribute('aria-pressed', y.dataset.t === 'conn')); draw(); });
  b.querySelector('[data-go]')?.addEventListener('click', () => nav('train'));
}
function sparkSVG(v) {
  if (v.length < 2) return '<p class="empty">Il grafico compare dalla seconda partita analizzata.</p>';
  const W = 600, H = 120, p = 16, lo = Math.min(...v) - 5, hi = Math.max(...v) + 5;
  const X = i => p + i * (W - 2 * p) / (v.length - 1), Y = x => H - p - (x - lo) / (hi - lo) * (H - 2 * p);
  return `<svg class="chart" viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" role="img" aria-label="Precisione per partita"><polyline points="${v.map((x, i) => `${X(i).toFixed(1)},${Y(x).toFixed(1)}`).join(' ')}" fill="none" stroke="#C8F031" stroke-width="2.5" vector-effect="non-scaling-stroke"/>${v.map((x, i) => `<circle cx="${X(i)}" cy="${Y(x)}" r="3" fill="#C8F031"/>`).join('')}</svg>`;
}
