
import { Chess } from '../app/chess.js';

/* ================= Classificazioni ================= */
const CL = {
  brilliant:  {n:'Brillante',      c:'#1baca6', s:'!!'},
  great:      {n:'Ottima',         c:'#5c8bb0', s:'!'},
  best:       {n:'Migliore',       c:'#81b64c', s:'star'},
  excellent:  {n:'Eccellente',     c:'#81b64c', s:'thumb'},
  good:       {n:'Buona',          c:'#95b776', s:'check'},
  book:       {n:'Teoria',         c:'#a88865', s:'book'},
  inaccuracy: {n:'Imprecisione',   c:'#f7c631', s:'?!'},
  mistake:    {n:'Errore',         c:'#ffa459', s:'?'},
  miss:       {n:'Mancata',        c:'#ff7769', s:'x'},
  blunder:    {n:'Errore grave',   c:'#fa412d', s:'??'},
  forced:     {n:'Forzata',        c:'#97af8b', s:'arrow'},
};
const ORDER = ['brilliant','great','best','excellent','good','book','inaccuracy','mistake','miss','blunder'];
const PHRASE = {
  brilliant:'è brillante', great:'è un’ottima mossa', best:'è la mossa migliore', excellent:'è eccellente',
  good:'è buona', book:'è una mossa di teoria', inaccuracy:'è un’imprecisione', mistake:'è un errore',
  miss:'è un’occasione mancata', blunder:'è un errore grave', forced:'è forzata'
};
function starPts(){let p=[];for(let i=0;i<10;i++){const r=i%2?2.9:6.4,a=-Math.PI/2+i*Math.PI/5;p.push((10+r*Math.cos(a)).toFixed(2)+','+(10.4+r*Math.sin(a)).toFixed(2));}return p.join(' ');}
const STAR = starPts();
function icon(type,size=20,cls=''){
  const k=CL[type]; if(!k) return '';
  let g='';
  switch(k.s){
    case 'star': g=`<polygon points="${STAR}" fill="#fff"/>`;break;
    case 'thumb': g=`<path fill="#fff" d="M5.2 9.3h2.4v6.2H5.2zM8.6 15.5V9.4l2.5-4c.3-.5 1-.6 1.4-.2.3.3.4.7.3 1.1l-.6 2.4h2.9c.8 0 1.4.8 1.2 1.6l-1 4.1c-.2.6-.7 1.1-1.4 1.1z"/>`;break;
    case 'check': g=`<path d="M5.6 10.4l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;break;
    case 'book': g=`<path fill="#fff" d="M4.6 6.3c1.9-.7 3.9-.5 5.4.6 1.5-1.1 3.5-1.3 5.4-.6v8c-1.9-.6-3.9-.4-5.4.7-1.5-1.1-3.5-1.3-5.4-.7z"/><path d="M10 7v7.8" stroke="${k.c}" stroke-width="1.1"/>`;break;
    case 'x': g=`<path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;break;
    case 'arrow': g=`<path d="M5.5 10h8M10.5 6.5L14 10l-3.5 3.5" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;break;
    default: {
      const fs = k.s.length>1?9.4:12;
      g=`<text x="10" y="10.3" text-anchor="middle" dominant-baseline="central" font-family="Figtree,Arial,sans-serif" font-weight="900" font-size="${fs}" letter-spacing="-.6" fill="#fff">${k.s}</text>`;
    }
  }
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 20 20" aria-label="${k.n}" role="img"><circle cx="10" cy="10" r="9.6" fill="${k.c}"/>${g}</svg>`;
}

/* ================= Matematica delle valutazioni ================= */
const winPct = cp => { cp=Math.max(-1000,Math.min(1000,cp)); return 50+50*(2/(1+Math.exp(-0.00368208*cp))-1); };
function scoreWhite(line, turn){ // line.s è dal punto di vista di chi muove
  const sg = turn==='w'?1:-1;
  if(line.s.mate!==undefined) return {mate:line.s.mate*sg};
  return {cp:line.s.cp*sg};
}
const winOf = sw => sw.mate!==undefined ? (sw.mate>0?100:sw.mate<0?0:50) : winPct(sw.cp);
function fmtEval(sw){
  if(!sw) return '';
  if(sw.mate!==undefined){ if(sw.mate===0) return '#'; return (sw.mate>0?'M':'-M')+Math.abs(sw.mate); }
  const v=sw.cp/100; return (v>0?'+':'')+v.toFixed(2);
}
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const FIG={K:'\u265A',Q:'\u265B',R:'\u265C',B:'\u265D',N:'\u265E'};
const fig=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[KQRBN]/g,c=>`<span class="fig">${FIG[c]}\uFE0E</span>`);
const KEY=new Set(['brilliant','great','miss','mistake','blunder']);
function phaseOf(fen, plyIdx, book){
  let mat=0; for(const ch of fen.split(' ')[0]){ const v={q:9,r:5,b:3,n:3}[ch.toLowerCase()]; if(v) mat+=v; }
  if(mat<=26) return 'end'; if(book||plyIdx<=20) return 'open'; return 'mid';
}
const PNOME={p:'un pedone',n:'un cavallo',b:'un alfiere',r:'una torre',q:'la donna'};
const PDEF={p:'il pedone',n:'il cavallo',b:'l’alfiere',r:'la torre',q:'la donna'};
function counts(fen){ const c={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}}; for(const ch of fen.split(' ')[0]){ const l=ch.toLowerCase(); if(c.w[l]!==undefined) c[ch===l?'b':'w'][l]++; } return c; }
const matOf=(c,col)=>Object.entries(c[col]).reduce((s,[k,v])=>s+VAL[k]*v,0);
function lineMaterial(fen, pv, color, sanIdx=0){
  // gioca la linea (dalla posizione PRIMA della mossa) finché gli scambi si chiudono; bilancio netto per tipo di pezzo
  const g=new Chess(fen); const c0=counts(fen); const L=Math.min(pv.length,6+sanIdx); let firstSan=null, firstMove=null;
  for(let i=0;i<pv.length;i++){
    let m; try{ m=g.move({from:pv[i].slice(0,2),to:pv[i].slice(2,4),promotion:pv[i][4]}); }catch{ break; }
    if(i===sanIdx){ firstSan=m.san; firstMove=m; }
    if(i+1>=L && !m.captured) break; if(i>=10+sanIdx) break;
  }
  const c1=counts(g.fen()), opp=color==='w'?'b':'w';
  const swing=(matOf(c1,color)-matOf(c1,opp))-(matOf(c0,color)-matOf(c0,opp));
  const net=k=>(c0[color][k]-c1[color][k])-(c0[opp][k]-c1[opp][k]); // >0: 'color' ha perso questo tipo
  const lostT=['q','r','b','n','p'].find(k=>net(k)>0), wonT=['q','r','b','n','p'].find(k=>net(k)<0);
  return {swing,lostT,wonT,firstSan,firstMove};
}
function pieceName(t,other){ if(t==='r'&&(other==='n'||other==='b')) return 'la qualità'; return PNOME[t]||'materiale'; }
function forkBy(fenAfter, mv){
  // il pezzo appena mosso attacca due o più pezzi di valore (o re + pezzo)?
  const g=new Chess(fenAfter); const victim=mv.color==='w'?'b':'w'; let hit=[];
  for(const row of g.board()) for(const p of row){ if(!p||p.color!==victim||p.type==='p') continue;
    if(g.attackers(p.square,mv.color).includes(mv.to) && (p.type==='k'||VAL[p.type]>VAL[mv.piece]||!g.attackers(p.square,victim).length)) hit.push(p.type); }
  return hit.length>=2;
}
function motifText(p){
  const m=R.moves[p-1]; if(!m) return '';
  const out=[]; const playedU=m.from+m.to+(R.hist[p-1].promotion||'');
  const ref=R.an[p]?.[0]?.pv||[];
  const r=lineMaterial(R.fens[p-1], [playedU, ...ref], m.color, 1);
  if(ref.length && ['inaccuracy','mistake','miss','blunder'].includes(m.cls)){
    if(r.firstMove && forkBy(r.firstMove.after, r.firstMove)) out.push(`Permette ${fig(r.firstSan)}, una forchetta.`);
    else if(r.swing<=-2 && r.lostT) out.push(`Dopo ${fig(r.firstSan)} l’avversario vince ${pieceName(r.lostT,r.wonT)}.`);
    else { const hb=hangingSet(new Chess(R.fens[p-1]),m.color), ha=hangingSet(new Chess(R.fens[p]),m.color);
      const capV=R.hist[p-1].captured?VAL[R.hist[p-1].captured]:0; const sq=Object.keys(ha).find(s=>(!(s in hb)||s===m.to) && !(s===m.to && capV>=ha[s]));
      if(sq){ const t=new Chess(R.fens[p]).get(sq)?.type; if(t) out.push(`Lascia in presa ${PDEF[t]} in ${sq}.`); } }
  }
  const best=R.an[p-1]?.[0]?.pv;
  if(best && m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)){
    const b=lineMaterial(R.fens[p-1], best, m.color);
    if(b.swing>=2 && b.swing-r.swing>=2 && b.wonT) out.push(`Con ${fig(b.firstSan)} si vinceva ${pieceName(b.wonT,b.lostT)}.`);
  }
  return out.join(' ');
}
const grade=a=>a==null?null:a>=90?'best':a>=80?'excellent':a>=70?'good':a>=60?'inaccuracy':a>=45?'mistake':'blunder';
function parseClk(s){ const p=s.split(':').map(Number); let sec=0; for(const x of p) sec=sec*60+x; return sec; }
function fmtClock(sec){ if(sec==null) return null; const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
  if(h) return `${h}:${String(m).padStart(2,'0')}:${String(Math.floor(s)).padStart(2,'0')}`;
  if(sec<20) return `${m}:${s.toFixed(1).padStart(4,'0')}`; return `${m}:${String(Math.floor(s)).padStart(2,'0')}`; }

/* ================= Aperture ================= */
let OPENINGS=null;
const openingsReady = fetch('openings.json').then(r=>r.ok?r.json():null).then(j=>{OPENINGS=j}).catch(()=>{});
const fenKey = f => f.split(' ').slice(0,2).join(' ');

