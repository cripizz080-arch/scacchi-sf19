// Collegamento Chess.com: client dell'API pubblica con fetch simulato (nessuna rete nei test).
import test from 'node:test';
import assert from 'node:assert/strict';
import { cleanUser, getJSON, fetchProfile, normalize, sync, monthOf, syncDue, ApiError } from '../app/v5/chesscom.js';

const res = (status, data, headers = {}) => ({ status, ok: status >= 200 && status < 300, json: async () => data, headers: { get: k => headers[k] ?? null } });
const noSleep = async () => { };
const PGN = (w, b, r) => `[Event "Live Chess"]\n[White "${w}"]\n[Black "${b}"]\n[Result "${r}"]\n[ECOUrl "https://www.chess.com/openings/Italian-Game"]\n[TimeControl "600"]\n\n1. e4 {[%clk 0:09:58]} 1... e5 {[%clk 0:09:57]} 2. Nf3 {[%clk 0:09:50]} 2... Nc6 {[%clk 0:09:49]} ${r}`;
const G = (uuid, w, b, wr, br, extra = {}) => ({ uuid, url: 'https://www.chess.com/game/live/' + uuid, pgn: PGN(w, b, wr === 'win' ? '1-0' : br === 'win' ? '0-1' : '1/2-1/2'), time_control: '600', end_time: 1767225600, rated: true, time_class: 'rapid', rules: 'chess',
  white: { username: w, rating: 900, result: wr }, black: { username: b, rating: 880, result: br }, ...extra });

test('nome utente: pulizia e validazione', () => {
  assert.equal(cleanUser(' @Hikaru '), 'hikaru');
  assert.equal(cleanUser('https://www.chess.com/member/Some_User-1'), 'some_user-1');
  assert.equal(cleanUser('a'), null);
  assert.equal(cleanUser('bad name!'), null);
});

test('errori HTTP: 404, 410, 429 con nuovi tentativi, 5xx, rete', async () => {
  await assert.rejects(getJSON('u', {}, { fetch: async () => res(404), sleep: noSleep }), e => e.kind === 'notfound');
  await assert.rejects(getJSON('u', {}, { fetch: async () => res(410), sleep: noSleep }), e => e.kind === 'gone');
  let n = 0;
  const r = await getJSON('u', {}, { fetch: async () => (++n < 3 ? res(429) : res(200, { ok: 1 })), sleep: noSleep });
  assert.equal(n, 3); assert.deepEqual(r.data, { ok: 1 });
  await assert.rejects(getJSON('u', {}, { fetch: async () => res(429), sleep: noSleep }), e => e.kind === 'rate');
  await assert.rejects(getJSON('u', {}, { fetch: async () => res(503), sleep: noSleep }), e => e.kind === 'server');
  await assert.rejects(getJSON('u', {}, { fetch: async () => { throw new TypeError('fail'); }, sleep: noSleep }), e => e.kind === 'network');
});

test('richiesta condizionale: ETag inviato, 304 = non modificato; senza intestazioni se il browser le rifiuta', async () => {
  let seen = null;
  const r = await getJSON('u', { etag: 'W/"x"' }, { fetch: async (u, o) => { seen = o.headers; return res(304); }, sleep: noSleep });
  assert.equal(seen['If-None-Match'], 'W/"x"'); assert.equal(r.notModified, true);
  let calls = 0;
  const r2 = await getJSON('u', { etag: 'e' }, { fetch: async (u, o) => { calls++; if (o.headers['If-None-Match']) throw new TypeError('CORS'); return res(200, { a: 1 }, { ETag: 'e2' }); }, sleep: noSleep });
  assert.equal(calls, 2); assert.equal(r2.etag, 'e2');
});

test('profilo: dati e rating per cadenza', async () => {
  const f = async u => u.endsWith('/stats') ? res(200, { chess_rapid: { last: { rating: 912 } }, chess_blitz: { last: { rating: 801 } } }) : res(200, { username: 'Mario_X', name: 'Mario', joined: 1600000000, url: 'https://www.chess.com/member/Mario_X' });
  const p = await fetchProfile('Mario_X', { fetch: f, sleep: noSleep });
  assert.equal(p.user, 'mario_x'); assert.equal(p.ratings.rapid, 912); assert.equal(p.ratings.bullet, null); assert.equal(p.joined, 1600000000000);
  await assert.rejects(fetchProfile('x', { fetch: f }), e => e instanceof ApiError && e.kind === 'invalid');
});

