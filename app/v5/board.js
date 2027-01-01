// Scacchiera di Scacchi SF19 5: tocco-tocco e trascinamento, animazioni, frecce, promozione, modalità "alla cieca".
// Non conosce le regole: chi la usa le passa le mosse legali (dests) e riceve le mosse giocate (onMove).

const FILES = 'abcdefgh';
const sqXY = (sq, flip) => { const f = FILES.indexOf(sq[0]), r = +sq[1] - 1; return flip ? [7 - f, r] : [f, 7 - r]; };
const xySq = (x, y, flip) => flip ? FILES[7 - x] + (y + 1) : FILES[x] + (8 - y);

/** Pezzi di una posizione FEN: { e4: 'wp', ... } */
export function fenPieces(fen) {
  const out = {}, rows = fen.split(' ')[0].split('/');
  rows.forEach((row, i) => { let f = 0; for (const ch of row) { if (/\d/.test(ch)) f += +ch; else { const c = ch === ch.toUpperCase() ? 'w' : 'b'; out[FILES[f] + (8 - i)] = c + ch.toLowerCase(); f++; } } });
  return out;
}

export class Board {
  /**
   * @param {HTMLElement} el
   * @param {{onMove?:(from:string,to:string,promo?:string)=>void, dests?:(sq:string)=>string[], coords?:boolean}} o
   */
  constructor(el, o = {}) {
    this.el = el; this.o = o; this.flip = false; this.pcs = {}; this.sel = null; this.locked = true; this.marks = {};
    el.classList.add('board');
    el.innerHTML = '<div class="sqs"></div><div class="pcs"></div><svg class="arr" viewBox="0 0 800 800"></svg>';
    this.sqEl = el.firstChild; this.pcEl = el.children[1]; this.svg = el.children[2];
    this.drawSquares();
    el.addEventListener('pointerdown', e => this.down(e));
    window.addEventListener('pointermove', e => this.move(e));
    window.addEventListener('pointerup', e => this.up(e));
    window.addEventListener('pointercancel', () => this.cancelDrag());
  }
  drawSquares() {
    let h = '';
    for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
      const sq = xySq(x, y, this.flip), dark = (x + y) % 2 === 1;
      let co = '';
      if (this.o.coords !== false) {
        if (x === 0) co += `<span class="co r">${sq[1]}</span>`;
        if (y === 7) co += `<span class="co f">${sq[0]}</span>`;
      }
      h += `<div class="sq ${dark ? 'd' : 'l'}" data-sq="${sq}">${co}</div>`;
    }
    this.sqEl.innerHTML = h;
    this.sqMap = {}; for (const d of this.sqEl.children) this.sqMap[d.dataset.sq] = d;
    this.paintMarks();
  }
  setFlip(f) { if (f === this.flip) return; this.flip = f; this.drawSquares(); this.place(false); }
  /** Mostra una posizione. opts: last [from,to], check: casella del re sotto scacco, animate */
  set(fen, opts = {}) {
    const want = fenPieces(fen), old = this.pcs, next = {};
    const used = new Set();
    // riusa gli elementi: prima i pezzi rimasti fermi, poi quelli che si sono mossi (stesso tipo, il più vicino)
    for (const [sq, p] of Object.entries(want)) if (old[sq] && old[sq].p === p) { next[sq] = old[sq]; used.add(old[sq]); }
    for (const [sq, p] of Object.entries(want)) {
      if (next[sq]) continue;
      let best = null, bd = 99;
      for (const [osq, o] of Object.entries(old)) {
        if (used.has(o) || o.p !== p || want[osq] === p) continue;
        const [a, b] = sqXY(osq), [c, d] = sqXY(sq), dd = Math.abs(a - c) + Math.abs(b - d);
        if (dd < bd) { bd = dd; best = o; }
      }
      if (best && opts.animate !== false) { used.add(best); next[sq] = best; }
      else { const e = document.createElement('div'); e.className = 'pc'; e.style.backgroundImage = `url("${window.PIECES[p]}")`; this.pcEl.appendChild(e); next[sq] = { p, e }; }
    }
    for (const o of Object.values(old)) if (!used.has(o)) o.e.remove();
    this.pcs = next; this.fen = fen;
    this.place(opts.animate !== false);
    this.setMarks({ last: opts.last || null, chk: opts.check || null });
    this.arrows([]);
    this.select(null);
  }
  place(anim) {
    for (const [sq, o] of Object.entries(this.pcs)) {
      const [x, y] = sqXY(sq, this.flip);
      o.e.classList.toggle('anim', !!anim);
      o.e.style.transform = `translate(${x * 100}%,${y * 100}%)`;
    }
  }
  setMarks(m) { this.marks = { ...this.marks, ...m }; this.paintMarks(); }
  paintMarks() {
    if (!this.sqMap) return;
    for (const d of Object.values(this.sqMap)) { d.classList.remove('last', 'sel', 'chk', 'good', 'wrong', 'pick'); d.querySelector('.dot,.ring')?.remove(); }
    const m = this.marks, many = x => x ? [].concat(x) : [];
    if (m.last) for (const s of m.last) this.sqMap[s]?.classList.add('last');
    if (m.chk) this.sqMap[m.chk]?.classList.add('chk');
    for (const s of many(m.pick)) this.sqMap[s]?.classList.add('pick');
    for (const s of many(m.good)) this.sqMap[s]?.classList.add('good');
    for (const s of many(m.wrong)) this.sqMap[s]?.classList.add('wrong');
    if (this.sel) {
      this.sqMap[this.sel]?.classList.add('sel');
      if (!this.hideDests) for (const t of this.selDests || []) { const d = this.sqMap[t]; if (!d) continue; const i = document.createElement('i'); i.className = this.pcs[t] ? 'ring' : 'dot'; d.appendChild(i); }
    }
  }
  select(sq) { this.sel = sq; this.selDests = sq && this.o.dests ? this.o.dests(sq) : []; this.paintMarks(); }
  lock(v) { this.locked = v; if (v) this.select(null); }
  flash(kind) { const f = document.createElement('div'); f.className = 'flash ' + kind; this.el.appendChild(f); setTimeout(() => f.remove(), 750); }
  /** frecce: [[from,to,colore]] */
  arrows(list) {
    const c = sq => { const [x, y] = sqXY(sq, this.flip); return [x * 100 + 50, y * 100 + 50]; };
    let h = '<defs>';
    const cols = [...new Set(list.map(a => a[2] || '#C8F031'))];
    cols.forEach((col, i) => { h += `<marker id="ah${i}" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="${col}"/></marker>`; });
    h += '</defs>';
    for (const [f, t, col = '#C8F031'] of list) {
      const [x1, y1] = c(f), [x2, y2] = c(t), dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1;
      const ex = x2 - dx / L * 34, ey = y2 - dy / L * 34;
      h += `<line x1="${x1}" y1="${y1}" x2="${ex}" y2="${ey}" stroke="${col}" stroke-width="18" stroke-linecap="round" opacity=".85" marker-end="url(#ah${cols.indexOf(col)})"/>`;
    }
    this.svg.innerHTML = h;
  }
  sqAt(e) {
    const r = this.el.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * 8), y = Math.floor((e.clientY - r.top) / r.height * 8);
    if (x < 0 || x > 7 || y < 0 || y > 7) return null;
    return xySq(x, y, this.flip);
  }
  down(e) {
    if (this.locked || this.promoting) return;
    const sq = this.sqAt(e); if (!sq) return;
    e.preventDefault();
    if (this.tapMode) { this.o.onTap?.(sq); return; } // modalità "tocca una casa" (laboratorio)
    if (this.sel && sq !== this.sel && (this.selDests || []).includes(sq)) { const f = this.sel; this.select(null); this.tryMove(f, sq); return; }
    const mine = this.o.dests && this.o.dests(sq).length;
    if (!mine) { this.select(null); return; }
    const already = this.sel === sq;
    this.select(sq);
    const o = this.pcs[sq];
    if (o) { this.drag = { sq, o, x0: e.clientX, y0: e.clientY, moved: false, already }; }
  }
  move(e) {
    const d = this.drag; if (!d) return;
    if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 6) return;
    d.moved = true;
    const r = this.el.getBoundingClientRect(), w = r.width / 8;
    d.o.e.classList.add('drag'); d.o.e.classList.remove('anim');
    d.o.e.style.transform = `translate(${e.clientX - r.left - w / 2}px,${e.clientY - r.top - w / 2}px)`;
  }
  up(e) {
    const d = this.drag; if (!d) return; this.drag = null;
    d.o.e.classList.remove('drag');
    if (!d.moved) { if (d.already) this.select(null); return; }
    const to = this.sqAt(e);
    if (to && to !== d.sq && (this.selDests || []).includes(to)) { this.select(null); this.tryMove(d.sq, to, true); }
    else this.place(true);
  }
  cancelDrag() { if (this.drag) { this.drag.o.e.classList.remove('drag'); this.drag = null; this.place(true); } }
  async tryMove(from, to, dragged) {
    const p = this.pcs[from]?.p;
    let promo;
    if (p && p[1] === 'p' && (to[1] === '8' || to[1] === '1')) { promo = await this.askPromo(p[0]); if (!promo) { this.place(true); return; } }
    this.o.onMove?.(from, to, promo, dragged);
  }
  askPromo(color) {
    return new Promise(res => {
      this.promoting = true;
      const d = document.createElement('div'); d.className = 'promo';
      for (const k of ['q', 'r', 'b', 'n']) { const b = document.createElement('button'); b.style.backgroundImage = `url("${window.PIECES[color + k]}")`; b.setAttribute('aria-label', { q: 'Donna', r: 'Torre', b: 'Alfiere', n: 'Cavallo' }[k]); b.onclick = ev => { ev.stopPropagation(); done(k); }; d.appendChild(b); }
      d.addEventListener('pointerdown', ev => { if (ev.target === d) { ev.stopPropagation(); done(null); } });
      const done = k => { this.promoting = false; d.remove(); res(k); };
      this.el.appendChild(d);
    });
  }
  /** Sposta un pezzo a mano (per mostrare mosse senza ricostruire la posizione: modalità alla cieca esclusa). */
  showMove(fenAfter, from, to) { this.set(fenAfter, { last: [from, to] }); }
}