/* ================= Revisione ================= */
function hangingSet(g, color){
  // pezzi (>= alfiere/cavallo) del colore 'color' che l'avversario può catturare guadagnando materiale
  const opp = color==='w'?'b':'w'; const res={};
  const board=g.board();
  let caps=null;
  for(const row of board) for(const p of row){
    if(!p||p.color!==color||p.type==='k'||VAL[p.type]<3) continue;
    const atk = g.attackers(p.square, opp); if(!atk.length) continue;
    const def = g.attackers(p.square, color);
    const minA = Math.min(...atk.map(s=>VAL[g.get(s).type]||99));
    const net = def.length ? VAL[p.type]-minA : VAL[p.type];
    if(net>0){
      if(g.turn()===opp){ // verifica che la cattura sia legale (inchiodature, scacco)
        caps ??= g.moves({verbose:true}).filter(m=>m.captured);
        if(!caps.some(m=>m.to===p.square)) continue;
      }
      res[p.square]=net;
    }
  }
  return res;
}
function isSacrifice(fenBefore, mv){
  if(mv.promotion) return false;
  const before = new Chess(fenBefore);
  const hb = hangingSet(before, mv.color);
  const after = new Chess(mv.after);
  if(after.isCheckmate()) return false;
  const ha = hangingSet(after, mv.color);
  const capV = mv.captured?VAL[mv.captured]:0;
  let best=0;
  for(const [sq,net] of Object.entries(ha)){
    const was = sq===mv.to ? hb[mv.from] : hb[sq];
    if(was!==undefined && was>=net) continue; // già in presa prima
    best=Math.max(best, net - (sq===mv.to?capV:0));
  }
  return best>=2;
}

function buildReview(pgnText, an, meta, pm){
  const g=new Chess(); g.loadPgn(pgnText);
  const hist=g.history({verbose:true});
  const headers=g.getHeaders?g.getHeaders():g.header();
  const fens=[hist.length?hist[0].before:g.fen(), ...hist.map(h=>h.after)];
  const N=hist.length;
  const evals=[], wins=[];
  for(let i=0;i<=N;i++){
    const pos=new Chess(fens[i]); const turn=pos.turn();
    if(!an[i]){
      if(pos.isCheckmate()){ evals.push({mate:0, mated:turn}); wins.push(turn==='w'?0:100); }
      else { evals.push({cp:0}); wins.push(50); }
    } else { const sw=scoreWhite(an[i][0],turn); evals.push(sw); wins.push(winOf(sw)); }
  }
  let bookOn=true, opening=null;
  const moves=[];
  for(let i=1;i<=N;i++){
    const mv=hist[i-1], c=mv.color, sgn=c==='w'?1:-1;
    const wb = c==='w'?wins[i-1]:100-wins[i-1];
    const wa = c==='w'?wins[i]:100-wins[i];
    const uci=mv.from+mv.to+(mv.promotion||'');
    const lines=an[i-1]||[];
    const bestUci=lines[0]?.pv?.[0];
    const isBest = uci===bestUci;
    // se la mossa giocata è fra le linee MultiPV, usa quel punteggio: stessa ricerca, niente rumore
    let waC=wa;
    if(isBest) waC=wb; else { const ln=lines.find(l=>l.pv?.[0]===uci); if(ln) waC=winOf(ln.s); else if(pm?.[i-1]?.u===uci) waC=winOf(pm[i-1].s); }
    const loss=Math.max(0,wb-waC);
    let cls, bookName=null;
    const legal=new Chess(fens[i-1]).moves().length;
    const k=fenKey(fens[i]);
    if(bookOn && OPENINGS && OPENINGS[k]){ cls='book'; bookName=OPENINGS[k]; opening=OPENINGS[k]; }
    else {
      bookOn=false;
      if(legal===1) cls='forced';
      else {
        cls = isBest?'best': loss<=2?'excellent': loss<=5?'good': loss<=10?'inaccuracy': loss<=20?'mistake':'blunder';
        if((isBest||loss<=1.5) && waC>=50 && isSacrifice(fens[i-1],mv)) cls='brilliant';
        else if(isBest && lines[1]){
          const w2 = winOf(lines[1].s); // già dal punto di vista di chi muove
          if(wb - w2 >= 20 && w2 <= 60 && wb >= 40 && waC < 99){
            const prevTo = i>=2 ? hist[i-2].to : null;
            const posB=new Chess(fens[i-1]);
            const recapture = mv.captured && mv.to===prevTo;
            const freePiece = mv.captured && VAL[mv.captured]>=3 && !new Chess(fens[i-1]).attackers(mv.to, c==='w'?'b':'w').length;
            const checkEscape = posB.inCheck() && legal<=3;
            const evenTrade = mv.captured && VAL[mv.captured]>=VAL[mv.piece];
            if(!recapture && !freePiece && !checkEscape && !evenTrade) cls='great';
          }
        }
        const prev = moves[i-2];
        if((cls==='mistake'||cls==='blunder') && prev && prev.oppGift>=10 && wb>=60) cls='miss';
      }
    }
    // dati per i messaggi
    const bestSan = bestUci && !isBest ? uciToSan(fens[i-1],bestUci) : null;
    const mateBefore = lines[0]?.s?.mate>0 ? lines[0].s.mate : null; // matto disponibile per chi muove
    const sAfter = evals[i];
    const oppMate = sAfter.mate!==undefined && sAfter.mate*sgn<0 ? Math.abs(sAfter.mate) : null;
    moves.push({i, san:mv.san, color:c, from:mv.from, to:mv.to, cls, loss, wb, wa:waC, bestUci, phase:phaseOf(fens[i-1],i,cls==='book'), bestSan, bookName, mateBefore, oppMate,
      checkmate: new Chess(mv.after).isCheckmate(), oppGift: loss});
  }
  // precisione (metodo a finestre di volatilità)
  const acc = accuracy(wins, moves);
  const counts={w:{},b:{}};
  for(const m of moves) counts[m.color][m.cls]=(counts[m.color][m.cls]||0)+1;
  const phases={w:{},b:{}};
  for(const col of ['w','b']) for(const ph of ['open','mid','end']){ const a=moves.filter(m=>m.color===col&&m.phase===ph&&m.acc!=null); phases[col][ph]=a.length?a.reduce((s,m)=>s+m.acc,0)/a.length:null; }
  // orologi (%clk nei commenti del PGN di chess.com / lichess)
  const cm={}; try{ for(const c of g.getComments()) cm[c.fen]=c.comment; }catch{}
  const clocks=[null]; for(let i=1;i<=N;i++){ const k=cm[fens[i]]; const mm=k&&k.match(/%clk\s+([\d:.]+)/); clocks.push(mm?parseClk(mm[1]):null); }
  const tc=String(headers.TimeControl||'').split('+')[0]; const clockBase=/^\d+$/.test(tc)?+tc:null;
  return {pgn:pgnText, headers, fens, hist, an, evals, wins, moves, acc, counts, opening, meta, phases, clocks, clockBase};
}
function uciToSan(fen,uci){
  try{ const c=new Chess(fen); return c.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}).san; }catch{ return uci; }
}
function pvToSan(fen,pv,max=8){
  const c=new Chess(fen); const out=[];
  for(const u of pv.slice(0,max)){
    try{ const t=c.turn(), n=c.moveNumber(); const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
      if(t==='w') out.push(n+'. '+m.san); else out.push(out.length?m.san:n+'… '+m.san);
    }catch{break}
  }
  return out.join(' ');
}
function accuracy(wins, moves){
  const n=moves.length; if(!n) return {w:null,b:null};
  const ws=Math.max(2,Math.min(8,Math.floor(wins.length/10)));
  const windows=[]; const first=wins.slice(0,ws);
  for(let i=0;i<Math.min(ws,wins.length)-2;i++) windows.push(first);
  for(let i=0;i+ws<=wins.length;i++) windows.push(wins.slice(i,i+ws));
  const sd=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length);};
  const weights=windows.map(w=>Math.max(0.5,Math.min(12,sd(w))));
  const res={};
  for(const col of ['w','b']){
    let sw=0,swa=0,hs=0,cnt=0;
    moves.forEach((m,idx)=>{ if(m.color!==col) return;
      const a=Math.max(0,Math.min(100,103.1668100711649*Math.exp(-0.04354415386753951*(m.wb-m.wa))-3.166924740191411+1));
      m.acc=a; const w=weights[idx]??1; sw+=w; swa+=a*w; hs+=1/Math.max(a,0.5); cnt++;
    });
    res[col]= cnt? Math.max(0,Math.min(100,((swa/sw)+(cnt/hs))/2)) : null;
  }
  return res;
}
function estRating(acc){
  if(acc==null) return null;
  const pts=[[0,100],[40,250],[50,400],[60,700],[70,1050],[80,1500],[85,1800],[90,2200],[94,2550],[97,2850],[99,3100],[100,3250]];
  for(let i=1;i<pts.length;i++) if(acc<=pts[i][0]){const [a0,r0]=pts[i-1],[a1,r1]=pts[i];return Math.round((r0+(r1-r0)*(acc-a0)/(a1-a0))/50)*50;}
  return 3250;
}

/* ================= Motore Stockfish 19 ================= */
const FULL_PARTS=7, FULL_SIZE=99169054;
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('sf19',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function idbGet(k){try{const d=await idb();return await new Promise(res=>{const t=d.transaction('f').objectStore('f').get(k);t.onsuccess=()=>res(t.result||null);t.onerror=()=>res(null);});}catch{return null}}
async function idbPut(k,v){try{const d=await idb();await new Promise(res=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=res;t.onerror=res;});}catch{}}

