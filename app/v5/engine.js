// Stockfish 19 in un Web Worker. Due versioni: Lite (1,8 MB, sempre disponibile) e completa (rete NNUE grande, ~99 MB).
// La completa si cerca prima come file unico (dentro l'app Android), poi a pezzi (sito), e resta salvata nel dispositivo.

const FULL_PARTS = 7, FULL_SIZE = 99169054;
function idb() { return new Promise((res, rej) => { const r = indexedDB.open('sf19', 1); r.onupgradeneeded = () => r.result.createObjectStore('f'); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbGet(k) { try { const d = await idb(); return await new Promise(res => { const t = d.transaction('f').objectStore('f').get(k); t.onsuccess = () => res(t.result || null); t.onerror = () => res(null); }); } catch { return null; } }
async function idbPut(k, v) { try { const d = await idb(); await new Promise(res => { const t = d.transaction('f', 'readwrite'); t.objectStore('f').put(v, k); t.oncomplete = res; t.onerror = res; }); } catch { } }

async function fetchBlob(url, onBytes) {
  const r = await fetch(url); if (!r.ok) throw new Error('HTTP ' + r.status);
  if (!r.body) { const b = await r.arrayBuffer(); onBytes?.(b.byteLength); return new Blob([b]); }
  const rd = r.body.getReader(), chunks = [];
  for (;;) { const { done, value } = await rd.read(); if (done) break; chunks.push(value); onBytes?.(value.byteLength); }
  return new Blob(chunks);
}
const urls = {};
export async function hasFull() { if (await idbGet('sf19-full-v1')) return true; try { const r = await fetch('stockfish-19-single.wasm', { method: 'HEAD' }); return r.ok; } catch { return false; } }
async function wasmUrl(kind, onProg) {
  if (urls[kind]) return urls[kind];
  return urls[kind] = (async () => {
    let blob;
    if (kind === 'full') {
      try { blob = await fetchBlob('stockfish-19-single.wasm'); if (blob.size < 1e6) blob = null; } catch { blob = null; }
      if (!blob) blob = await idbGet('sf19-full-v1');
      if (!blob) {
        let got = 0; const parts = [];
        for (let p = 0; p < FULL_PARTS; p++) parts.push(await fetchBlob(`sf19-nnue.part${p}.wasm`, n => { got += n; onProg?.(got / FULL_SIZE); }));
        blob = new Blob(parts);
        if (blob.size !== FULL_SIZE) throw new Error('Download del motore incompleto');
        idbPut('sf19-full-v1', blob);
      }
    } else blob = await fetchBlob('stockfish-19-lite-single.wasm');
    return URL.createObjectURL(new Blob([blob], { type: 'application/wasm' }));
  })().catch(e => { delete urls[kind]; throw e; });
}

export class Engine {
  constructor() { this.w = null; this.kind = null; this.ls = []; this.tok = 0; this.active = false; this.chain = Promise.resolve(); }
  async load(kind = 'lite', onProg) {
    if (this.w && this.kind === kind) return;
    this.terminate();
    const url = await wasmUrl(kind, onProg);
    this.w = new Worker((kind === 'full' ? 'stockfish-19-single.js' : 'stockfish-19-lite-single.js') + '#' + encodeURIComponent(url));
    this.kind = kind;
    this.w.onmessage = e => { if (typeof e.data === 'string') for (const l of [...this.ls]) l(e.data); };
    await new Promise((res, rej) => {
      const to = setTimeout(() => rej(new Error('Il motore non risponde')), 90000);
      this.w.onerror = ev => { clearTimeout(to); rej(new Error(ev.message || 'Errore del motore')); };
      const f = l => { if (l === 'uciok') { clearTimeout(to); this.off(f); res(); } };
      this.on(f); this.send('uci');
    });
    this.send('setoption name Hash value ' + (kind === 'full' ? 64 : 32));
    this.send('ucinewgame');
    await this.ready();
  }
  on(f) { this.ls.push(f); } off(f) { this.ls = this.ls.filter(x => x !== f); }
  send(c) { this.w?.postMessage(c); }
  ready() { return new Promise(res => { const f = l => { if (l === 'readyok') { this.off(f); res(); } }; this.on(f); this.send('isready'); }); }
  setup(cmds) { for (const c of cmds) this.send(c); return this.ready(); }
  /** Ricerca: restituisce le linee [{d, s:{cp|mate}, pv:[uci]}] dal punto di vista di chi muove. */
  search(fen, go, onInfo) {
    const tok = ++this.tok;
    if (this.active) this.send('stop');
    const run = this.chain.then(() => {
      if (tok !== this.tok || !this.w) return null;
      return new Promise(res => {
        this.active = true; const lines = {};
        const sorted = () => Object.keys(lines).sort((a, b) => a - b).map(k => lines[k]);
        const f = l => {
          if (l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)) {
            const mp = +(l.match(/ multipv (\d+)/) || [0, 1])[1], sc = l.match(/ score (cp|mate) (-?\d+)/), d = +(l.match(/ depth (\d+)/) || [0, 0])[1];
            if (sc) { lines[mp] = { d, s: sc[1] === 'cp' ? { cp: +sc[2] } : { mate: +sc[2] }, pv: l.split(' pv ')[1].trim().split(' ').slice(0, 14) }; onInfo?.(sorted()); }
          } else if (l.startsWith('bestmove')) { this.off(f); this.active = false; res(sorted()); }
        };
        this.on(f); this.send('position fen ' + fen); this.send(go);
      });
    });
    this.chain = run.catch(() => { });
    return run;
  }
  stop() { this.tok++; if (this.active) this.send('stop'); }
  terminate() { if (this.w) { this.w.terminate(); this.w = null; this.kind = null; } this.active = false; this.chain = Promise.resolve(); }
}

/** Probabilità di vittoria (0–1) per chi muove, dal punteggio del motore (stessa curva usata da Lichess). */
export function winP(s) {
  if (!s) return 0.5;
  if (s.mate !== undefined) return s.mate > 0 ? 1 : 0;
  return 1 / (1 + Math.exp(-0.00368208 * s.cp));
}
export const fmtScore = (s, whiteToMove) => {
  if (!s) return '';
  const sign = whiteToMove ? 1 : -1;
  if (s.mate !== undefined) return (s.mate * sign > 0 ? '+' : '-') + 'M' + Math.abs(s.mate);
  const v = s.cp * sign / 100; return (v > 0 ? '+' : '') + v.toFixed(1);
};