test('normalizzazione: colore, risultato, cadenza, varianti escluse', () => {
  const a = normalize(G('u1', 'Mario_X', 'opp', 'win', 'resigned'), 'mario_x');
  assert.equal(a.id, 'cc:u1'); assert.equal(a.me, 'w'); assert.equal(a.res, 'W'); assert.equal(a.how, 'resigned'); assert.equal(a.tc, 'rapid'); assert.equal(a.opp.name, 'opp'); assert.equal(a.eco, 'Italian Game');
  assert.equal(normalize(G('u2', 'opp', 'Mario_X', 'win', 'checkmated'), 'mario_x').res, 'L');
  assert.equal(normalize(G('u3', 'opp', 'Mario_X', 'agreed', 'agreed'), 'mario_x').res, 'D');
  assert.equal(normalize(G('u4', 'Mario_X', 'opp', 'win', 'timeout', { rules: 'chess960' }), 'mario_x'), null);
  assert.equal(normalize(G('u5', 'a', 'b', 'win', 'timeout'), 'mario_x'), null);
});

test('sincronizzazione incrementale: mesi passati una volta, mese in corso con 304, nessun doppione', async () => {
  const store = new Map();
  const S = { put: async gs => gs.forEach(g => store.set(g.id, g)), has: async id => store.has(id) };
  const base = 'https://api.chess.com/pub/player/mario_x/games/';
  const months = { '2026/11': [G('a', 'Mario_X', 'o1', 'win', 'resigned'), G('b', 'o2', 'Mario_X', 'win', 'checkmated')], '2026/12': [G('c', 'Mario_X', 'o3', 'agreed', 'agreed')] };
  const log = [];
  const f = async (u, o) => {
    log.push(u);
    if (u.endsWith('/archives')) return res(200, { archives: Object.keys(months).map(m => base + m) });
    const m = monthOf(u);
    if (o.headers['If-None-Match'] === 'E-' + m) return res(304);
    return res(200, { games: months[m] }, { ETag: 'E-' + m });
  };
  const now = Date.UTC(2026, 11, 20);
  const r1 = await sync({ user: 'mario_x' }, S, { fetch: f, sleep: noSleep, now });
  assert.equal(r1.added, 3); assert.equal(store.size, 3);
  assert.equal(r1.months['2026/11'].done, true); assert.equal(r1.months['2026/12'].done, false);
  log.length = 0;
  const r2 = await sync({ user: 'mario_x', months: r1.months }, S, { fetch: f, sleep: noSleep, now });
  assert.equal(r2.added, 0); assert.equal(store.size, 3);
  assert.ok(!log.some(u => u.endsWith('2026/11')), 'il mese passato non si rilegge');
  assert.ok(log.some(u => u.endsWith('2026/12')), 'il mese in corso si ricontrolla');
  // una partita nuova nel mese in corso
  months['2026/12'].push(G('d', 'o4', 'Mario_X', 'win', 'resigned'));
  const f2 = async (u, o) => (monthOf(u) === '2026/12' ? res(200, { games: months['2026/12'] }, { ETag: 'E2' }) : f(u, o));
  const r3 = await sync({ user: 'mario_x', months: r2.months }, S, { fetch: f2, sleep: noSleep, now });
  assert.equal(r3.added, 1); assert.equal(store.size, 4);
});

test('frequenza di sincronizzazione', () => {
  const now = 1e12;
  assert.equal(syncDue(null, now, 'day'), false);
  assert.equal(syncDue({ user: 'x' }, now, 'manual'), false);
  assert.equal(syncDue({ user: 'x', last: now - 3600e3 }, now, 'day'), false);
  assert.equal(syncDue({ user: 'x', last: now - 25 * 3600e3 }, now, 'day'), true);
  assert.equal(syncDue({ user: 'x', last: now - 5 * 60e3 }, now, 'open'), false, 'mai più di una volta ogni 10 minuti');
  assert.equal(syncDue({ user: 'x', last: now - 11 * 60e3 }, now, 'open'), true);
});