async function fetchWithProgress(url, onBytes){
  const r=await fetch(url); if(!r.ok) throw new Error('HTTP '+r.status+' su '+url);
  if(!r.body){const b=await r.arrayBuffer();onBytes(b.byteLength);return b;}
  const rd=r.body.getReader(); const chunks=[];
  for(;;){const {done,value}=await rd.read(); if(done)break; chunks.push(value); onBytes(value.byteLength);}
  return new Blob(chunks);
}
const wasmUrls={};
async function wasmUrl(kind, onProg){
  if(wasmUrls[kind]) return wasmUrls[kind];
  return wasmUrls[kind]=(async()=>{
    let blob;
    if(kind==='full'){
      blob = await idbGet('sf19-full-v1');
      if(!blob){
        let got=0; const parts=[];
        for(let p=0;p<FULL_PARTS;p++) parts.push(await fetchWithProgress(`sf19-nnue.part${p}.wasm`, n=>{got+=n;onProg?.(got/FULL_SIZE, got);}));
        blob=new Blob(parts,{type:'application/wasm'});
        if(blob.size!==FULL_SIZE) throw new Error('Download del motore incompleto');
        idbPut('sf19-full-v1', blob);
      }
    } else blob = await fetchWithProgress('stockfish-19-lite-single.wasm', ()=>{});
    return URL.createObjectURL(new Blob([blob],{type:'application/wasm'}));
  })().catch(e=>{ delete wasmUrls[kind]; throw e; });
}
const helpers=[];
async function runPool(pool, tasks, fn){
  let next=0;
  await Promise.all(pool.map(async e=>{ while(next<tasks.length && !job?.cancel){ const t=tasks[next++]; await fn(e,t); } }));
}
class Engine{
  constructor(){this.w=null;this.kind=null;this.listeners=[];this.tok=0;this.active=false;this.chain=Promise.resolve();}
  async load(kind, onProg, hashMB){
    if(this.w && this.kind===kind) return;
    this.terminate();
    const url = await wasmUrl(kind, onProg);
    const js = kind==='full'?'stockfish-19-single.js':'stockfish-19-lite-single.js';
    this.w = new Worker(js+'#'+encodeURIComponent(url));
    this.kind=kind;
    this.w.onmessage=e=>{ if(typeof e.data!=='string') return; for(const l of [...this.listeners]) l(e.data); };
    await new Promise((res,rej)=>{
      const to=setTimeout(()=>rej(new Error('Il motore non risponde')),90000);
      this.w.onerror=ev=>{clearTimeout(to);rej(new Error(ev.message||'Errore del motore'));};
      const f=l=>{ if(l==='uciok'){clearTimeout(to);this.off(f);res();} };
      this.on(f); this.send('uci');
    });
    this.send('setoption name MultiPV value 3');
    this.send('setoption name Hash value '+(hashMB ?? (kind==='full' ? ((navigator.deviceMemory||8)>=4?128:32) : 64)));
    this.send('ucinewgame');
    await this.ready();
  }
  on(f){this.listeners.push(f)} off(f){this.listeners=this.listeners.filter(x=>x!==f)}
  send(c){this.w.postMessage(c)}
  ready(){return new Promise(res=>{const f=l=>{if(l==='readyok'){this.off(f);res();}};this.on(f);this.send('isready');});}
  search(fen, go, onInfo){
    const tok=++this.tok;
    if(this.active) this.send('stop');
    const run=this.chain.then(()=>{
      if(tok!==this.tok||!this.w) return null;
      return new Promise(res=>{
        this.active=true; const lines={};
        const sorted=()=>Object.keys(lines).sort((a,b)=>a-b).map(k=>lines[k]);
        const f=l=>{
          if(l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)){
            const mp=+(l.match(/ multipv (\d+)/)||[0,1])[1]; const sc=l.match(/ score (cp|mate) (-?\d+)/); const d=+(l.match(/ depth (\d+)/)||[0,0])[1];
            if(sc){ lines[mp]={d, s: sc[1]==='cp'?{cp:+sc[2]}:{mate:+sc[2]}, pv:l.split(' pv ')[1].trim().split(' ').slice(0,12)}; onInfo?.(d, sorted()); }
          } else if(l.startsWith('bestmove')){ this.off(f); this.active=false; res(sorted()); }
        };
        this.on(f);
        this.send('position fen '+fen);
        this.send(go);
      });
    });
    this.chain=run.catch(()=>{});
    return run;
  }
  analyze(fen, depth, movetime, onInfo){ return this.search(fen, `go depth ${depth} movetime ${movetime}`, d=>onInfo?.(d)); }
  halt(){ this.tok++; if(this.active&&this.w) this.send('stop'); }
  stop(){ this.halt(); }
  terminate(){ if(this.w){this.w.terminate();this.w=null;this.kind=null;} this.active=false; this.chain=Promise.resolve(); }
}
const engine=new Engine();
let engLoading=null;
function ensureEngine(onStatus){
  if(engine.w) return Promise.resolve(true);
  if(!engLoading) engLoading=(async()=>{
    try{ await engine.load(prefs.engine,(f)=>onStatus?.(`Scarico Stockfish 19 completo… ${Math.round(f*100)}%`)); }
    catch(e){ if(prefs.engine!=='full') return false; try{ await engine.load('lite'); }catch{ return false; } }
    return true;
  })().finally(()=>{engLoading=null;});
  return engLoading;
}

/* ================= Stato UI ================= */
const $=s=>document.getElementById(s);
const store={get(k){try{return JSON.parse(localStorage.getItem(k))}catch{return null}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
let R=null, ply=0, flipped=false, tab='sum', view='review', job=null;
let X=null, SEL=null; // X = esplorazione (varianti, Riprova, Migliore)
const curFen=()=>X?X.fens[X.fens.length-1]:(R?R.fens[ply]:new Chess().fen());
const prefs = Object.assign({engine:'lite', depth:'std'}, store.get('prefs')||{});
if(!prefs.v2){ prefs.engine='lite'; prefs.depth='std'; prefs.v2=true; store.set('prefs',prefs); }
const DEPTHS={fast:{d:13,t:800,n:'Rapida',s:'prof. 13'},std:{d:16,t:2000,n:'Standard',s:'prof. 16'},deep:{d:20,t:6000,n:'Profonda',s:'prof. 20'},max:{d:24,t:15000,n:'Massima',s:'prof. 24'}};

/* ---- scacchiera ---- */
const FILES='abcdefgh';
function sqXY(sq){const f=FILES.indexOf(sq[0]),r=+sq[1]-1;return flipped?[7-f,r]:[f,7-r];}
function buildSquares(){
  const el=$('squares'); el.innerHTML='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const f=flipped?7-x:x, r=flipped?y:7-y; const sq=FILES[f]+(r+1);
    const d=document.createElement('div'); d.className='sq '+((f+r)%2?'l':'d'); d.dataset.sq=sq;
    d.innerHTML='<div class="hl"></div>'+(x===0?`<span class="co r">${r+1}</span>`:'')+(y===7?`<span class="co f">${FILES[f]}</span>`:'');
    el.appendChild(d);
  }
}
const pieceEls={};
const YELLOW_CLS=new Set(['best','excellent','good','book','forced']);
function renderBoard(animate){
  const pos=new Chess(curFen());
  let mv=null, cls=null, arrow=null, acol='var(--arrow)';
  if(X){
    mv=X.moves[X.moves.length-1]||null;
    if(X.result&&!X.result.pending&&X.moves.length===1) cls=X.result.cls;
    else if(X.mode==='best'&&X.moves.length===1) cls='best';
    const top=X.live?.lines?.[0];
    if(top?.pv?.[0] && (X.mode!=='retry'||(X.result&&!X.result.pending))){ arrow=top.pv[0]; acol='var(--arrow-live)'; }
  } else if(R&&ply>0){
    mv=R.hist[ply-1]; const m=R.moves[ply-1]; cls=m.cls;
    if(m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)) arrow=m.bestUci;
  }
  const pl=$('pieces'); pl.innerHTML=''; for(const k in pieceEls) delete pieceEls[k];
  for(const row of pos.board()) for(const p of row){ if(!p) continue;
    const e=document.createElement('div'); e.className='pc';
    e.style.backgroundImage=`url("${window.PIECES[p.color+p.type]}")`;
    const [x,y]=sqXY(p.square);
    if(animate && mv && p.square===mv.to){
      const [fx,fy]=sqXY(mv.from); e.style.transform=`translate(${fx*100}%,${fy*100}%)`;
      pl.appendChild(e); e.getBoundingClientRect(); e.classList.add('anim');
      e.style.transform=`translate(${x*100}%,${y*100}%)`;
    } else { e.style.transform=`translate(${x*100}%,${y*100}%)`; pl.appendChild(e); }
    pieceEls[p.square]=e;
  }
  document.querySelectorAll('#squares .hl').forEach(h=>h.style.background='');
  document.querySelectorAll('#squares .mk').forEach(x=>x.remove());
  const setHl=(s,c)=>{const h=document.querySelector(`#squares [data-sq="${s}"] .hl`); if(h) h.style.background=c;};
  if(mv){ const c = cls && !YELLOW_CLS.has(cls) ? hexA(CL[cls].c,.5) : 'rgba(255,255,51,.5)'; setHl(mv.from,c); setHl(mv.to,c); }
  if(X?.hint) setHl(X.hint,'rgba(92,139,176,.8)');
  if(SEL){ setHl(SEL.from,'rgba(255,255,51,.55)');
    for(const s of SEL.targets){ const el=document.querySelector(`#squares [data-sq="${s}"]`); const d=document.createElement('div'); d.className='mk '+(SEL.caps.has(s)?'ring':'dot'); el.appendChild(d); } }
  const badge=$('badge'); badge.innerHTML=''; badge.className='badge';
  if(mv&&cls){ const [x,y]=sqXY(mv.to); badge.style.transform=`translate(${x*100}%,${y*100}%)`; badge.innerHTML=icon(cls,20); if(animate) badge.classList.add('pop'); }
  $('arrows').innerHTML = arrow ? arrowSVG(arrow.slice(0,2),arrow.slice(2,4),acol) : '';
  renderEvalBar();
}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;}
function arrowSVG(a,b,color){
  const [x1,y1]=sqXY(a),[x2,y2]=sqXY(b);
  const cx1=x1+.5,cy1=y1+.5,cx2=x2+.5,cy2=y2+.5; const dx=cx2-cx1,dy=cy2-cy1,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
  const head=.42, hw=.27, sw=.17;
  const ex=cx2-ux*head, ey=cy2-uy*head, px=-uy, py=ux;
  const sx=cx1+ux*.2, sy=cy1+uy*.2;
  return `<g fill="${color}" opacity=".9"><polygon points="${sx+px*sw/2},${sy+py*sw/2} ${ex+px*sw/2},${ey+py*sw/2} ${ex+px*hw},${ey+py*hw} ${cx2-ux*.05},${cy2-uy*.05} ${ex-px*hw},${ey-py*hw} ${ex-px*sw/2},${ey-py*sw/2} ${sx-px*sw/2},${sy-py*sw/2}"/></g>`;
}
function currentEval(){
  if(X){ const fen=curFen(), p=new Chess(fen); if(p.isCheckmate()) return {mate:0,mated:p.turn()}; if(p.isGameOver()) return {cp:0};
    const l=X.live?.lines?.[0]; return l&&X.live.fen===fen ? scoreWhite(l,p.turn()) : null; }
  return R?R.evals[ply]:null;
}
function renderEvalBar(){
  const bar=$('evalbar'); bar.classList.toggle('flipped',flipped);
  let sw={cp:0};
  const ce=currentEval(); if(ce) sw=ce; else if(X) return;
  let h;
  if(sw.mate!==undefined){ h = sw.mate===0 ? (sw.mated==='w'?0:100) : (sw.mate>0?100:0); }
  else { const v=Math.max(-800,Math.min(800,sw.cp)); h=50+50*(2/(1+Math.exp(-0.0045*v))-1); h=Math.max(4,Math.min(96,h)); }
  $('evalfill').style.height=h+'%';
  let txt; if(sw.mate!==undefined) txt = sw.mate===0? (sw.mated==='w'?'0-1':'1-0') : 'M'+Math.abs(sw.mate); else txt=Math.abs(sw.cp/100).toFixed(1);
  const whiteAhead = sw.mate!==undefined ? (sw.mate===0? sw.mated==='b' : sw.mate>0) : sw.cp>=0;
  // l'etichetta sta dalla parte del giocatore in vantaggio
  const whiteAtBottom=!flipped;
  $('evlab-b').textContent = (whiteAhead===whiteAtBottom)?txt:'';
  $('evlab-t').textContent = (whiteAhead!==whiteAtBottom)?txt:'';
  $('evlab-b').style.color = whiteAtBottom? '#403d39':'#fff';
  $('evlab-t').style.color = whiteAtBottom? '#fff':'#403d39';
}

