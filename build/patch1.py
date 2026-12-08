p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',a[:80])
    t=t.replace(a,b)
def block(start,end,new):
    global t
    i=t.index(start); j=t.index(end,i)
    assert t.count(start)==1,start
    t=t[:i]+new+t[j:]

# ---------- CSS ----------
rep(".pacc{margin-left:auto;",".pacc{")
rep(".boardcol{display:flex;flex-direction:column;gap:8px;min-width:0;max-width:calc(100vh - 80px);",".boardcol{display:flex;flex-direction:column;gap:8px;min-width:0;max-width:calc(100vh - 140px);min-width:min(100%,420px);")
rep("  --arrow:rgba(150,190,70,.85);","  --arrow:rgba(150,190,70,.85); --arrow-live:rgba(255,170,0,.85);")
rep("</style>","""
.pright{margin-left:auto;display:flex;gap:6px;align-items:center}
.pclock{font-variant-numeric:tabular-nums;font-weight:800;font-size:15px;background:#21201d;color:#8b8987;padding:4px 10px;border-radius:4px;min-width:64px;text-align:right}
.pclock.on{background:#fff;color:#312e2b}
.board{touch-action:none;cursor:pointer}
.sq .mk.dot{position:absolute;inset:37%;border-radius:50%;background:rgba(0,0,0,.16)}
.sq .mk.ring{position:absolute;inset:0;border-radius:50%;box-shadow:inset 0 0 0 calc(12.5cqi * .09) rgba(0,0,0,.16)}
.pc.drag{z-index:6;transition:none;cursor:grabbing}
.promo{position:absolute;inset:0;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;gap:3%;z-index:10;border-radius:3px}
.promo button{width:19%;aspect-ratio:1;background:#ebecd0 center/88% no-repeat;border-radius:50%;box-shadow:0 3px 0 rgba(0,0,0,.35)}
.promo button:hover{background-color:#fff}
.cbtns{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
.cbtn{flex:1;min-width:0;padding:9px 10px;border-radius:6px;font-weight:800;font-size:14px;background:#e8e6e3;color:#312e2b;display:flex;gap:6px;justify-content:center;align-items:center;box-shadow:0 3px 0 #c9c6c1;white-space:nowrap}
.cbtn:hover{background:#f3f2f0}
.cbtn.g{background:var(--accent);color:#fff;box-shadow:0 3px 0 var(--accent-d)}
.cbtn.g:hover{background:var(--accent-h)}
.mhead{display:flex;justify-content:space-between;align-items:center;gap:8px}
.fig{font-family:'Segoe UI Symbol','Noto Sans Symbols 2','DejaVu Sans',sans-serif;font-weight:400;margin-right:1px}
.ctab.ph .c svg{width:24px;height:24px;vertical-align:middle}
.ctab.ph .c small{display:block;font-size:11px;color:var(--fg-3);font-weight:700}
@media (max-width:900px){
  .controls{position:fixed;left:0;right:0;bottom:0;z-index:20;border-top:1px solid var(--line);
    padding:8px max(12px,env(safe-area-inset-right,0px)) calc(8px + env(safe-area-inset-bottom,0px)) max(12px,env(safe-area-inset-left,0px))}
  body{padding-bottom:calc(84px + env(safe-area-inset-bottom,0px))}
}
</style>""")

# header: sound button
rep("""<button class="btn-ghost" id="btn-new" type="button">+ Nuova partita</button>""",
"""<button class="btn-ghost" id="btn-sound" type="button" aria-label="Suoni"></button>
      <button class="btn-ghost" id="btn-new" type="button">+ Nuova partita</button>""")

# ---------- figurine ----------
rep("const VAL={p:1,n:3,b:3,r:5,q:9,k:0};","""const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const FIG={K:'\\u265A',Q:'\\u265B',R:'\\u265C',B:'\\u265D',N:'\\u265E'};
const fig=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[KQRBN]/g,c=>`<span class="fig">${FIG[c]}\\uFE0E</span>`);
const KEY=new Set(['brilliant','great','miss','mistake','blunder']);
function phaseOf(fen, plyIdx, book){
  let mat=0; for(const ch of fen.split(' ')[0]){ const v={q:9,r:5,b:3,n:3}[ch.toLowerCase()]; if(v) mat+=v; }
  if(mat<=26) return 'end'; if(book||plyIdx<=20) return 'open'; return 'mid';
}
const grade=a=>a==null?null:a>=90?'best':a>=80?'excellent':a>=70?'good':a>=60?'inaccuracy':a>=45?'mistake':'blunder';
function parseClk(s){ const p=s.split(':').map(Number); let sec=0; for(const x of p) sec=sec*60+x; return sec; }
function fmtClock(sec){ if(sec==null) return null; const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
  if(h) return `${h}:${String(m).padStart(2,'0')}:${String(Math.floor(s)).padStart(2,'0')}`;
  if(sec<20) return `${m}:${s.toFixed(1).padStart(4,'0')}`; return `${m}:${String(Math.floor(s)).padStart(2,'0')}`; }""")

