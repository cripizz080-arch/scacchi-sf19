import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)
rep("import { see, exchangeQuestion, hangingAll,", "import { see, materialDiff, exchangeQuestion, hangingAll,")
rep("/* ===== Pagine della piattaforma ===== */", r"""/* ===== Repertorio ===== */
function getReps(){ let r=store.get('rep2'); if(!r||!Array.isArray(r.list)){ r={list:[caroKann()]}; store.set('rep2', r); } return r; }
function saveReps(r){ store.set('rep2', r); }
const repCardId=(rid,path)=>`R:${rid}:${path.join('.')}`;
function repDue(s){
  const now=Date.now(), r=getReps(); let due=0, fresh=0;
  for(const x of r.list) for(const d of drillPositions(x.tree, x.color)){ const c=s.cards?.[repCardId(x.id,d.path)]; if(!c) fresh++; else if(c.due<=now) due++; }
  return {due, fresh, names:r.list.map(x=>`${x.name} (${x.color==='w'?'Bianco':'Nero'})`).join(', ')};
}
function repHTML(){
  const s=tstats(), r=getReps(), now=Date.now();
  return `<div class="pg"><div class="pg-h"><h1>Repertorio</h1><p>Le tue aperture come albero di varianti, con le idee spiegate. Studiale mossa per mossa, allenale a memoria contro le risposte dell’avversario e ripassale quando stai per dimenticarle.</p></div>
    ${r.list.map(x=>{ const ps=drillPositions(x.tree, x.color); const due=ps.filter(d=>{ const c=s.cards?.[repCardId(x.id,d.path)]; return c&&c.due<=now; }).length, fresh=ps.filter(d=>!s.cards?.[repCardId(x.id,d.path)]).length;
      return `<section class="cardx"><h2>${esc(x.name)} <span class="chip2">${x.color==='w'?'col Bianco':'col Nero'}</span></h2>
        <p>${repLeaves(x.tree).length} varianti · ${countNodes(x.tree)} mosse · ${ps.length} posizioni in cui tocca a te. ${due?`<b>${due} da ripassare</b>.`:''} ${fresh?`${fresh} mai allenate.`:''}</p>
        <div class="act"><button class="btn2" type="button" data-act="rep-drill:${x.id}">Allena</button><button class="btn2 alt" type="button" data-act="rep-study:${x.id}">Studia e modifica</button>${r.list.length>1&&x.id!=='caro-kann'?`<button class="btn2 alt" type="button" data-act="rep-del:${x.id}">Elimina</button>`:''}</div></section>`; }).join('')}
    <section class="cardx"><h2>Nuovo repertorio</h2><div class="tform"><label>Nome<input id="rep-name" type="text" placeholder="Per esempio: Italiana col Bianco"></label><label>Colore<select id="rep-col"><option value="w">Bianco</option><option value="b">Nero</option></select></label></div>
      <div class="act"><button class="btn2 alt" type="button" data-act="rep-new">Crea</button></div><small style="color:var(--fg-3)">Poi aprilo con “Studia e modifica” e gioca le mosse sulla scacchiera: ogni mossa nuova viene aggiunta e controllata da Stockfish.</small></section></div>`;
}
function repStudy(id, path=[]){
  flushPending(); const r=getReps(), x=r.list.find(z=>z.id===id); if(!x) return;
  T={mode:'puzzle', task:'rep', repStudy:{id, path}, p:{fen:repFenAt(path), moves:[], setup:false}, c:new Chess(repFenAt(path)), state:'play'};
  flipped=x.color==='b'; enterTrain('puzzle');
}
function repStudyGo(path){ T.repStudy.path=path; T.c=new Chess(repFenAt(path)); T.p.fen=T.c.fen(); T.lastMv=null; T.repCheck=null; const h=new Chess(); for(const u of path) T.lastMv=h.move(uciObj(u)); renderBoard(false); renderPanel(); }
async function repEngineCheck(){
  if(!T?.repStudy) return; const myT=T, fen=T.c.fen(); T.repCheck={wait:true}; renderPanel();
  if(!(await ensureEngine())){ T.repCheck={err:true}; return renderPanel(); }
  const r=await engine.search(fen,'go depth 16 movetime 3000'); if(T!==myT) return;
  const node=repNodeAt(getReps().list.find(z=>z.id===T.repStudy.id).tree, T.repStudy.path);
  const res=[]; for(const ch of node?.children||[]){ let l=r.find(x=>x.pv[0]===ch.uci); if(!l){ const r2=await engine.search(fen,`go depth 14 movetime 1500 searchmoves ${ch.uci}`); l=r2?.[0]; } if(T!==myT) return; if(l) res.push({san:ch.san, lb:lineLabel(l, r[0]), ev:fmtEval(scoreWhite(l,new Chess(fen).turn()))}); }
  T.repCheck={best:r[0]?{san:uciToSan(fen,r[0].pv[0]), ev:fmtEval(scoreWhite(r[0],new Chess(fen).turn()))}:null, res, depth:Math.max(...r.map(l=>l.d||0))}; renderPanel();
}
/* allenamento: si gioca la variante dall'inizio, l'app risponde con le mosse salvate dell'avversario */
function repSubtreeNeed(tree, color, path, s, rid){ const now=Date.now(); let n=0; for(const d of drillPositions(tree, color)){ if(d.path.length<path.length||path.some((u,i)=>d.path[i]!==u)) continue; const c=s.cards?.[repCardId(rid,d.path)]; if(!c||c.due<=now) n++; } return n; }
function repDrill(id, atPath=null, extra={}){
  flushPending(); const r=getReps(), x=r.list.find(z=>z.id===id)||r.list[0]; if(!x) return;
  T={mode:'puzzle', task:'rep', repDrill:{id:x.id, path:[], target:atPath, ok:0, n:0}, p:{fen:new Chess().fen(), moves:[], setup:false}, c:new Chess(), state:'play', ...extra};
  flipped=x.color==='b'; enterTrain('puzzle'); repDrillStep();
}
function repDrillStep(){
  const D=T.repDrill, x=getReps().list.find(z=>z.id===D.id), node=repNodeAt(x.tree, D.path);
  if(!node||!node.children.length){ T.state='done'; renderBoard(false); return renderPanel(); }
  if(T.c.turn()===x.color){ T.state='play'; T.t0=performance.now(); T.repWrong=null; return renderPanel(); }
  // l'avversario: verso la posizione da ripassare, altrimenti la variante meno allenata
  const s=tstats(); let ch;
  if(D.target&&D.target.length>D.path.length) ch=node.children.find(c=>c.uci===D.target[D.path.length]);
  ch ??= opponentReply(node, c=>1/(0.2+repSubtreeNeed(x.tree, x.color, [...D.path,c.uci], s, x.id)));
  T.state='wait'; renderPanel(); const myT=T;
  setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(ch.uci)); D.path.push(ch.uci); T.lastMv=mv; sound(mv); renderBoard(true); repDrillStep(); }, 450);
}
function repDrillMove(from,to,promotion){
  const D=T.repDrill, x=getReps().list.find(z=>z.id===D.id), u=from+to+(promotion||'');
  let mv; try{ mv=new Chess(T.c.fen()).move({from,to,promotion}); }catch{ return renderBoard(false); }
  const j=judgeRepMove(x.tree, D.path, u), cid=repCardId(x.id, D.path), s=tstats(), now=Date.now(), first=!T.repWrong;
  if(j.kind==='main'||j.kind==='alt'){
    if(first){ const prev=s.cards?.[cid]||newCard(cid,{rep:x.id}); s.cards={...(s.cards||{}), [cid]:srsReview(prev, 3, now, {ms:T.t0?Math.round(performance.now()-T.t0):undefined})}; D.ok++; }
    D.n+=first?1:0; s.repLog=[...(s.repLog||[]), {t:now, ok:first}].slice(-2000);
    s.model=applyResult(s.model,{task:'rep'},{score:first?1:0.3, d:900, now}); saveStats(s);
    const played=T.c.move({from,to,promotion}); D.path.push(j.node.uci===u?u:j.node.uci); T.lastMv=played; sound(played); T.repLast={san:played.san, note:j.node.note, alt:j.kind==='alt'?j.main.san:null};
    T.repWrong=null; renderBoard(true);
    if(D.target&&D.path.length>D.target.length&&T.sessItem){ T.state='done'; T.repSessDone=true; return renderPanel(); }
    return repDrillStep();
  }
  // fuori repertorio: si mostra la mossa giusta e la sua idea; Stockfish dice se la tua era comunque buona
  if(first){ const prev=s.cards?.[cid]||newCard(cid,{rep:x.id}); s.cards={...(s.cards||{}), [cid]:srsReview(prev, 1, now)}; D.n++; s.repLog=[...(s.repLog||[]), {t:now, ok:false}].slice(-2000); s.model=applyResult(s.model,{task:'rep'},{score:0, d:900, now}); saveStats(s); }
  T.repWrong={san:mv.san, uci:u, main:j.main}; T.arrowU=j.main.uci; T.arrowC='var(--arrow)'; renderBoard(false); renderPanel();
  const myT=T, fen=T.c.fen();
  (async()=>{ if(!(await ensureEngine())) return; const r=await engine.search(fen,'go depth 14 movetime 2000'); if(T!==myT||!r?.length) return; let l=r.find(z=>z.pv[0]===u); if(!l){ const r2=await engine.search(fen,`go depth 12 movetime 1500 searchmoves ${u}`); l=r2?.[0]; } if(T!==myT||!l) return;
    const d=winOf(r[0].s)-winOf(l.s); T.repWrong.engine=d<=3?'Stockfish la considera buona quanto la mossa del repertorio: puoi aggiungerla come alternativa.':`Stockfish la considera ${d<=8?'imprecisa':'un errore teorico'} (perde circa ${Math.round(d)}% di probabilità di vittoria).`; T.repWrong.addable=d<=3; renderPanel(); })();
}
function repHTMLCoach(){
  const r=getReps();
  if(T.repStudy){ const x=r.list.find(z=>z.id===T.repStudy.id), path=T.repStudy.path, node=repNodeAt(x.tree, path)||x.tree;
    const g=new Chess(), sans=path.map(u=>g.move(uciObj(u)).san);
    const kids=node.children.map((c,i)=>`<button type="button" class="cbtn ${i===0?'g':''}" data-act="rep-go:${c.uci}">${fig(c.san)}${i===0?'':' (alt.)'}</button>`).join('');
    const ck=T.repCheck;
    return bubble(`<span class="t">${esc(x.name)}${path.length?` · ${fig(lineSan(new Chess().fen(), path, 99).split(' ').slice(-2).join(' '))}`:''}</span>`,
      (node.note?cdesc(`<b>Idea:</b> ${esc(node.note)}`):cdesc(path.length?'Nessuna nota su questa mossa.':'Posizione iniziale. Tocca una mossa o giocala sulla scacchiera.'))
      +(kids?`<div class="answers" style="grid-template-columns:repeat(${Math.min(4,node.children.length)},1fr)">${kids}</div>`:cdesc('Fine della variante salvata: gioca una mossa sulla scacchiera per allungarla.'))
      +(ck?.wait?cdesc('Stockfish analizza…'):ck?.best?cdesc(`Stockfish (profondità ${ck.depth}): migliore ${fig(ck.best.san)} ${ck.best.ev}. ${ck.res.map(z=>`${fig(z.san)} ${z.ev} – ${z.lb[0].toLowerCase()}`).join('; ')}.`):''),
      `<button type="button" class="cbtn" data-act="rep-back" ${path.length?'':'disabled'}>Indietro</button><button type="button" class="cbtn" data-act="rep-check">Stockfish</button><button type="button" class="cbtn" data-act="rep-drill:${x.id}">Allena</button>`);
  }
  const D=T.repDrill, x=r.list.find(z=>z.id===D.id);
  if(T.state==='done') return bubble(`${icon(D.n&&D.ok===D.n?'best':'good',24)}<span class="t">${T.repSessDone?'Posizione ripassata':'Variante completata'}: ${D.ok}/${D.n} al primo colpo</span>`, cdesc(`Linea: ${fig(lineSan(new Chess().fen(), D.path, 30))}`), T.sessItem?'<button type="button" class="cbtn g" data-act="train-next">Avanti</button>':`<button type="button" class="cbtn g" data-act="rep-drill:${x.id}">Un’altra variante</button><button type="button" class="cbtn" data-nav-go="rep" data-act="nav-rep">Fine</button>`);
  if(T.repWrong){ const w=T.repWrong; return bubble(`${icon('mistake',24)}<span class="t">${fig(w.san)} non è nel tuo repertorio</span>`, cdesc(`La mossa del repertorio è <b>${fig(w.main.san)}</b>${w.main.note?`: ${esc(w.main.note)}`:'.'}`)+cdesc(w.engine||'Stockfish controlla la tua mossa…')+cdesc('Gioca la mossa giusta per continuare.'), w.addable?`<button type="button" class="cbtn" data-act="rep-addalt">Aggiungi la mia mossa come alternativa</button>`:''); }
  if(T.state==='wait') return bubble('<span class="t">L’avversario risponde…</span>', T.repLast?.note?cdesc(`<b>${fig(T.repLast.san)}:</b> ${esc(T.repLast.note)}`):'');
  return bubble(`<span class="t">${esc(x.name)}: tocca a te</span>`, (T.repLast?cdesc(`${T.repLast.alt?`Giusto, è una tua alternativa (la principale è ${fig(T.repLast.alt)}). `:''}${T.repLast.note?`<b>${fig(T.repLast.san)}:</b> ${esc(T.repLast.note)}`:''}`):cdesc('Gioca le mosse del tuo repertorio. L’app risponde con le varianti dell’avversario che hai salvato, preferendo quelle da ripassare.')));
}
/* ===== Pagine della piattaforma ===== */""")
# input sulla scacchiera
rep("function puzzleMove(from,to,promotion,dragged){\n", """function puzzleMove(from,to,promotion,dragged){
  if(T?.repDrill && T.state==='play') return repDrillMove(from,to,promotion);
  if(T?.repStudy){ const r=getReps(), x=r.list.find(z=>z.id===T.repStudy.id); let mv; try{ mv=new Chess(T.c.fen()).move({from,to,promotion}); }catch{ return renderBoard(false); }
    const u=mv.from+mv.to+(mv.promotion||''), node=repNodeAt(x.tree, T.repStudy.path);
    if(!node.children.some(c=>c.uci===u)){ const sans=[...T.repStudy.path, u].map((v,i,a)=>null); const g=new Chess(); const line=[...T.repStudy.path,u].map(v=>g.move(uciObj(v)).san); repAddLine(x.tree, line); saveReps(r); toast(`${mv.san} aggiunta al repertorio`); }
    sound(mv); repStudyGo([...T.repStudy.path, u]); repEngineCheck(); return; }
""")
rep("  if(T.task==='example'){", "  if(T.task==='rep') return repHTMLCoach();\n  if(T.task==='example'){")
# ripassi del repertorio dentro la sessione giornaliera
rep("async function startCard(c, extra){\n", "async function startCard(c, extra){\n  if(c.id?.startsWith('R:')){ const [,rid,p]=c.id.split(':'); repDrill(rid, p?p.split('.'):[], extra); return true; }\n")
rep("function act(a){\n", """function act(a){
  if(a==='nav-rep') return navTo('rep');
  if(a==='rep-drill') return repDrill(getReps().list[0]?.id);
  if(a.startsWith('rep-drill:')) return repDrill(a.slice(10));
  if(a.startsWith('rep-study:')) return repStudy(a.slice(10));
  if(a.startsWith('rep-go:')){ if(T?.repStudy) repStudyGo([...T.repStudy.path, a.slice(7)]); return; }
  if(a==='rep-back'){ if(T?.repStudy) repStudyGo(T.repStudy.path.slice(0,-1)); return; }
  if(a==='rep-check') return repEngineCheck();
  if(a==='rep-addalt'){ if(!T?.repWrong) return; const r=getReps(), x=r.list.find(z=>z.id===T.repDrill.id), g=new Chess(); const line=[...T.repDrill.path, T.repWrong.uci].map(v=>g.move(uciObj(v)).san); repAddLine(x.tree, line); saveReps(r); toast('Alternativa aggiunta al repertorio'); T.repWrong.addable=false; return renderPanel(); }
  if(a==='rep-new'){ const n=$('rep-name')?.value?.trim(), c=$('rep-col')?.value||'w'; if(!n) return toast('Dai un nome al repertorio'); const r=getReps(); const id='r'+Date.now().toString(36); r.list.push({id, name:n, color:c, tree:repEmpty()}); saveReps(r); return repStudy(id); }
  if(a.startsWith('rep-del:')){ const r=getReps(); r.list=r.list.filter(z=>z.id!==a.slice(8)); saveReps(r); return renderPanel(); }
""")
open(p,'w').write(s); print('ok')
