p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',a[:80])
    t=t.replace(a,b)
def block(start,end,new):
    global t
    assert t.count(start)==1,start
    i=t.index(start); j=t.index(end,i)
    t=t[:i]+new+t[j:]

rep("let R=null, ply=0, flipped=false, tab='sum', view='review', job=null;",
    "let R=null, ply=0, flipped=false, tab='sum', view='review', job=null;\nlet X=null, SEL=null; // X = esplorazione (varianti, Riprova, Migliore)\nconst curFen=()=>X?X.fens[X.fens.length-1]:(R?R.fens[ply]:new Chess().fen());")

# ---------- scacchiera ----------
block("function renderBoard(animate){","function hexA(","""const pieceEls={};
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
""")
block("function drawArrow(a,b){","function renderEvalBar(){","""function arrowSVG(a,b,color){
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
""")
rep("""  let sw={cp:0}, w=50;
  if(R){ sw=R.evals[ply]; w=R.wins[ply]; }""","""  let sw={cp:0};
  const ce=currentEval(); if(ce) sw=ce; else if(X) return;""")

# ---------- giocatori con orologio ----------
block("function playerHTML(color){","function renderPlayers(){","""function clockAt(color){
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
""")

# ---------- pannello ----------
rep("  if(tab==='sum') renderSummary(body); else renderMoves(body);","  if(tab==='sum'&&!X) renderSummary(body); else renderMoves(body);\n  renderPlayers();")
block("function coachHTML(){","function coachFace(){","""function bubble(title, body, btns, ev){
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
  const showBest = m.bestSan && !['best','book','forced','brilliant'].includes(m.cls);
  const best = showBest ? `<div class="cbest">${icon('best',18)}<span><b>${fig(m.bestSan)}</b> era la mossa migliore</span></div>` : '';
  const bad = ['inaccuracy','mistake','miss','blunder'].includes(m.cls);
  const btns = (showBest?`<button type="button" class="cbtn" data-act="best">${icon('best',16)} Migliore</button>`:'')+(bad?`<button type="button" class="cbtn g" data-act="retry">↻ Riprova</button>`:'');
  return bubble(`${icon(m.cls,24)}<span class="t">${fig(m.san)} ${PHRASE[m.cls]}</span>`, cdesc(desc)+best, btns, `<span class="ceval ${whiteEv?'w':'b'}">${evTxt}</span>`);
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
""")
block("function linesHTML(){","function graphHTML(){","""function lineRow(l,fen){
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
""")
block("function mvBtn(m){","function renderSummary(body){","""function mvBtn(m){ const cur = X ? m.i===X.base : m.i===ply; return `<button type="button" class="mv${cur?' cur':''}" data-ply="${m.i}">${icon(m.cls,16,'ic')}<span>${fig(m.san)}</span></button>`; }
function renderMoves(body){
  const keyLeft = !X && R.moves.some(m=>m.i>ply && KEY.has(m.cls));
  const live = X && (X.mode!=='retry' || (X.result&&!X.result.pending));
  body.innerHTML=`<div class="section">${coachHTML()}${X?(live?`<div id="live" style="display:flex;flex-direction:column;gap:8px">${liveInner()}</div>`:''):linesHTML()}${graphHTML()}
    <div class="mhead"><span class="lbl">Mosse</span>${keyLeft?`<button class="btn-ghost" data-act="key" type="button">Prossimo momento chiave ›</button>`:''}</div>
    ${movesHTML()}<div class="engine-tag">Stockfish 19 · ${esc(R.meta.label)}</div></div>`;
  drawGraph();
  body.querySelectorAll('.mv').forEach(b=>b.onclick=()=>go(+b.dataset.ply));
  const cur=body.querySelector('.mv.cur'), pb=$('pbody');
  if(cur && pb.scrollHeight>pb.clientHeight+4){ const r=cur.getBoundingClientRect(), pr=pb.getBoundingClientRect();
    if(r.bottom>pr.bottom) pb.scrollTop+=r.bottom-pr.bottom+12; else if(r.top<pr.top) pb.scrollTop-=pr.top-r.top+12; }
}
""")
rep("""    <div class="ctab">${rows}</div>""","""    <div class="ctab">${rows}</div>
    <div class="lbl">Fasi della partita</div>
    <div class="ctab ph">${[['open','Apertura'],['mid','Mediogioco'],['end','Finale']].map(([k,n])=>{const a=R.phases.w[k],b=R.phases.b[k];
      const cell=v=>v==null?'<div class="c zero">–</div>':`<div class="c" title="${v.toFixed(1)}">${icon(grade(v),24)}<small>${v.toFixed(0)}</small></div>`;
      return cell(a)+`<div class="k"><span style="min-width:0;text-align:center">${n}</span></div>`+cell(b);}).join('')}</div>""")
rep("${R.opening?`<div>Apertura: <b>${esc(R.opening[1])}</b>","${R.opening?`<div>Teoria: <b>${esc(R.opening[1])}</b>")

# ---------- navigazione, interazione, Riprova, analisi live, suoni ----------
block("/* ---- navigazione ---- */","/* ---- avvio","""/* ---- suoni ---- */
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
  renderBoard(anim); renderPanel(); updateControls();
}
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
  renderBoard(anim); renderPanel(); updateControls(); if(X&&X.mode!=='retry') startLive(); }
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
}
$('pbody').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });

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

""")
# analisi: esci dall'esplorazione prima di partire
rep("  job={cancel:false};\n","  job={cancel:false}; X=null; SEL=null; engine.halt();\n")
# pvToSan con figurine gestite da fig(): niente cambi
open(p,'w').write(t)
print('ok')