/* ---- giocatori ---- */
function clockAt(color){
  if(!R) return null; const p=X?X.base:ply;
  for(let j=p;j>=1;j--) if(R.hist[j-1].color===color && R.clocks[j]!=null) return R.clocks[j];
  return R.clockBase;
}
function playerHTML(color){
  const h=R?.headers||{}; const nm=v=>v&&v!=='?'?v:null; const name = color==='w'?(nm(h.White)||'Bianco'):(nm(h.Black)||'Nero');
  const el = color==='w'?h.WhiteElo:h.BlackElo;
  const acc = R?.acc?.[color];
  const kingImg = window.PIECES[color+'k'];
  const clk = fmtClock(clockAt(color));
  const toMove = new Chess(curFen()).turn()===color;
  return `<div class="avatar"><img src="${kingImg}" alt=""></div><div class="pname">${esc(name)}${el&&el!=='?'?`<span class="prating">(${esc(el)})</span>`:''}</div>
    <div class="pright">${acc!=null?`<div class="pacc ${color}">${acc.toFixed(1)}</div>`:''}${clk?`<div class="pclock${toMove?' on':''}">${clk}</div>`:''}</div>`;
}
function renderPlayers(){ $('ptop').innerHTML=playerHTML(flipped?'w':'b'); $('pbot').innerHTML=playerHTML(flipped?'b':'w'); }
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---- pannello ---- */
function setTab(t){ tab=t; document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t)); renderPanel(); }
function renderPanel(){
  const body=$('pbody');
  $('tabs').hidden = view!=='review';
  $('controls').hidden = view!=='review';
  if(view!=='review') renderMobileCoach();
  if(view==='new') return renderNew(body);
  if(view==='progress') return renderProgress(body);
  if(!R){ body.innerHTML=''; return; }
  if(tab==='sum'&&!X) renderSummary(body); else renderMoves(body);
  renderPlayers();
  renderMobileCoach();
}
const isMobile=()=>matchMedia('(max-width:900px)').matches;
function renderMobileCoach(){
  const m=isMobile(), el=$('mcoach');
  const show = m && view==='review' && R && (tab==='rev'||X);
  el.hidden=!show; el.innerHTML = show ? coachHTML() : '';
  document.body.classList.toggle('m-noboard', m && (view!=='review' || (tab==='sum'&&!X)));
}
function bubble(title, body, btns, ev){
  return `<div class="coach"><div class="face">${coachFace()}</div><div class="bubble"><div class="ctitle">${title}${ev||''}</div>${body||''}${btns?`<div class="cbtns">${btns}</div>`:''}</div></div>`;
}
const cdesc=s=>s?`<div class="cdesc">${s}</div>`:'';
function coachHTML(){
  if(X) return coachExplore();
  if(ply===0) return bubble('<span class="t">Pronto a rivedere la partita</span>', cdesc('Usa le frecce, tocca una mossa, oppure muovi i pezzi sulla scacchiera per provare varianti con Stockfish 19.'));
  const m=R.moves[ply-1]; const ev=R.evals[ply];
  const whiteEv = ev.mate!==undefined ? (ev.mate===0? ev.mated==='b' : ev.mate>0) : ev.cp>=0;
  const evTxt = ev.mate===0 ? 'Matto' : fmtEval(ev);
  const sideMate = R.evals[ply].mate!==undefined && (m.color==='w'?R.evals[ply].mate>0:R.evals[ply].mate<0);
  let desc='';
  if(m.cls==='book' && m.bookName) desc=`${esc(m.bookName[1])} <span style="opacity:.6">(${m.bookName[0]})</span>`;
  else if(m.checkmate) desc='Scacco matto. Partita finita.';
  else if(m.mateBefore && !['best','brilliant','great'].includes(m.cls) && !sideMate) desc=`C’era un matto in ${m.mateBefore}.`;
  else if(m.oppMate) desc=`Adesso l’avversario ha matto in ${m.oppMate}.`;
  else if(m.cls==='brilliant') desc='Un sacrificio corretto: la mossa più forte della posizione.';
  else if(m.cls==='great') desc='L’unica mossa che tiene la posizione.';
  else if(m.cls==='miss') desc='L’avversario aveva sbagliato, ma l’occasione non è stata sfruttata.';
  else if(m.cls==='forced') desc='Era l’unica mossa legale.';
  if(!desc) desc=motifText(ply);
  const showBest = m.bestSan && !['best','book','forced','brilliant'].includes(m.cls);
  const best = showBest ? `<div class="cbest">${icon('best',18)}<span><b>${fig(m.bestSan)}</b> era la mossa migliore</span></div>` : '';
  const bad = ['inaccuracy','mistake','miss','blunder'].includes(m.cls);
  const btns = (showBest?`<button type="button" class="cbtn" data-act="best">${icon('best',16)} Migliore</button>`:'')+(bad?`<button type="button" class="cbtn g" data-act="retry">↻ Riprova</button>`:'')+(SAMPLE&&!R.exp?.[ply]?`<button type="button" class="cbtn" data-act="explain">${SPARK} Spiegami</button>`:'');
  return bubble(`${icon(m.cls,24)}<span class="t">${fig(m.san)} ${PHRASE[m.cls]}</span>`, cdesc(desc)+best+explainHTML(), btns, `<span class="ceval ${whiteEv?'w':'b'}">${evTxt}</span>`);
}
function coachExplore(){
  const r=X.result, exitB=`<button type="button" class="cbtn" data-act="exit">Torna alla partita</button>`;
  if(X.mode==='retry'){
    const m=R.moves[X.target];
    if(!X.moves.length) return bubble(`${icon(m.cls,24)}<span class="t">Trova una mossa migliore di ${fig(m.san)}</span>`, cdesc('Muovi un pezzo sulla scacchiera.'),
      `<button type="button" class="cbtn" data-act="hint">Suggerimento</button><button type="button" class="cbtn" data-act="solution">Soluzione</button>`+exitB);
    if(!r||r.pending) return bubble(`<span class="t">Valuto ${fig(X.moves[0].san)}…</span>`, cdesc(esc(r?.msg||'Stockfish 19 sta calcolando.')));
    return bubble(`${icon(r.cls,24)}<span class="t">${fig(X.moves[0].san)} ${PHRASE[r.cls]}</span>`, cdesc(r.msg),
      r.ok ? `<button type="button" class="cbtn g" data-act="exit">Continua</button>` : `<button type="button" class="cbtn g" data-act="retry">↻ Riprova</button><button type="button" class="cbtn" data-act="solution">Soluzione</button>`);
  }
  if(X.mode==='best'){
    const line=R.an[X.base]?.[0]?.pv||[];
    return bubble(`${icon('best',24)}<span class="t">${fig(X.moves[0].san)} è la mossa migliore</span>`, cdesc('Linea: '+fig(pvToSan(R.fens[X.base],line,10))), exitB);
  }
  const ucis=X.moves.map(m=>m.from+m.to+(m.promotion||''));
  return bubble('<span class="t">Analisi libera</span>', cdesc(ucis.length?'Variante: '+fig(pvToSan(X.fens[0],ucis,99)):'Muovi i pezzi per esplorare.'), exitB);
}
function coachFace(){return `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 2a5 5 0 0 1 3.6 8.5H17a1 1 0 0 1 0 2h-1.3l1.2 6.5H18a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1a1 1 0 0 1 1-1h1.1l1.2-6.5H7a1 1 0 0 1 0-2h1.4A5 5 0 0 1 12 2z"/></svg>`;}
function lineRow(l,fen){
  const sw=scoreWhite(l,new Chess(fen).turn()); const wa=sw.mate!==undefined?sw.mate>0:sw.cp>=0;
  return `<div class="line"><span class="ev ${wa?'w':'b'}">${fmtEval(sw)}</span><span class="pv">${fig(pvToSan(fen,l.pv))}</span></div>`;
}
function linesHTML(){
  const ls=R.an[ply]; if(!ls) return '';
  return `<div class="lbl">Linee del motore · ${esc(R.meta.label)}</div><div class="lines">${ls.map(l=>lineRow(l,R.fens[ply])).join('')}</div>`;
}
function liveInner(){
  const L=X?.live; if(!L) return '';
  if(L.loading) return `<div class="lbl">${esc(L.msg||'Avvio Stockfish 19…')}</div>`;
  if(L.over) return `<div class="lbl">Partita finita in questa posizione</div>`;
  const fen=curFen();
  return `<div class="lbl">Stockfish 19 ${engine.kind==='full'?'NNUE':'Lite'} · profondità ${L.depth||0}${L.done?'':' …'}</div>
    <div class="lines">${(L.lines||[]).map(l=>lineRow(l,fen)).join('')||'<div class="line"><span class="pv">Calcolo…</span></div>'}</div>`;
}
function renderLive(){ const el=$('live'); if(el) el.innerHTML=liveInner(); }
function graphHTML(){ return `<div class="graph" id="graph" role="img" aria-label="Grafico della valutazione"></div>`; }
function drawGraph(){
  const el=$('graph'); if(!el||!R) return;
  const W=el.clientWidth||360, H=el.clientHeight||84, n=R.wins.length;
  const x=i=>n>1?i*(W/(n-1)):0;
  const ys=R.evals.map((e,i)=>{let h; if(e.mate!==undefined) h=e.mate===0?(e.mated==='w'?0:100):(e.mate>0?100:0); else {const v=Math.max(-1000,Math.min(1000,e.cp)); h=50+50*(2/(1+Math.exp(-0.004*v))-1);} return H-(h/100)*H;});
  let d=`M0 ${H} `+ys.map((y,i)=>`L${x(i).toFixed(1)} ${y.toFixed(1)}`).join(' ')+` L${W} ${H} Z`;
  let dots='';
  R.moves.forEach(m=>{ if(['brilliant','great','miss','mistake','blunder'].includes(m.cls)) dots+=`<circle cx="${x(m.i)}" cy="${ys[m.i]}" r="3.6" fill="${CL[m.cls].c}" stroke="#262522" stroke-width="1"/>`; });
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}" fill="#fff"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#8b8987" stroke-width="1" opacity=".5"/>
    <line x1="${x(ply)}" x2="${x(ply)}" y1="0" y2="${H}" stroke="#81b64c" stroke-width="2"/>${dots}</svg>`;
  el.onclick=e=>{const r=el.getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(n-1)));};
  el.onmousemove=e=>{ const r=el.getBoundingClientRect(); const k=Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left)/r.width*(n-1))));
    let tip=el.querySelector('.gtip'); if(!tip){ tip=document.createElement('div'); tip.className='gtip'; el.appendChild(tip); }
    const m=R.moves[k-1]; tip.innerHTML = m ? `${Math.ceil(k/2)}${m.color==='w'?'.':'…'} ${fig(m.san)} · ${R.evals[k].mate===0?'#':fmtEval(R.evals[k])}` : 'Inizio';
    tip.style.left=Math.min(r.width-tip.offsetWidth-4,Math.max(4,e.clientX-r.left-tip.offsetWidth/2))+'px'; };
  el.onmouseleave=()=>el.querySelector('.gtip')?.remove();
}
function movesHTML(){
  let h='<div class="moves" id="mlist">';
  for(let i=0;i<R.moves.length;i+=2){
    const a=R.moves[i], b=R.moves[i+1];
    const num = Math.floor(i/2)+1;
    h+=`<div class="n">${num}.</div>`+mvBtn(a)+(b?mvBtn(b):'<div></div>');
  }
  return h+'</div>';
}
function mvBtn(m){ const cur = X ? m.i===X.base : m.i===ply; return `<button type="button" class="mv${cur?' cur':''}" data-ply="${m.i}">${icon(m.cls,16,'ic')}<span>${fig(m.san)}</span></button>`; }
function renderMoves(body){
  const keyLeft = !X && R.moves.some(m=>m.i>ply && KEY.has(m.cls));
  const live = X && (X.mode!=='retry' || (X.result&&!X.result.pending));
  body.innerHTML=`<div class="section">${isMobile()?'':coachHTML()}${X?(live?`<div id="live" style="display:flex;flex-direction:column;gap:8px">${liveInner()}</div>`:''):linesHTML()}${graphHTML()}
    <div class="mhead"><span class="lbl">Mosse</span>${keyLeft?`<button class="btn-ghost" data-act="key" type="button">Prossimo momento chiave ›</button>`:''}</div>
    ${movesHTML()}<div class="engine-tag">Stockfish 19 · ${esc(R.meta.label)}</div></div>`;
  drawGraph();
  body.querySelectorAll('.mv').forEach(b=>b.onclick=()=>go(+b.dataset.ply));
  const cur=body.querySelector('.mv.cur'), pb=$('pbody');
  if(cur && pb.scrollHeight>pb.clientHeight+4){ const r=cur.getBoundingClientRect(), pr=pb.getBoundingClientRect();
    if(r.bottom>pr.bottom) pb.scrollTop+=r.bottom-pr.bottom+12; else if(r.top<pr.top) pb.scrollTop-=pr.top-r.top+12; }
}
function renderSummary(body){
  const h=R.headers||{};
  const wn=(h.White&&h.White!=='?')?h.White:'Bianco', bn=(h.Black&&h.Black!=='?')?h.Black:'Nero';
  const rows = ORDER.map(k=>{const a=R.counts.w[k]||0,b=R.counts.b[k]||0;
    return `<div class="c ${a?'':'zero'}" style="${a?`color:${CL[k].c}`:''}">${a}</div><div class="k">${icon(k,22)}<span>${CL[k].n}</span></div><div class="c ${b?'':'zero'}" style="${b?`color:${CL[k].c}`:''}">${b}</div>`;}).join('');
  const ew=estRating(R.acc.w), eb=estRating(R.acc.b);
  const res = h.Result && h.Result!=='*' ? h.Result : '';
  body.innerHTML=`<div class="section">
    ${R.meta.demo?`<div class="demo"><p>Questa è una partita d’esempio: Morphy contro il Duca di Brunswick, Parigi 1858. Incolla una tua partita per avere la stessa revisione.</p><button class="btn-main" type="button" data-act="new">Analizza una tua partita</button></div>`:''}
    ${coachSummary()}
    ${graphHTML()}
    <div class="accrow">
      <div class="acc w"><span class="nm">${esc(wn)}</span><span class="v">${R.acc.w!=null?R.acc.w.toFixed(1):'–'}</span><span class="s">Precisione${ew?` · stima ${ew}`:''}</span></div>
      <div class="acc b"><span class="nm">${esc(bn)}</span><span class="v">${R.acc.b!=null?R.acc.b.toFixed(1):'–'}</span><span class="s">Precisione${eb?` · stima ${eb}`:''}</span></div>
    </div>
    <div class="ctab">${rows}</div>
    <div class="lbl">Fasi della partita</div>
    <div class="ctab ph">${[['open','Apertura'],['mid','Mediogioco'],['end','Finale']].map(([k,n])=>{const a=R.phases.w[k],b=R.phases.b[k];
      const cell=v=>v==null?'<div class="c zero">–</div>':`<div class="c" title="${v.toFixed(1)}">${icon(grade(v),24)}<small>${v.toFixed(0)}</small></div>`;
      return cell(a)+`<div class="k"><span style="min-width:0;text-align:center">${n}</span></div>`+cell(b);}).join('')}</div>
    <div class="meta">${R.opening?`<div>Teoria: <b>${esc(R.opening[1])}</b> (${R.opening[0]})</div>`:''}
      ${res?`<div>Risultato: <b>${res}</b>${h.Event&&h.Event!=='?'?` · ${esc(h.Event)}`:''}${h.Date&&h.Date!=='????.??.??'?` · ${esc(h.Date)}`:''}</div>`:''}
      <div style="margin-top:4px"><span class="chip"><i></i>Stockfish 19 · ${esc(R.meta.label)}</span></div></div>
    <button class="btn-main" id="btn-start" type="button">Inizia revisione</button>
    <div class="toolrow"><button class="btn-ghost" type="button" data-act="copy-pgn">Copia PGN annotato</button>${DL?'<button class="btn-ghost" type="button" data-act="dl-pgn">Scarica .pgn</button>':''}</div>
  </div>`;
  drawGraph();
  $('btn-start').onclick=()=>{ setTab('rev'); go(Math.max(1,ply)); try{ scrollTo(0,0); }catch{} };
}
function coachSummary(){
  const w=R.acc.w,b=R.acc.b; let t;
  const bw=(R.counts.w.blunder||0), bb=(R.counts.b.blunder||0);
  const h=R.headers||{};
  if(w!=null&&b!=null){
    const better = w>b ? ((h.White&&h.White!=='?')?h.White:'Il Bianco') : ((h.Black&&h.Black!=='?')?h.Black:'Il Nero');
    t = Math.abs(w-b)<3 ? 'Partita equilibrata: precisione molto simile per entrambi.' : `${esc(better)} ha giocato con più precisione.`;
    if(R.counts.w.brilliant||R.counts.b.brilliant) t+=' C’è almeno una mossa brillante da vedere.';
    else if(bw+bb) t+=` Errori gravi: ${bw} del Bianco, ${bb} del Nero.`;
  } else t='Partita troppo breve per una valutazione.';
  return `<div class="coach"><div class="face">${coachFace()}</div><div class="bubble"><div class="ctitle"><span class="t">${t}</span></div></div></div>`;
}

/* ---- nuova partita ---- */
let draftPgn = store.get('draft')||'';
function renderNew(body){
  const engOpt=(v,t,s)=>`<label class="opt"><input type="radio" name="eng" value="${v}" ${prefs.engine===v?'checked':''}><span><b>${t}</b><small>${s}</small></span></label>`;
  const dOpt=k=>`<label><input type="radio" name="dep" value="${k}" ${prefs.depth===k?'checked':''}>${DEPTHS[k].n}<small>${DEPTHS[k].s}</small></label>`;
  body.innerHTML=`<div class="section form">
    <label class="h" for="pgn-in">Incolla la partita (PGN)</label>
    <textarea id="pgn-in" placeholder='[Event "Live Chess"]&#10;[White "..."]&#10;&#10;1. e4 e5 2. Nf3 Nc6 ...'>${esc(draftPgn)}</textarea>
    <div class="hint">Da chess.com: apri la partita, tocca <b>Condividi</b> → <b>PGN</b> → <b>Copia</b>, poi incolla qui. Va bene anche solo l’elenco delle mosse.</div>
    <input type="file" id="pgn-file" accept=".pgn,text/plain" hidden>
    <button type="button" class="btn-ghost filebtn" id="pgn-pick">Carica file .pgn</button>
    <div class="h" style="font-weight:700;font-size:14px">Motore</div>
    <div class="opts">
      ${engOpt('lite','Stockfish 19 Lite · consigliato','Rete NNUE da 2 MB: parte subito e usa più core in parallelo. Molto più forte di qualunque giocatore umano.')}
      ${engOpt('full','Stockfish 19 completo','Rete NNUE grande, la più forte. Primo download di 99 MB (lento su rete mobile), poi resta salvato nel browser.')}
    </div>
    <div class="h" style="font-weight:700;font-size:14px">Profondità di analisi</div>
    <div class="seg">${['fast','std','deep','max'].map(dOpt).join('')}</div>
    <div class="err" id="new-err" hidden></div>
    <button class="btn-main" id="btn-analyze" type="button">Analizza partita</button>
    ${R?'<button class="btn-ghost" id="btn-cancel-new" type="button" style="align-self:center">Torna alla revisione</button>':''}
    ${(store.get('games')||[]).length?`<div class="h" style="font-weight:700;font-size:14px;margin-top:6px">Le tue revisioni</div><div class="lib">${(store.get('games')||[]).map((g,k)=>`<div class="libi"><button type="button" class="open" data-lib="${k}"><b>${esc(g.white||'Bianco')} – ${esc(g.black||'Nero')}</b><small>${esc(g.result||'')} · ${g.accW!=null?g.accW.toFixed(1):'–'} / ${g.accB!=null?g.accB.toFixed(1):'–'} · ${new Date(g.when).toLocaleDateString('it-IT')}</small></button><button type="button" class="del" data-libdel="${k}" aria-label="Elimina">✕</button></div>`).join('')}</div>`:''}
  </div>`;
  const ta=$('pgn-in'); ta.oninput=()=>{draftPgn=ta.value;store.set('draft',draftPgn);};
  $('pgn-pick').onclick=()=>$('pgn-file').click();
  $('pgn-file').onchange=async e=>{const f=e.target.files[0]; if(f){ta.value=await f.text(); ta.oninput();}};
  body.querySelectorAll('input[name=eng]').forEach(i=>i.onchange=()=>{prefs.engine=i.value;store.set('prefs',prefs);});
  body.querySelectorAll('input[name=dep]').forEach(i=>i.onchange=()=>{prefs.depth=i.value;store.set('prefs',prefs);});
  $('btn-analyze').onclick=()=>startAnalysis(ta.value);
  const c=$('btn-cancel-new'); if(c) c.onclick=()=>{view='review';renderPanel();};
  body.querySelectorAll('[data-lib]').forEach(b=>b.onclick=()=>{ const g=(store.get('games')||[])[+b.dataset.lib]; if(g) loadEntry(g); });
  body.querySelectorAll('[data-libdel]').forEach(b=>b.onclick=()=>{ const lib=store.get('games')||[]; lib.splice(+b.dataset.libdel,1); store.set('games',lib); renderNew(body); });
}
function cleanPgn(t){
  t=t.replace(/\r/g,'');
  // rimuove varianti annidate ( ... )
  let out='',depth=0,inC=false;
  for(const ch of t){ if(ch==='{'&&!depth) inC=true; if(ch==='}'&&inC){inC=false;out+=ch;continue;}
    if(!inC){ if(ch==='('){depth++;continue;} if(ch===')'){depth=Math.max(0,depth-1);continue;} }
    if(!depth) out+=ch; }
  return out.replace(/\$\d+/g,'').trim();
}
let progState={};
function renderProgress(body){
  const p=progState;
  body.innerHTML=`<div class="prog"><div class="t">${esc(p.title||'')}</div><div class="bar"><i style="width:${(p.frac||0)*100}%"></i></div><div class="s">${esc(p.sub||'')}</div>
   <button class="btn-ghost" id="btn-abort" type="button" style="align-self:flex-start">Annulla</button></div>`;
  $('btn-abort').onclick=()=>{ if(job) job.cancel=true; engine.stop(); helpers.forEach(h=>h.stop()); };
}
function setProg(p){ Object.assign(progState,p); if(view==='progress'){ const b=$('pbody'); const t=b.querySelector('.t'); if(!t) return renderProgress(b);
  t.textContent=progState.title; b.querySelector('.bar i').style.width=(progState.frac*100)+'%'; b.querySelector('.s').textContent=progState.sub; } }

async function startAnalysis(text){
  const err=$('new-err'); err.hidden=true;
  const pgn=cleanPgn(text||'');
  const g=new Chess();
  try{ if(!pgn) throw 0; g.loadPgn(pgn); if(!g.history().length) throw 0; }
  catch{ err.textContent='Non riesco a leggere il PGN. Controlla di aver copiato tutta la partita, mosse comprese.'; err.hidden=false; return; }
  const hist=g.history({verbose:true}); const fens=[hist[0].before,...hist.map(h=>h.after)];
  const D=DEPTHS[prefs.depth];
  job={cancel:false}; X=null; SEL=null; engine.halt();
  view='progress'; progState={title:'Preparo il motore…',frac:0,sub:''}; renderPanel();
  try{
    await openingsReady;
    await engine.load(prefs.engine,(f,got)=>setProg({title:'Scarico Stockfish 19 completo',frac:f,sub:`${(got/1048576).toFixed(0)} / 95 MB · solo la prima volta`}));
  }catch(e){
    if(prefs.engine==='full'){
      setProg({title:'Il motore completo non parte, uso Stockfish 19 Lite',frac:0,sub:String(e.message||e)});
      try{ await engine.load('lite'); }catch(e2){ return fail('Il motore non si avvia: '+(e2.message||e2)); }
    } else return fail('Il motore non si avvia: '+(e.message||e));
  }
  const kind=engine.kind, hc=navigator.hardwareConcurrency||4, mobile=matchMedia('(max-width:700px)').matches;
  const N = kind==='full' ? (((navigator.deviceMemory||8)>=8 && hc>=6)?2:1) : Math.max(1,Math.min(mobile?3:4, hc-1));
  setProg({title:'Avvio Stockfish 19…', frac:0, sub: N>1?`${N} motori in parallelo`:''});
  let pool=[engine];
  if(N>1){ try{ const extra=await Promise.all(Array.from({length:N-1},(_,k)=>{ helpers[k] ??= new Engine(); return helpers[k].load(kind,null,kind==='full'?64:16).then(()=>helpers[k]); })); pool=pool.concat(extra); }catch{} }
  for(const e of pool) e.send('ucinewgame'); await Promise.all(pool.map(e=>e.ready()));
  const n=fens.length, an=new Array(n).fill(null), pm=new Array(n).fill(null); const t0=performance.now();
  const ek=kind==='full'?'NNUE':'Lite';
  const cancelled=()=>{ if(job.cancel){ view=R?'review':'new'; renderPanel(); return true; } return false; };
  // 1) blocchi di posizioni consecutive, ognuno analizzato a ritroso (la hash porta le valutazioni dei finali verso l'apertura)
  const idx=[...Array(n).keys()].filter(i=>!new Chess(fens[i]).isGameOver());
  const CH=Math.max(4,Math.ceil(idx.length/(pool.length*3)));
  const chunks=[]; for(let s=0;s<idx.length;s+=CH) chunks.push(idx.slice(s,s+CH));
  chunks.reverse();
  let doneN=0; const total=idx.length||1;
  const tick=()=>{ const el=(performance.now()-t0)/1000, eta=doneN>pool.length?el/doneN*(total-doneN):0;
    setProg({title:`Analisi in corso · ${doneN}/${total}`, frac:doneN/total*0.8, sub:`Stockfish 19 ${ek}${pool.length>1?` · ${pool.length} motori in parallelo`:''} · profondità ${D.d}${eta?` · circa ${Math.ceil(eta)} s`:''}`}); };
  tick();
  await runPool(pool, chunks, async (e,ch)=>{ for(let k=ch.length-1;k>=0&&!job.cancel;k--){ const i=ch[k]; an[i]=await e.analyze(fens[i],D.d,D.t); doneN++; tick(); } });
  if(cancelled()) return;
  // 2) mossa giocata fuori dalle prime 3 linee: valutata nella stessa posizione con searchmoves
  const uciOf=h=>h.from+h.to+(h.promotion||'');
  async function playedEval(e, i, depth, time){
    const u=uciOf(hist[i]); const ls=an[i]||[];
    if(!ls.length || ls.some(l=>l.pv[0]===u)){ pm[i]=null; return; }
    const r=await e.search(fens[i], `go depth ${depth} movetime ${time} searchmoves ${u}`);
    pm[i] = r&&r[0] ? {u, s:r[0].s, d:r[0].d} : null;
  }
  const outside=hist.map((h,i)=>i).filter(i=>an[i]&&!an[i].some(l=>l.pv[0]===uciOf(hist[i])));
  let k2=0;
  await runPool(pool, outside, async (e,i)=>{ await playedEval(e,i,D.d,D.t); k2++;
    setProg({title:`Valuto le mosse giocate · ${k2}/${outside.length}`, frac:.8+.08*k2/outside.length, sub:'Stesso albero di ricerca della mossa migliore'}); });
  if(cancelled()) return;
  // 3) verifica più profonda dei momenti critici
  const pre=buildReview(pgn, an, {label:''}, pm);
  const crit=pre.moves.filter(m=>['brilliant','great','miss','mistake','blunder'].includes(m.cls)).map(m=>m.i-1);
  const VD=D.d+(D.d<18?2:4), VT=Math.round(D.t*2);
  let k3=0;
  await runPool(pool, crit, async (e,i)=>{
    an[i]=await e.analyze(fens[i], VD, VT);
    if(!new Chess(fens[i+1]).isGameOver()) an[i+1]=await e.analyze(fens[i+1], VD, VT);
    await playedEval(e, i, VD, VT); k3++;
    setProg({title:`Verifico i momenti critici · ${k3}/${crit.length}`, frac:.88+.12*k3/crit.length, sub:`Stockfish 19 ${ek} · profondità ${VD}`});
  });
  if(cancelled()) return;
  const label = `${engine.kind==='full'?'NNUE completo':'Lite'} · prof. ${D.d}${crit.length?` · ${crit.length} momenti verificati a ${VD}`:''}`;
  R=buildReview(pgn, an, {label}, pm);
  store.set('last',{pgn, an, pm, label});
  { const nm=v=>v&&v!=='?'?v:null; saveToLibrary({pgn,an,pm,label,when:Date.now(),white:nm(R.headers.White),black:nm(R.headers.Black),result:R.headers.Result,accW:R.acc.w,accB:R.acc.b}); }
  view='review'; ply=0; setTab('sum'); renderAll();
  function fail(msg){ view='new'; renderPanel(); const e=$('new-err'); if(e){e.textContent=msg;e.hidden=false;} }
}

/* ---- coach IA ---- */
let SAMPLE=null, TTS=null, DL=null;
const SPARK='<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.5l2 5.6 5.6 2-5.6 2L10 16.7l-2-5.6-5.6-2 5.6-2zM16 13l.9 2.1L19 16l-2.1.9L16 19l-.9-2.1L13 16l2.1-.9z"/></svg>';
(async()=>{ try{ const c=window.claude; if(!c?.use) return;
  const [s,t,d]=await Promise.all([c.use('sample'),c.use('tts'),c.use('downloads')]); SAMPLE=s; TTS=t; DL=d;
  if(view==='review') renderPanel(); }catch{} })();
function explainHTML(){
  if(!SAMPLE||!R||ply<1) return '';
  const e=R.exp?.[ply];
  const body = e ? `${e.q?`<div class="qa">Domanda: ${esc(e.q)}</div>`:''}<div class="xp-t${e.text?'':' wait'}" id="xp-text">${esc(e.text||'Il coach sta analizzando la posizione…')}</div>${e.err?`<div class="err">${esc(e.err)}</div>`:''}` : '';
  if(!e) return '';
  return `<div class="xp"><div class="xp-h">${SPARK} Coach</div>${body}
    <div class="ask"><input id="ask-in" type="text" placeholder="Fai una domanda su questa mossa…" autocomplete="off" enterkeyhint="send"><button type="button" class="cbtn g" data-act="ask">Chiedi</button></div>
    ${e&&e.done&&TTS?`<button type="button" class="btn-link" data-act="speak"><svg width="16" height="16" viewBox="0 0 20 20"><path fill="currentColor" d="M3 7.5h3.2L11 3.6v12.8l-4.8-3.9H3z"/><path d="M13.5 7a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>Ascolta</button>`:''}</div>`;
}
function coachPrompt(p,q){
  const m=R.moves[p-1], i=p-1, before=R.fens[i], after=R.fens[p], opp=m.color==='w'?'b':'w';
  const L=R.an[i]||[], A=R.an[p]||[];
  const evW=e=>e.mate===0?'matto':fmtEval(e);
  const played=R.hist.slice(0,p).map((h,k)=>(k%2===0?(Math.floor(k/2)+1)+'. ':'')+h.san).join(' ');
  const motif=motifText(p).replace(/<[^>]+>/g,'');
  return `Sei un allenatore di scacchi esperto, chiaro e incoraggiante. Rispondi in italiano.