# ---------- classificazione coerente (stessa ricerca MultiPV) ----------
rep("""    const loss=Math.max(0,wb-wa);
    const uci=mv.from+mv.to+(mv.promotion||'');
    const lines=an[i-1]||[];
    const bestUci=lines[0]?.pv?.[0];
    const isBest = uci===bestUci;""","""    const uci=mv.from+mv.to+(mv.promotion||'');
    const lines=an[i-1]||[];
    const bestUci=lines[0]?.pv?.[0];
    const isBest = uci===bestUci;
    // se la mossa giocata è fra le linee MultiPV, usa quel punteggio: stessa ricerca, niente rumore
    let waC=wa;
    if(isBest) waC=wb; else { const ln=lines.find(l=>l.pv?.[0]===uci); if(ln) waC=winOf(ln.s); }
    const loss=Math.max(0,wb-waC);""")
rep("if((isBest||loss<=1.5) && wa>=50 && isSacrifice(fens[i-1],mv)) cls='brilliant';","if((isBest||loss<=1.5) && waC>=50 && isSacrifice(fens[i-1],mv)) cls='brilliant';")
rep("if(wb - w2 >= 20 && w2 <= 60 && wb >= 40 && wa < 99) cls='great';","if(wb - w2 >= 20 && w2 <= 60 && wb >= 40 && waC < 99) cls='great';")
rep("""    moves.push({i, san:mv.san, color:c, from:mv.from, to:mv.to, cls, loss, wb, wa, bestUci,""","""    moves.push({i, san:mv.san, color:c, from:mv.from, to:mv.to, cls, loss, wb, wa:waC, bestUci, phase:phaseOf(fens[i-1],i,cls==='book'),""")
rep("""  return {pgn:pgnText, headers, fens, hist, an, evals, wins, moves, acc, counts, opening, meta};""","""  const phases={w:{},b:{}};
  for(const col of ['w','b']) for(const ph of ['open','mid','end']){ const a=moves.filter(m=>m.color===col&&m.phase===ph&&m.acc!=null); phases[col][ph]=a.length?a.reduce((s,m)=>s+m.acc,0)/a.length:null; }
  // orologi (%clk nei commenti del PGN di chess.com / lichess)
  const cm={}; try{ for(const c of g.getComments()) cm[c.fen]=c.comment; }catch{}
  const clocks=[null]; for(let i=1;i<=N;i++){ const k=cm[fens[i]]; const mm=k&&k.match(/%clk\\s+([\\d:.]+)/); clocks.push(mm?parseClk(mm[1]):null); }
  const tc=String(headers.TimeControl||'').split('+')[0]; const clockBase=/^\\d+$/.test(tc)?+tc:null;
  return {pgn:pgnText, headers, fens, hist, an, evals, wins, moves, acc, counts, opening, meta, phases, clocks, clockBase};""")

# ---------- profondità: niente tagli di tempo troppo stretti ----------
rep("const DEPTHS={fast:{d:14,t:1000,","const DEPTHS={fast:{d:14,t:2500,")
rep("std:{d:18,t:3000,","std:{d:18,t:7000,")
rep("deep:{d:22,t:8000,","deep:{d:22,t:18000,")
rep("max:{d:26,t:20000,","max:{d:26,t:45000,")

# ---------- motore: ricerche annullabili, MultiPV 3 ----------
block("  on(f){this.listeners.push(f)}","const engine=new Engine();","""  on(f){this.listeners.push(f)} off(f){this.listeners=this.listeners.filter(x=>x!==f)}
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
            const mp=+(l.match(/ multipv (\\d+)/)||[0,1])[1]; const sc=l.match(/ score (cp|mate) (-?\\d+)/); const d=+(l.match(/ depth (\\d+)/)||[0,0])[1];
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
""")
rep("  constructor(){this.w=null;this.kind=null;this.listeners=[];}","  constructor(){this.w=null;this.kind=null;this.listeners=[];this.tok=0;this.active=false;this.chain=Promise.resolve();}")
rep("this.send('setoption name MultiPV value 2');","this.send('setoption name MultiPV value 3');")
rep("const engine=new Engine();","""const engine=new Engine();
let engLoading=null;
function ensureEngine(onStatus){
  if(engine.w) return Promise.resolve(true);
  if(!engLoading) engLoading=(async()=>{
    try{ await engine.load(prefs.engine,(f)=>onStatus?.(`Scarico Stockfish 19 completo… ${Math.round(f*100)}%`)); }
    catch(e){ if(prefs.engine!=='full') return false; try{ await engine.load('lite'); }catch{ return false; } }
    return true;
  })().finally(()=>{engLoading=null;});
  return engLoading;
}""")

open(p,'w').write(t)
print('ok')
