p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)
def block(start,end,new):
    global t
    assert t.count(start)==1,start
    i=t.index(start); j=t.index(end,i); t=t[:i]+new+t[j:]

rep("  body.innerHTML=`<div class=\"section\">\n    ${R.meta.demo?","  body.innerHTML=`<div class=\"section\">\n    ${refineHTML()}\n    ${R.meta.demo?")
rep("  body.innerHTML=`<div class=\"section\">${isMobile()?'':coachHTML()}","  body.innerHTML=`<div class=\"section\">${refineHTML()}${isMobile()?'':coachHTML()}")

# runPool con annullamento per singola analisi
rep("""async function runPool(pool, tasks, fn){
  let next=0;
  await Promise.all(pool.map(async e=>{ while(next<tasks.length && !job?.cancel){ const t=tasks[next++]; await fn(e,t); } }));
}""","""async function runPool(pool, tasks, fn, stopped=()=>job?.cancel){
  let next=0;
  await Promise.all(pool.map(async e=>{ while(next<tasks.length && !stopped()){ const t=tasks[next++]; await fn(e,t); } }));
}
/** Motori dedicati all'analisi (il motore principale resta libero per l'analisi dal vivo e il coach). */
async function getPool(kind, onProg){
  const hc=navigator.hardwareConcurrency||4, mobile=matchMedia('(max-width:700px)').matches;
  const N = kind==='full' ? (((navigator.deviceMemory||8)>=8 && hc>=6)?2:1) : Math.max(1,Math.min(mobile?3:4, hc-1));
  await wasmUrl(kind, onProg);
  return Promise.all(Array.from({length:N},(_,k)=>{ helpers[k] ??= new Engine(); return helpers[k].load(kind,null,kind==='full'?64:16).then(()=>helpers[k]); }));
}""")