Regole: usa SOLO i fatti del motore Stockfish 19 riportati qui sotto o quelli che ottieni con lo strumento "stockfish". Non inventare varianti, valutazioni o minacce: se vuoi citare una variante diversa, verificala prima con lo strumento. Cita le mosse in notazione algebrica standard (es. Nf3, Bxe5). Testo semplice, niente markdown, niente elenchi. ${q?'Rispondi alla domanda in massimo 6 frasi.':'Spiega in 3-4 frasi perché la mossa merita quel giudizio e qual era l’idea migliore, con il piano concreto.'}
Valutazioni: dal punto di vista del Bianco (+ = vantaggio Bianco, M = matto).

Partita fino a questa mossa: ${played}
Apertura: ${R.opening?R.opening[1]:'n.d.'}
Posizione PRIMA della mossa (FEN): ${before}
${new Chess(before).ascii()}
Mossa giocata: ${m.san} dal ${m.color==='w'?'Bianco':'Nero'} (mossa ${Math.ceil(p/2)})
Giudizio: ${CL[m.cls].n}. Probabilità di vittoria per chi muove: da ${m.wb.toFixed(0)}% a ${m.wa.toFixed(0)}%.
Valutazione prima: ${evW(R.evals[i])}, dopo: ${evW(R.evals[p])}
Migliori mosse secondo Stockfish nella posizione prima:
${L.map((l,k)=>`  ${k+1}) ${fmtEval(scoreWhite(l,m.color))}  ${pvToSan(before,l.pv,10)}`).join('\\n')||'  (nessuna)'}
Risposta migliore dell’avversario dopo ${m.san}: ${A[0]?`${fmtEval(scoreWhite(A[0],opp))}  ${pvToSan(after,A[0].pv,10)}`:'partita finita'}
${motif?'Motivo tattico rilevato: '+motif:''}
${q?`
Domanda del giocatore: ${q}`:''}`;
}
function stockfishTool(p){
  return {name:'stockfish',
    description:'Calcola con Stockfish 19 una posizione: parte dalla posizione PRIMA della mossa in esame, gioca le mosse indicate e restituisce valutazione (punto di vista del Bianco) e linea migliore.',
    inputSchema:{type:'object',properties:{mosse:{type:'string',description:'Mosse in notazione algebrica separate da spazi, a partire dalla posizione prima della mossa (es. "Nxe5 Qg5"). Vuoto per la posizione stessa.'}},required:['mosse']},
    async execute(input){
      const g=new Chess(R.fens[p-1]);
      for(const s of String(input.mosse||'').trim().split(/\s+/).filter(Boolean)){ try{ g.move(s.replace(/^\d+\.+/,'')); }catch{ throw new Error('Mossa illegale: '+s); } }
      if(g.isCheckmate()) return {risultato:'scacco matto'}; if(g.isGameOver()) return {risultato:'patta'};
      if(!(await ensureEngine())) throw new Error('motore non disponibile');
      const r=await engine.search(g.fen(),'go depth 16 movetime 3000');
      if(!r||!r.length) throw new Error('analisi interrotta');
      return {valutazione:fmtEval(scoreWhite(r[0],g.turn())), linea:pvToSan(g.fen(),r[0].pv,8), tocca_a:g.turn()==='w'?'Bianco':'Nero'};
    }};
}
async function askCoach(q){
  if(!SAMPLE||!R||ply<1) return;
  const p=ply, RR=R; R.exp ??= {}; const e=R.exp[p]={text:'',q:q||'',busy:true}; renderPanel();
  try{
    const res=await SAMPLE(coachPrompt(p,q),{modelTier:'default', cache:!q, tools:[stockfishTool(p)],
      onText:({text})=>{ e.text=text; if(R===RR&&ply===p&&!X){ const el=$('xp-text'); if(el){ el.textContent=text; el.classList.remove('wait'); } } }});
    e.text=res.text; e.done=true;
  }catch(err){
    e.err = err?.code==='rate_limited'?'Troppe richieste in poco tempo: riprova tra un minuto.' : err?.code==='not_granted'?'Il coach non è stato autorizzato su questa pagina.' : 'Il coach non ha risposto. Riprova.';
    if(err?.text) e.text=err.text; if(err?.code==='not_granted') SAMPLE=null;
  }
  e.busy=false; if(R===RR&&ply===p&&!X) renderPanel();
}
function toast(msg){ const d=document.createElement('div'); d.className='toast'; d.textContent=msg; document.body.appendChild(d); setTimeout(()=>d.remove(),1800); }

/* ---- PGN annotato ---- */
function annotatedPgn(){
  const NAG={brilliant:' $3',great:' $1',inaccuracy:' $6',mistake:' $2',miss:' $2',blunder:' $4'};
  const h=Object.assign({}, R.headers, {Annotator:'Stockfish 19'});
  let out=Object.entries(h).filter(([k,v])=>v!=null&&v!=='').map(([k,v])=>`[${k} "${String(v).replace(/"/g,"'")}"]`).join('\n')+'\n\n';
  const parts=[];
  R.moves.forEach((m,k)=>{
    const ev=R.evals[m.i]; const e = ev.mate!==undefined ? (ev.mate===0?'':`#${ev.mate}`) : (ev.cp/100).toFixed(2);
    let c=`[%eval ${e||'0'}] ${CL[m.cls].n}.`; if(m.bestSan && !['best','book','forced','brilliant'].includes(m.cls)) c+=` Migliore: ${m.bestSan}.`;
    if(m.cls==='book'&&m.bookName) c=`${m.bookName[1]}`;
    parts.push((m.color==='w'?`${Math.ceil(m.i/2)}. `:(k===0?`${Math.ceil(m.i/2)}... `:''))+m.san+(NAG[m.cls]||'')+` {${c}}`);
  });
  return out+parts.join(' ')+' '+(R.headers.Result||'*')+'\n';
}

