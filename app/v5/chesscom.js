// Collegamento a Chess.com con la Published-Data API ufficiale (https://www.chess.com/news/view/published-data-api).
// Solo dati pubblici: nessuna password, nessun token, nessuno scraping. Endpoint usati (tutti documentati):
//   /pub/player/{user}                 profilo
//   /pub/player/{user}/stats           rating per cadenza
//   /pub/player/{user}/games/archives  elenco degli archivi mensili
//   /pub/player/{user}/games/{YYYY}/{MM}  partite di un mese
// Regole dell'API rispettate: richieste una alla volta (in serie), attesa e nuovo tentativo su 429,
// archivi dei mesi passati scaricati una volta sola, il mese in corso riletto con richiesta condizionale (ETag / Last-Modified).

export const API = 'https://api.chess.com/pub';
const WAIT_429 = [2000, 5000, 12000];

export class ApiError extends Error {
  constructor(kind, msg, status) { super(msg); this.kind = kind; this.status = status; }
}
const sleep = ms => new Promise(r => setTimeout(r, ms));

/** Nome utente valido per Chess.com (lettere, cifre, _ e -; 3–25 caratteri). */
export function cleanUser(u) {
  const s = String(u || '').trim().replace(/^@/, '').replace(/^https?:\/\/(www\.)?chess\.com\/member\//i, '').replace(/\/.*$/, '').toLowerCase();
  return /^[a-z0-9_-]{3,25}$/.test(s) ? s : null;
}

/**
 * GET con gestione degli errori e cache condizionale.
 * @param {string} url
 * @param {{etag?:string, lm?:string}} [cache] validatori salvati dalla risposta precedente
 * @param {{fetch?:Function, sleep?:Function, signal?:AbortSignal}} [o]
 * @returns {Promise<{status:number, data:any, etag:string|null, lm:string|null, notModified:boolean}>}
 */
export async function getJSON(url, cache = {}, o = {}) {
  const f = o.fetch || globalThis.fetch, wait = o.sleep || sleep;
  for (let attempt = 0; ; attempt++) {
    const headers = {};
    // intestazioni condizionali solo se abbiamo validatori; se il browser le rifiuta (CORS) si riprova senza
    if (cache.etag && !o.noCond) headers['If-None-Match'] = cache.etag;
    else if (cache.lm && !o.noCond) headers['If-Modified-Since'] = cache.lm;
    let r;
    try { r = await f(url, { headers, signal: o.signal, cache: 'no-cache' }); }
    catch (e) {
      if (e?.name === 'AbortError') throw new ApiError('abort', 'Sincronizzazione interrotta');
      if (Object.keys(headers).length && !o.noCond) { o = { ...o, noCond: true }; continue; }
      throw new ApiError('network', 'Chess.com non è raggiungibile: controlla la connessione.');
    }
    if (r.status === 304) return { status: 304, data: null, etag: cache.etag || null, lm: cache.lm || null, notModified: true };
    if (r.status === 429) {
      if (attempt < WAIT_429.length) { await wait(WAIT_429[attempt]); continue; }
      throw new ApiError('rate', 'Chess.com chiede di rallentare: riprova fra qualche minuto.', 429);
    }
    if (r.status === 403) throw new ApiError('blocked', 'Chess.com ha rifiutato la richiesta (403). Riprova più tardi; se continua, importa il PGN a mano.', 403);
    if (r.status === 404) throw new ApiError('notfound', 'Profilo non trovato su Chess.com.', 404);
    if (r.status === 410) throw new ApiError('gone', 'Questo profilo non è più disponibile su Chess.com.', 410);
    if (r.status >= 500) {
      if (attempt < 2) { await wait(1500 * (attempt + 1)); continue; }
      throw new ApiError('server', `Chess.com non risponde (errore ${r.status}). Riprova più tardi.`, r.status);
    }
    if (!r.ok) throw new ApiError('http', `Risposta inattesa da Chess.com (${r.status}).`, r.status);
    let data; try { data = await r.json(); } catch { throw new ApiError('format', 'Risposta di Chess.com non leggibile.'); }
    const h = k => { try { return r.headers?.get?.(k) || null; } catch { return null; } };
    return { status: r.status, data, etag: h('ETag'), lm: h('Last-Modified'), notModified: false };
  }
}

/** Profilo e rating. */
export async function fetchProfile(user, o = {}) {
  const u = cleanUser(user); if (!u) throw new ApiError('invalid', 'Nome utente non valido.');
  const p = (await getJSON(`${API}/player/${u}`, {}, o)).data;
  let stats = null; try { stats = (await getJSON(`${API}/player/${u}/stats`, {}, o)).data; } catch (e) { if (e.kind === 'abort') throw e; }
  const rt = k => stats?.[k]?.last?.rating ?? null;
  return {
    user: u, name: p.username || u, realName: p.name || null, url: p.url || `https://www.chess.com/member/${u}`,
    avatar: p.avatar || null, joined: p.joined ? p.joined * 1000 : null, lastOnline: p.last_online ? p.last_online * 1000 : null,
    status: p.status || null, ratings: { rapid: rt('chess_rapid'), blitz: rt('chess_blitz'), bullet: rt('chess_bullet'), daily: rt('chess_daily') },
  };
}

const RES = { win: 'W', checkmated: 'L', resigned: 'L', timeout: 'L', abandoned: 'L', lose: 'L', kingofthehill: 'L', threecheck: 'L', bughousepartnerlose: 'L',
  agreed: 'D', repetition: 'D', stalemate: 'D', insufficient: 'D', '50move': 'D', timevsinsufficient: 'D' };
export const RES_TEXT = { checkmated: 'matto', resigned: 'abbandono', timeout: 'tempo', abandoned: 'partita abbandonata', agreed: 'patta d’accordo',
  repetition: 'ripetizione', stalemate: 'stallo', insufficient: 'materiale insufficiente', '50move': 'regola delle 50 mosse', timevsinsufficient: 'tempo contro materiale insufficiente', win: 'vittoria' };

/**
 * Converte una partita dell'API nel formato dell'archivio locale. Restituisce null per varianti (Chess960 ecc.) o partite senza PGN.
 * @param {object} g partita dell'API
 * @param {string} user nome utente (minuscolo)
 */
export function normalize(g, user) {
  if (!g || !g.pgn || (g.rules && g.rules !== 'chess')) return null;
  const wn = (g.white?.username || '').toLowerCase(), bn = (g.black?.username || '').toLowerCase();
  const me = wn === user ? 'w' : bn === user ? 'b' : '';
  if (!me) return null;
  const mine = me === 'w' ? g.white : g.black, opp = me === 'w' ? g.black : g.white;
  const id = 'cc:' + (g.uuid || (g.url || '').split('/').pop() || `${g.end_time}-${wn}-${bn}`);
  const head = k => (g.pgn.match(new RegExp(`\\[${k} "([^"]*)"\\]`)) || [])[1] || null;
  return {
    id, src: 'chesscom', url: g.url || null, end: (g.end_time || 0) * 1000,
    tc: ['bullet', 'blitz', 'rapid', 'daily'].includes(g.time_class) ? g.time_class : 'other', tcs: g.time_control || '',
    rated: g.rated !== false, me, res: RES[mine?.result] || (RES[opp?.result] === 'L' ? 'W' : 'D'), how: mine?.result === 'win' ? opp?.result : mine?.result,
    myRating: mine?.rating ?? null, opp: { name: opp?.username || '?', rating: opp?.rating ?? null },
    eco: head('ECOUrl')?.split('/').pop()?.replace(/-/g, ' ') || head('ECO'), pgn: g.pgn, an: null,
  };
}

/** Mese dell'URL di un archivio: "2026/11". */
export const monthOf = url => (String(url).match(/(\d{4})\/(\d{2})\/?$/) || []).slice(1, 3).join('/');

/**
 * Sincronizzazione incrementale.
 * - i mesi passati già scaricati completi non si rileggono;
 * - il mese in corso (e l'ultimo scaricato, se era ancora in corso allora) si rilegge con richiesta condizionale;
 * - le partite si salvano per id: nessun doppione anche ripetendo la sincronizzazione.
 * @param {{user:string, months?:object, since?:number}} acc stato del collegamento: months = { "2026/11": {etag, lm, done:boolean, n} }
 * @param {{put:(games:object[])=>Promise<void>, has?:(id:string)=>Promise<boolean>}} store
 * @param {{fetch?:Function, sleep?:Function, signal?:AbortSignal, now?:number, maxMonths?:number, onProgress?:Function}} [o]
 * @returns {Promise<{added:number, seen:number, months:object, checked:number, skipped:number}>}
 */
export async function sync(acc, store, o = {}) {
  const u = cleanUser(acc.user); if (!u) throw new ApiError('invalid', 'Nome utente non valido.');
  const now = new Date(o.now ?? Date.now()), cur = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, '0')}`;
  const months = { ...(acc.months || {}) };
  const list = (await getJSON(`${API}/player/${u}/games/archives`, {}, o)).data?.archives || [];
  let urls = list.filter(x => monthOf(x));
  if (o.maxMonths) urls = urls.slice(-o.maxMonths);
  const todo = urls.filter(x => { const m = monthOf(x), s = months[m]; return !s || !s.done || m === cur; });
  let added = 0, seen = 0, k = 0;
  for (const url of todo) {
    const m = monthOf(url), prev = months[m] || {};
    o.onProgress?.({ i: k++, n: todo.length, month: m });
    const r = await getJSON(url, prev.n != null ? prev : {}, o);
    if (!r.notModified) {
      const games = (r.data?.games || []).map(g => normalize(g, u)).filter(Boolean);
      seen += games.length;
      const fresh = [];
      for (const g of games) if (!store.has || !(await store.has(g.id))) fresh.push(g);
      if (fresh.length) await store.put(fresh);
      added += fresh.length;
      months[m] = { etag: r.etag, lm: r.lm, n: games.length, done: m < cur, t: now.getTime() };
    } else months[m] = { ...prev, done: m < cur, t: now.getTime() };
  }
  return { added, seen, months, checked: todo.length, skipped: urls.length - todo.length };
}

/** Intervallo di sincronizzazione automatica (ms) per ogni scelta dell'utente. */
export const SYNC_EVERY = { open: 0, day: 86400000, week: 7 * 86400000, manual: Infinity };
export function syncDue(acc, now, freq) {
  if (!acc?.user || freq === 'manual') return false;
  const last = acc.last || 0, gap = SYNC_EVERY[freq] ?? SYNC_EVERY.day;
  return now - last >= Math.max(gap, 10 * 60000); // mai più di una volta ogni 10 minuti
}