# pipeline: lettura rapida subito visibile, poi analisi profonda in sottofondo
block("  job={cancel:false}; X=null; SEL=null; engine.halt();","  function fail(msg){","""  if(job) job.cancel=true;
  const myJob = job = {cancel:false}; X=null; SEL=null; engine.halt(); helpers.forEach(h=>h.halt());
  const stopped=()=>myJob.cancel;
  view='progress'; progState={title:'Avvio Stockfish 19…',frac:0,sub:''}; renderPanel();
  await openingsReady;
  let pool;
  try{ pool=await getPool(prefs.engine,(f,got)=>setProg({title:'Scarico Stockfish 19 completo',frac:f,sub:`${(got/1048576).toFixed(0)} / 95 MB · solo la prima volta`})); }
  catch(e){
    if(prefs.engine!=='full') return fail('Il motore non si avvia: '+(e.message||e));
    setProg({title:'Il motore completo non parte, uso Stockfish 19 Lite',frac:0,sub:String(e.message||e)});
    try{ pool=await getPool('lite'); }catch(e2){ return fail('Il motore non si avvia: '+(e2.message||e2)); }
  }
  if(stopped()) return;
  const kind=pool[0].kind, ek=kind==='full'?'NNUE':'Lite';
  for(const e of pool) e.send('ucinewgame'); await Promise.all(pool.map(e=>e.ready()));
  const n=fens.length, an=new Array(n).fill(null), pm=new Array(n).fill(null);
  const idx=[...Array(n).keys()].filter(i=>!new Chess(fens[i]).isGameOver());
  const CH=Math.max(4,Math.ceil(idx.length/(pool.length*3)));
  const chunks=[]; for(let s=0;s<idx.length;s+=CH) chunks.push(idx.slice(s,s+CH));
  chunks.reverse();
  const total=idx.length||1;
  const backToView=()=>{ if(job===myJob||view==='progress'){ view=R?'review':'new'; renderPanel(); } };

  // 1) lettura rapida: in pochi secondi la revisione è già completa e navigabile
  let doneN=0; const t0=performance.now();
  await runPool(pool, chunks, async (e,ch)=>{ for(let k=ch.length-1;k>=0&&!stopped();k--){ const i=ch[k]; an[i]=await e.analyze(fens[i],Math.min(10,D.d),350); doneN++;
    setProg({title:`Prima lettura della partita · ${doneN}/${total}`, frac:doneN/total, sub:`Stockfish 19 ${ek}${pool.length>1?` · ${pool.length} motori in parallelo`:''}`}); } }, stopped);
  if(stopped()) return backToView();
  R=buildReview(pgn, an.map(a=>a&&a.slice()), {label:`${ek} · lettura rapida`, refining:true}, pm.slice());
  refineState={frac:0,text:'Analisi approfondita in corso: i giudizi si affinano da soli'};
  view='review'; ply=0; setTab('sum'); renderAll(); try{ scrollTo(0,0); }catch{}
  const quick=R;
  { const nm=v=>v&&v!=='?'?v:null; saveToLibrary({pgn,an,pm,label:R.meta.label,when:Date.now(),white:nm(R.headers.White),black:nm(R.headers.Black),result:R.headers.Result,accW:R.acc.w,accB:R.acc.b}); }
  const prog=(f,txt)=>{ refineState={frac:f,text:txt}; updateRefine(); };

  // 2) passata profonda a ritroso (la hash porta le valutazioni dei finali verso l'apertura)
  doneN=0;
  await runPool(pool, chunks, async (e,ch)=>{ for(let k=ch.length-1;k>=0&&!stopped();k--){ const i=ch[k]; const r=await e.analyze(fens[i],D.d,D.t); if(r&&r.length) an[i]=r; doneN++;
    prog(.75*doneN/total, `Analisi approfondita · profondità ${D.d} · ${Math.round(75*doneN/total)}%`); } }, stopped);
  if(stopped()) return;
  // 3) mossa giocata fuori dalle prime 3 linee: valutata nella stessa posizione con searchmoves
  const uciOf=h=>h.from+h.to+(h.promotion||'');
  async function playedEval(e, i, depth, time){
    const u=uciOf(hist[i]); const ls=an[i]||[];
    if(!ls.length || ls.some(l=>l.pv[0]===u)){ pm[i]=null; return; }
    const r=await e.search(fens[i], `go depth ${depth} movetime ${time} searchmoves ${u}`);
    pm[i] = r&&r[0] ? {u, s:r[0].s, d:r[0].d} : null;
  }
  const outside=hist.map((h,i)=>i).filter(i=>an[i]&&!an[i].some(l=>l.pv[0]===uciOf(hist[i])));
  let k2=0;
  await runPool(pool, outside, async (e,i)=>{ await playedEval(e,i,D.d,D.t); k2++; prog(.75+.1*k2/outside.length,'Valuto le mosse giocate'); }, stopped);
  if(stopped()) return;
  // 4) verifica più profonda dei momenti critici
  const pre=buildReview(pgn, an, {label:''}, pm);
  const crit=pre.moves.filter(m=>['brilliant','great','miss','mistake','blunder'].includes(m.cls)).map(m=>m.i-1);
  const VD=D.d+(D.d<18?2:4), VT=Math.round(D.t*2);
  let k3=0;
  await runPool(pool, crit, async (e,i)=>{
    const a=await e.analyze(fens[i], VD, VT); if(a&&a.length) an[i]=a;
    if(!new Chess(fens[i+1]).isGameOver()){ const b=await e.analyze(fens[i+1], VD, VT); if(b&&b.length) an[i+1]=b; }
    await playedEval(e, i, VD, VT); k3++; prog(.85+.15*k3/crit.length, `Verifico i momenti critici · ${k3}/${crit.length}`);
  }, stopped);
  if(stopped()) return;
  const label = `${kind==='full'?'NNUE completo':'Lite'} · prof. ${D.d}${crit.length?` · ${crit.length} momenti verificati a ${VD}`:''}`;
  const full=buildReview(pgn, an, {label}, pm);
  store.set('last',{pgn, an, pm, label});
  { const nm=v=>v&&v!=='?'?v:null; saveToLibrary({pgn,an,pm,label,when:Date.now(),white:nm(full.headers.White),black:nm(full.headers.Black),result:full.headers.Result,accW:full.acc.w,accB:full.acc.b}); }
  if(R!==quick) return; // nel frattempo è stata aperta un'altra partita
  full.exp=quick.exp; R=full;
  if(view==='review'){ if(!X) renderBoard(false); renderPanel(); renderPlayers(); toast('Analisi completa'); }
""")
# niente salvataggio doppio a fine funzione: il vecchio codice dopo 'function fail' resta com'è
rep("function loadEntry(g){ R=buildReview(","function loadEntry(g){ if(job) job.cancel=true; R=buildReview(")
# avvio: motore pronto in anticipo
rep("  view='review'; renderAll();\n})();\n</script>","""  view='review'; renderAll();
  // prepara Stockfish in sottofondo: quando tocchi "Analizza" è già pronto
  const pre=()=>{ const inApp=location.host==='app.sf19.local';
    if(prefs.engine==='lite' || inApp) getPool(prefs.engine).catch(()=>{});
    else idbGet('sf19-full-v1').then(b=>{ if(b) getPool('full').catch(()=>{}); }); };
  (window.requestIdleCallback||setTimeout)(pre, 1200);
})();
</script>""")
open(p,'w').write(t); print('ok part 2')