/* ---- libreria delle revisioni ---- */
function saveToLibrary(entry){
  let lib=store.get('games')||[]; lib=lib.filter(g=>g.pgn!==entry.pgn); lib.unshift(entry); lib=lib.slice(0,25);
  for(let k=0;k<6;k++){ try{ localStorage.setItem('games',JSON.stringify(lib)); return; }catch{ lib.pop(); } }
}
function loadEntry(g){ R=buildReview(g.pgn,g.an,{label:g.label},g.pm); store.set('last',{pgn:g.pgn,an:g.an,pm:g.pm,label:g.label}); X=null; view='review'; ply=0; setTab('sum'); renderAll(); }

/* ---- temi scacchiera ---- */
const THEMES=[['#ebecd0','#739552'],['#f0d9b5','#b58863'],['#dee3e6','#8ca2ad'],['#e8e9e2','#8f9389'],['#f2e6d0','#c47f5a']];
function applyTheme(){ const [l,d]=THEMES[(prefs.theme||0)%THEMES.length]; document.documentElement.style.setProperty('--sq-light',l); document.documentElement.style.setProperty('--sq-dark',d); }
applyTheme();
$('c-theme').onclick=()=>{ prefs.theme=((prefs.theme||0)+1)%THEMES.length; store.set('prefs',prefs); applyTheme(); };

