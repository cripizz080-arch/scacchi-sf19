// Archivio locale delle partite importate (IndexedDB), con ripiego in memoria dove IndexedDB non c'è (prove in Node).
// Le partite possono essere centinaia: non stanno in localStorage.

const DB = 'sf19games', VER = 1;
let dbP = null;
const mem = { games: new Map(), kv: new Map() };
const hasIDB = () => typeof indexedDB !== 'undefined';

function open() {
  return dbP ||= new Promise((res, rej) => {
    const r = indexedDB.open(DB, VER);
    r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('games')) d.createObjectStore('games', { keyPath: 'id' }); if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function tx(store, mode, fn) {
  const d = await open();
  return new Promise((res, rej) => { const t = d.transaction(store, mode), s = t.objectStore(store); let out; const q = fn(s); if (q) q.onsuccess = () => { out = q.result; }; t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); });
}

export async function allGames() {
  if (!hasIDB()) return [...mem.games.values()];
  return (await tx('games', 'readonly', s => s.getAll())) || [];
}
export async function getGame(id) {
  if (!hasIDB()) return mem.games.get(id) || null;
  return (await tx('games', 'readonly', s => s.get(id))) || null;
}
/** Salva una o più partite (sovrascrive per id). */
export async function putGames(list) {
  if (!list.length) return;
  if (!hasIDB()) { for (const g of list) mem.games.set(g.id, structuredClone(g)); return; }
  await tx('games', 'readwrite', s => { for (const g of list) s.put(g); });
}
export async function delGames(ids) {
  if (!hasIDB()) { for (const id of ids) mem.games.delete(id); return; }
  await tx('games', 'readwrite', s => { for (const id of ids) s.delete(id); });
}
export async function kvGet(k) {
  if (!hasIDB()) return mem.kv.has(k) ? structuredClone(mem.kv.get(k)) : null;
  return (await tx('kv', 'readonly', s => s.get(k))) ?? null;
}
export async function kvSet(k, v) {
  if (!hasIDB()) { mem.kv.set(k, structuredClone(v)); return; }
  await tx('kv', 'readwrite', s => { s.put(v, k); });
}
/** Solo per le prove: svuota l'archivio in memoria. */
export function _resetMem() { mem.games.clear(); mem.kv.clear(); }