/* ---- suoni ---- */
let AC=null, soundOn = prefs.sound!==false;
function sound(mv){
  if(!soundOn||!mv) return;
  try{
    AC ??= new (window.AudioContext||window.webkitAudioContext)(); const t=AC.currentTime;
    const cap=!!mv.captured, chk=/[+#]/.test(mv.san), len=cap?.09:.055;
    const buf=AC.createBuffer(1,Math.floor(AC.sampleRate*len),AC.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,cap?3:6);
    const src=AC.createBufferSource(); src.buffer=buf; const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=cap?700:1300; f.Q.value=1.1;
    const g=AC.createGain(); g.gain.value=cap?1.6:1.1; src.connect(f).connect(g).connect(AC.destination); src.start(t);
    if(chk){ const o=AC.createOscillator(), og=AC.createGain(); o.type='triangle'; o.frequency.value=740; og.gain.setValueAtTime(.12,t+.03); og.gain.exponentialRampToValueAtTime(.001,t+.25); o.connect(og).connect(AC.destination); o.start(t+.03); o.stop(t+.27); }
  }catch{}
}
function renderSoundBtn(){ $('btn-sound').innerHTML = `<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M3 7.5h3.2L11 3.6v12.8l-4.8-3.9H3z"/>${soundOn?'<path d="M13.5 7a4 4 0 0 1 0 6M15.6 4.8a7 7 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>':'<path d="M13.5 7.5l5 5M18.5 7.5l-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'}</svg>`; $('btn-sound').setAttribute('aria-label', soundOn?'Disattiva suoni':'Attiva suoni'); }
$('btn-sound').onclick=()=>{ soundOn=!soundOn; prefs.sound=soundOn; store.set('prefs',prefs); renderSoundBtn(); };

/* ---- navigazione ---- */
function go(p, animate){
  if(!R) return;
  if(X){ X=null; engine.halt(); }
  SEL=null;
  p=Math.max(0,Math.min(R.moves.length,p));
  const anim = animate ?? (p===ply+1);
  ply=p; if(anim&&p>0) sound(R.hist[p-1]);
  renderBoard(anim); renderPanel(); updateControls(); boardIntoView();
}
function boardIntoView(){ if(!isMobile()) return; const c=$('mcoach').hidden?$('ptop'):$('mcoach'); const r=c.getBoundingClientRect(); if(r.top<0||r.top>innerHeight*0.4) scrollTo({top:Math.max(0,scrollY+r.top-8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }
function updateControls(){
  if(X){ $('c-first').disabled=$('c-prev').disabled=$('c-last').disabled=false; $('c-next').disabled=!X.live?.lines?.[0]?.pv?.[0]; return; }
  $('c-first').disabled=$('c-prev').disabled=!R||ply===0; $('c-next').disabled=$('c-last').disabled=!R||ply===R.moves.length;
}
function renderAll(){ buildSquares(); renderPlayers(); renderBoard(false); renderPanel(); updateControls(); }
function exitExplore(){ X=null; SEL=null; engine.halt(); renderBoard(false); renderPanel(); updateControls(); }
function undoX(){
  if(X.moves.length>1){ X.fens.pop(); X.moves.pop(); X.mode='free'; X.result=null; X.live=null; SEL=null; renderBoard(false); renderPanel(); updateControls(); startLive(); }
  else exitExplore();
}
function xNext(){ const u=X?.live?.lines?.[0]?.pv?.[0]; if(u) applyMove(u.slice(0,2),u.slice(2,4),u[4]); }
function nextKey(){ const m=R.moves.find(m=>m.i>ply&&KEY.has(m.cls)); if(m) go(m.i,false); }
function afterX(anim){ SEL=null; tab='rev'; document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==='rev'));
  renderBoard(anim); renderPanel(); updateControls(); boardIntoView(); if(X&&X.mode!=='retry') startLive(); }
function playUci(fen,uci){ return new Chess(fen).move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}); }
function act(a){
  if(!R) return;
  if(a==='best'||a==='solution'){
    const i = a==='best' ? ply-1 : X.target; const u=R.moves[i]?.bestUci || R.an[i]?.[0]?.pv?.[0]; if(!u) return;
    const mv=playUci(R.fens[i],u); engine.halt();
    X={base:i,fens:[R.fens[i],mv.after],moves:[mv],mode:'best',live:null,result:null,target:i}; sound(mv); afterX(true);
  } else if(a==='retry'){
    const i = X ? X.target : ply-1; engine.halt();
    X={base:i,fens:[R.fens[i]],moves:[],mode:'retry',live:null,result:null,target:i}; afterX(false);
  } else if(a==='hint'){ X.hint=(R.moves[X.target].bestUci||'').slice(0,2)||null; renderBoard(false); }
  else if(a==='exit'){ exitExplore(); }
  else if(a==='key'){ nextKey(); }
  else if(a==='new'){ view='new'; renderPanel(); try{ scrollTo(0,0); }catch{} }
  else if(a==='explain'){ askCoach(''); }
  else if(a==='ask'){ const v=$('ask-in')?.value.trim(); if(v) askCoach(v.slice(0,400)); }
  else if(a==='speak'){ const e=R.exp?.[ply]; if(TTS&&e?.text) TTS.speak(e.text.slice(0,2000)).catch(()=>{}); }
  else if(a==='copy-pgn'){ const txt=annotatedPgn();
    try{ navigator.clipboard.writeText(txt).then(()=>toast('PGN annotato copiato'),()=>showPaste(txt)); }catch{ showPaste(txt); } }
  else if(a==='dl-pgn'){ const nm=((R.headers.White||'bianco')+'-'+(R.headers.Black||'nero')).replace(/[^\w-]+/g,'_').slice(0,60)+'.pgn';
    DL?.save({filename:nm,data:annotatedPgn()}).then(()=>toast('File salvato'),e=>{ if(e?.code!=='declined') toast('Download non riuscito'); }); }
}
$('pbody').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });
$('mcoach').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });
$('mcoach').addEventListener('keydown',e=>{ if(e.target.id==='ask-in'&&e.key==='Enter'){ e.preventDefault(); act('ask'); } });
matchMedia('(max-width:900px)').addEventListener?.('change',()=>{ renderPanel(); drawGraph(); });
$('pbody').addEventListener('keydown',e=>{ if(e.target.id==='ask-in'&&e.key==='Enter'){ e.preventDefault(); act('ask'); } });
function showPaste(txt){ const s=document.querySelector('#pbody .section'); if(!s) return; const ta=document.createElement('textarea'); ta.className='pastebox'; ta.value=txt; ta.readOnly=true; s.appendChild(ta); ta.focus(); ta.select(); toast('Seleziona e copia il testo'); }

/* ---- mosse sulla scacchiera (clic o trascinamento) ---- */
const boardEl=$('board'); let drag=null, promoOpen=false;
function sqFromPoint(x,y){ const r=boardEl.getBoundingClientRect(); const cx=Math.floor((x-r.left)/r.width*8), cy=Math.floor((y-r.top)/r.height*8);
  if(cx<0||cx>7||cy<0||cy>7) return null; const f=flipped?7-cx:cx, rk=flipped?cy:7-cy; return FILES[f]+(rk+1); }
boardEl.addEventListener('pointerdown',e=>{
  if(!R||view!=='review'||promoOpen||e.button>0) return;
  const sq=sqFromPoint(e.clientX,e.clientY); if(!sq) return;
  if(X?.mode==='retry' && X.moves.length && X.result && !X.result.ok) return; // dopo un tentativo: usa Riprova
  const pos=new Chess(curFen());
  if(SEL && SEL.targets.has(sq)){ tryMove(SEL.from,sq,false); return; }
  const p=pos.get(sq);
  if(p && p.color===pos.turn() && !pos.isGameOver()){
    const ms=pos.moves({square:sq,verbose:true});
    SEL={from:sq,targets:new Set(ms.map(m=>m.to)),caps:new Set(ms.filter(m=>m.captured).map(m=>m.to))};
    renderBoard(false);
    const el=pieceEls[sq]; if(el){ drag={el,from:sq,id:e.pointerId,moved:false,sx:e.clientX,sy:e.clientY}; try{boardEl.setPointerCapture(e.pointerId);}catch{} }
    e.preventDefault();
  } else if(SEL){ SEL=null; renderBoard(false); }
});
boardEl.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id) return;
  if(!drag.moved && Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5) return;
  drag.moved=true; const r=boardEl.getBoundingClientRect(), s=r.width/8;
  drag.el.classList.add('drag'); drag.el.style.transform=`translate(${(e.clientX-r.left-s/2)/s*100}%,${(e.clientY-r.top-s/2)/s*100}%)`;
});
boardEl.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id) return; const d=drag; drag=null; if(!d.moved) return;
  const sq=sqFromPoint(e.clientX,e.clientY);
  if(sq && SEL && SEL.targets.has(sq)) tryMove(d.from,sq,true); else renderBoard(false);
});
boardEl.addEventListener('pointercancel',()=>{ if(drag){ drag=null; renderBoard(false); } });
function tryMove(from,to,dragged){
  const p=new Chess(curFen()).get(from);
  if(p?.type==='p' && (to[1]==='8'||to[1]==='1')){
    promoOpen=true; const o=document.createElement('div'); o.className='promo';
    o.innerHTML=['q','r','b','n'].map(k=>`<button type="button" data-t="${k}" style="background-image:url('${window.PIECES[p.color+k]}')" aria-label="${{q:'Donna',r:'Torre',b:'Alfiere',n:'Cavallo'}[k]}"></button>`).join('');
    boardEl.appendChild(o);
    o.addEventListener('pointerdown',ev=>ev.stopPropagation());
    o.onclick=ev=>{ const k=ev.target.dataset?.t; o.remove(); promoOpen=false; if(k) applyMove(from,to,k,dragged); else { SEL=null; renderBoard(false); } };
    return;
  }
  applyMove(from,to,undefined,dragged);
}
function applyMove(from,to,promotion,dragged){
  SEL=null;
  const fen=curFen(); let mv; try{ mv=new Chess(fen).move({from,to,promotion}); }catch{ renderBoard(false); return; }
  if(!X && R.hist[ply] && R.hist[ply].from===from && R.hist[ply].to===to && (R.hist[ply].promotion||'')===(promotion||'')){ go(ply+1,!dragged); return; }
  if(!X) X={base:ply,fens:[fen],moves:[],mode:'free',live:null,result:null,target:ply};
  X.hint=null; X.fens.push(mv.after); X.moves.push(mv); X.live=null;
  sound(mv);
  if(X.mode==='retry' && X.moves.length===1){ X.result={pending:true}; tab='rev'; renderBoard(!dragged); renderPanel(); updateControls(); judgeRetry(X); return; }
  if(X.mode!=='free'){ X.mode='free'; X.result=null; }
  afterX(!dragged);
}
async function judgeRetry(myX){
  const i=myX.target, m=R.moves[i], lines=R.an[i]||[], mv=myX.moves[0];
  const uci=mv.from+mv.to+(mv.promotion||''), played=R.hist[i]; const wb=winOf(lines[0].s);
  const done=(cls,ok,msg)=>{ if(X!==myX) return; X.result={cls,ok,msg}; renderBoard(false); renderPanel(); updateControls(); startLive(); };
  if(uci===played.from+played.to+(played.promotion||'')) return done(m.cls,false,'È la mossa giocata in partita. Prova un’altra mossa.');
  let wa=null;
  if(uci===lines[0].pv[0]) wa=wb; else { const ln=lines.find(l=>l.pv[0]===uci); if(ln) wa=winOf(ln.s); }
  if(wa===null){
    const p=new Chess(mv.after);
    if(p.isCheckmate()) wa=100; else if(p.isGameOver()) wa=50;
    else {
      const ok=await ensureEngine(s=>{ if(X===myX){ X.result={pending:true,msg:s}; renderPanel(); } });
      if(X!==myX) return; if(!ok) return done('good',false,'Il motore non è disponibile su questo dispositivo.');
      const res=await engine.search(mv.after,'go depth 18 movetime 5000');
      if(X!==myX||!res||!res.length) return;
      wa=100-winOf(res[0].s);
    }
  }
  const loss=Math.max(0,wb-wa);
  const cls = uci===lines[0].pv[0]?'best': loss<=2?'excellent': loss<=5?'good': loss<=10?'inaccuracy': loss<=20?'mistake':'blunder';
  const ok = cls==='best'||cls==='excellent';
  done(cls, ok, ok?'Ben fatto, hai trovato una mossa forte.':(loss<m.loss-2?'Meglio della mossa giocata, ma c’è di più. Riprova.':'Non è la mossa giusta. Riprova.'));
}

/* ---- analisi dal vivo durante l'esplorazione ---- */
let liveT=0;
async function startLive(){
  if(!X) return; const myX=X, fen=curFen();
  if(new Chess(fen).isGameOver()){ X.live={over:true}; renderLive(); renderEvalBar(); return; }
  if(!engine.w){
    X.live={loading:true}; renderLive();
    const ok=await ensureEngine(s=>{ if(X===myX&&curFen()===fen){ X.live={loading:true,msg:s}; renderLive(); } });
    if(!ok||X!==myX||curFen()!==fen) return;
  }
  X.live={depth:0,lines:[],fen}; renderLive();
  engine.search(fen,'go depth 24 movetime 30000',(d,lines)=>{
    if(X!==myX||curFen()!==fen) return; X.live={depth:d,lines,fen};
    const now=performance.now(); if(now-liveT>200){ liveT=now; renderLive(); liveVisuals(); }
  }).then(lines=>{ if(lines&&lines.length&&X===myX&&curFen()===fen){ X.live={depth:lines[0].d,lines,fen,done:true}; renderLive(); liveVisuals(); } });
}
function liveVisuals(){
  const top=X?.live?.lines?.[0];
  $('arrows').innerHTML = top?.pv?.[0] && (X.mode!=='retry'||(X.result&&!X.result.pending)) ? arrowSVG(top.pv[0].slice(0,2),top.pv[0].slice(2,4),'var(--arrow-live)') : '';
  renderEvalBar(); updateControls();
}

$('c-first').onclick=()=>go(0);
$('c-prev').onclick=()=>{ if(X) undoX(); else go(ply-1); };
$('c-next').onclick=()=>{ if(X) return xNext(); if(tab==='sum'&&ply===0) setTab('rev'); go(ply+1); };
$('c-last').onclick=()=>go(R.moves.length);
$('c-flip').onclick=()=>{flipped=!flipped;renderAll();};
$('btn-new').onclick=()=>{ if(view==='progress') return; if(X){X=null;engine.halt();} view='new'; renderPanel(); };
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{ if(X&&b.dataset.tab==='sum'){ X=null; engine.halt(); renderBoard(false); updateControls(); } setTab(b.dataset.tab); });
addEventListener('keydown',e=>{ if(view!=='review'||!R||/TEXTAREA|INPUT/.test(e.target.tagName)) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); if(X) return xNext(); if(tab==='sum') setTab('rev'); go(ply+1); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); if(X) undoX(); else go(ply-1); }
  else if(e.key==='Escape'&&X){ exitExplore(); }
  else if(e.key==='Home'){ go(0); } else if(e.key==='End'){ go(R.moves.length); }
  else if(e.key==='f'){ flipped=!flipped; renderAll(); } });
let rz; addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(drawGraph,80);});
renderSoundBtn();

/* ---- avvio: ultima partita analizzata, altrimenti l'esempio ---- */
(async()=>{
  renderAll();
  await openingsReady;
  const last=store.get('last');
  try{
    if(last&&last.pgn&&last.an) R=buildReview(last.pgn,last.an,{label:last.label},last.pm);
  }catch{R=null}
  if(!R){ const s=JSON.parse($('sample').textContent); R=buildReview(s.pgn,s.an,{label:'NNUE completo · prof. 22 · esempio',demo:true}); }
  view='review'; renderAll();
})();
