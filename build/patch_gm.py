p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

rep("import { BELTS, EXAM,","import { MASTER_GAMES, gameMoves, guessPoints, EVAL_BUCKETS, evalBucket, candidatesScore, reconstructScore, CAUSES, topCause, twinOf } from './src/train/gm.js';\nimport { BELTS, EXAM,")

# ---------- CSS ----------
rep(".answers{display:grid;",""".palette{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin-top:6px}
.palette button{aspect-ratio:1;border-radius:6px;background:#e8e6e3 center/80% no-repeat;border:2px solid transparent}
.palette button.on{border-color:#81b64c;background-color:#dfeccf}
.palette .erase{font-weight:900;color:#312e2b;font-size:14px}
.causes{display:flex;flex-wrap:wrap;gap:6px;margin-top:8px}
.causes button{background:#eeece9;color:#312e2b;border-radius:999px;padding:6px 10px;font-size:12.5px;font-weight:700}
.causes button.on{background:#312e2b;color:#fff}
.cbars{display:flex;flex-direction:column;gap:6px}
.cbars div{display:grid;grid-template-columns:1fr 40px;gap:8px;align-items:center;font-size:13px;color:var(--fg-2)}
.cbars i{display:block;height:8px;border-radius:4px;background:#e0503c;margin-top:3px}
.candlist{display:flex;gap:6px;flex-wrap:wrap;margin-top:6px}.candlist span{background:#eeece9;color:#312e2b;border-radius:6px;padding:4px 8px;font-weight:800;font-size:13px}
.candlist span.hit{background:#cfe6b8}
.answers{display:grid;""")

# ---------- scacchiera: ricostruzione ----------
rep("  for(const row of pos.board()) for(const p of row){ if(!p) continue;",
    "  const recallPlace = TRAIN_BOARD.has(view)&&T?.task==='recall'&&T.state==='place';\n  const plist = recallPlace ? Object.entries(T.placed).map(([square,pc])=>({square,color:pc[0],type:pc[1]})) : pos.board().flat().filter(Boolean);\n  for(const p of plist){")
rep("  if(pos.inCheck()){ const k=pos.board()","  if(TRAIN_BOARD.has(view)&&T?.task==='recall'&&T.res){ for(const s of T.res.missing) setHl(s,'rgba(224,80,60,.75)'); for(const s of T.res.wrong) if(!T.res.missing.includes(s)) setHl(s,'rgba(255,164,89,.8)'); }\n  if(!recallPlace && pos.inCheck()){ const k=pos.board()")

# ---------- input: ricostruzione, mosse candidate ----------
rep("    if(T?.task==='hawk'){ if(T.state==='tap'){","    if(T?.task==='recall'){ if(T.state==='place'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq){ if(!T.brush||T.placed[sq]===T.brush) delete T.placed[sq]; else T.placed[sq]=T.brush; renderBoard(false); } } return; }\n    if(T?.task==='hawk'){ if(T.state==='tap'){")
rep("function puzzleMove(from,to,promotion,dragged){","""function puzzleMove(from,to,promotion,dragged){
  if(T?.task==='cands' && T.state==='play'){
    const u=from+to+(promotion||''); if(!T.cands.includes(u)){ T.cands.push(u); try{ sound(new Chess(T.p.fen).move({from,to,promotion})); }catch{} }
    renderBoard(false); renderPanel(); if(T.cands.length>=3) compareCands(); return;
  }
  if(T?.task==='guess' && T.state==='play') return guessMove(from,to,promotion);""")
# modalità GM: dopo la prima risposta i pezzi spariscono
rep("  setTimeout(()=>{ if(T!==myT) return; const r=T.c.move(uciObj(p.moves[T.idx])); T.idx++; T.mark=null; T.state='play'; sound(r); renderBoard(true); renderPanel(); },500);",
    "  setTimeout(()=>{ if(T!==myT) return; const r=T.c.move(uciObj(p.moves[T.idx])); T.idx++; T.mark=null; T.state='play'; sound(r); if(T.gmMode) T.blindHidden=true; renderBoard(true); renderPanel(); },500);")

# ---------- obiettivi dei finali/partite: anche "non perdere" ----------
rep("  const ok = g.drill && ((g.drill.goal==='win'&&won)||(g.drill.goal==='draw'&&st.result==='1/2-1/2'));",
    "  const ok = g.drill && ((g.drill.goal==='win'&&won)||(g.drill.goal==='draw'&&st.result==='1/2-1/2')||(g.drill.goal==='hold'&&(won||st.result==='1/2-1/2')));")
rep("Obiettivo: ${P.drill.goal==='win'?'vinci':'pareggia'}","Obiettivo: ${({win:'vinci',draw:'pareggia',hold:'non perdere'})[P.drill.goal]}")

# ---------- errori: dati per rigiocare e per i gemelli ----------
rep("      out.push({fen:rv.fens[m.i-1], moves:[m.bestUci], accept:ls.filter(l=>wb-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, rating:0,",
    "      out.push({fen:rv.fens[m.i-1], moves:[m.bestUci], accept:ls.filter(l=>wb-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, rating:0, wb:m.wb, color:m.color,")

# ---------- revisione: "Perché hai sbagliato?" ----------
rep("cdesc(desc)+best+thr+explainHTML(), btns,","cdesc(desc)+best+thr+causeHTML(`${R.pgn.length}:${ply}`, bad && isMine(m.color))+explainHTML(), btns,")

# ---------- avvio dei nuovi esercizi ----------
rep("  if(type==='convert'){","""  if(type==='eval'){ const pool=(await loadCalcs()).map(x=>x.show).concat((await loadThreats()).map(x=>x.fen)); const f=pool[Math.floor(Math.random()*pool.length)];
    T={mode:'puzzle', task:'eval', p:{fen:f, moves:[], setup:false}, c:new Chess(f), state:'choice', ...extra}; flipped=false; enterTrain('puzzle');
    const myT=T; if(!(await ensureEngine())) return; const r=await engine.search(f,'go depth 14 movetime 2500'); if(T!==myT||!r?.length) return; T.ev=scoreWhite(r[0], new Chess(f).turn()); T.evLine=r[0].pv; renderPanel(); return; }
  if(type==='cands'){ const L=await loadMotifs(); const it=L[Math.floor(Math.random()*L.length)];
    T={mode:'puzzle', task:'cands', p:{fen:it.fen, moves:[], setup:false}, c:new Chess(it.fen), cands:[], state:'play', ...extra}; flipped=new Chess(it.fen).turn()==='b'; return enterTrain('puzzle'); }
  if(type==='recall'){ const pool=(await loadCalcs()).map(x=>x.show).concat((await loadThreats()).map(x=>x.fen)); const lvl=tstats().recallLvl||12;
    let f=null; for(let i=0;i<80&&!f;i++){ const c=pool[Math.floor(Math.random()*pool.length)]; const n=new Chess(c).board().flat().filter(Boolean).length; if(Math.abs(n-lvl)<=3) f=c; }
    f ??= pool[0];
    T={mode:'puzzle', task:'recall', p:{fen:f, moves:[], setup:false}, c:new Chess(f), placed:{}, brush:'wp', state:'memo', ...extra}; flipped=false; enterTrain('puzzle');
    const myT=T; T.memoEnd=performance.now()+7000; clearInterval(memoTimer);
    memoTimer=setInterval(()=>{ if(T!==myT){ clearInterval(memoTimer); return; } const left=T.memoEnd-performance.now(); const el=$('memo-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s'; if(left<=0){ clearInterval(memoTimer); T.state='place'; renderBoard(false); renderPanel(); } },100);
    return; }
  if(type==='convert'){""")
rep("async function startSmart(){","""function isMine(color){ const h=R?.headers||{}; const me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null; return !me||me===color; }
function causeHTML(key, show){
  if(!show) return '';
  const marked=(tstats().causeMarks||{})[key];
  return `<div class="cdesc" style="margin-top:8px"><b>Perché hai sbagliato?</b> Dirlo a te stesso aiuta a non ripeterlo.</div><div class="causes">${CAUSES.map(c=>`<button type="button" class="${marked===c.id?'on':''}" data-act="cause:${c.id}:${key}">${c.n}</button>`).join('')}</div>`;
}
function recordCause(id, key){
  const s=tstats(); s.causes={...(s.causes||{})}; s.causeMarks={...(s.causeMarks||{})};
  const prev=s.causeMarks[key]; if(prev) s.causes[prev]=Math.max(0,(s.causes[prev]||1)-1);
  s.causeMarks[key]=id; s.causes[id]=(s.causes[id]||0)+1; saveStats(s); toast('Annotato nel diario degli errori'); renderPanel();
}
function compareCands(){
  if(!T||T.task!=='cands') return; T.state='wait'; renderPanel(); const myT=T;
  (async()=>{ if(!(await ensureEngine())) return; const r=await engine.search(T.p.fen,'go depth 14 movetime 2500'); if(T!==myT||!r?.length) return;
    T.top=r.slice(0,3).map(l=>l.pv[0]); T.topLines=r.slice(0,3); const sc=candidatesScore(T.cands,T.top); T.sc=sc; T.state='solved'; T.failed=!sc.ok;
    T.arrowU=T.top[0]; T.arrowC='var(--arrow)'; recordResult(sc.ok); renderBoard(false); renderPanel(); })();
}
async function guessMove(from,to,promotion){
  const G=T.game, fen=T.c.fen(), mm=G.mv[G.i], u=from+to+(promotion||''), mu=mm.from+mm.to+(mm.promotion||'');
  let um; try{ um=new Chess(fen).move({from,to,promotion}); }catch{ return renderBoard(false); }
  T.state='wait'; T.mark={sq:to,cls:u===mu?'best':'good'}; renderPanel();
  let pts=3, loss=0;
  if(u!==mu){ if(await ensureEngine()){ const r=await engine.search(fen,`go depth 12 movetime 2000 searchmoves ${u} ${mu}`); const a=r?.find(l=>l.pv[0]===mu), b=r?.find(l=>l.pv[0]===u);
      if(a&&b){ const cp=x=>x.s.mate!==undefined?(x.s.mate>0?10000-x.s.mate:-10000-x.s.mate):x.s.cp; loss=Math.max(0,cp(a)-cp(b)); } else loss=200; } pts=guessPoints(false,loss); }
  G.score+=pts; G.max+=3; G.last={you:um.san, master:mm.san, pts, loss};
  const m1=T.c.move(mm); T.lastMv=m1; sound(m1); G.i++; T.mark={sq:m1.to,cls:pts===3?'best':pts>=2?'excellent':pts===1?'good':'inaccuracy'}; renderBoard(true); renderPanel();
  if(G.i>=G.mv.length){ T.state='solved'; const s=tstats(); s.masters={...(s.masters||{}),[G.id]:Math.max(s.masters?.[G.id]||0,Math.round(G.score/G.max*100))}; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); renderPanel(); return; }
  const myT=T; setTimeout(()=>{ if(T!==myT) return; const r=T.c.move(G.mv[G.i]); G.i++; T.lastMv=r; T.mark=null; sound(r); T.state= G.i>=G.mv.length?'solved':'play'; renderBoard(true); renderPanel(); }, 900);
}
function startMaster(id){
  const g=MASTER_GAMES.find(x=>x.id===id), mv=gameMoves(g); if(!mv) return;
  T={mode:'puzzle', task:'guess', p:{fen:new Chess().fen(), moves:[], setup:false}, c:new Chess(), game:{id, g, mv, i:0, score:0, max:0, side:g.side}, state:'play'};
  flipped=g.side==='b'; enterTrain('puzzle');
  if(g.side==='b'){ const r=T.c.move(mv[0]); T.game.i=1; T.lastMv=r; renderBoard(true); renderPanel(); }
}
function criticalMoments(){ const s=tstats(); return mistakePuzzles().filter(m=>!(s.replayed||{})[puzzleId(m)]); }
function startReplay(){
  const all=mistakePuzzles(); if(!all.length) return toast('Analizza una tua partita per trovare i momenti critici');
  const s=tstats(), list=criticalMoments(), m=(list.length?list:all)[0];
  s.replayed={...(s.replayed||{}),[puzzleId(m)]:1}; saveStats(s);
  const goal = (m.wb??50)>=70 ? 'win' : 'hold';
  startGame(undefined, {id:'replay', n:'Rigioca il momento critico', fen:m.fen, me:m.color, elo:Math.min(2400,Math.round(((s.rating||900)+300)/100)*100), goal, next:'train-gm:replay',
    tip:`${m.game}, mossa ${m.n}: in partita hai giocato ${m.played} (${CL[m.cls].n.toLowerCase()}). Ora gioca meglio da qui: ${goal==='win'?'eri in vantaggio, porta a casa la partita':'non perdere'}.`});
}
let WARM=null;
function nextWarm(){
  if(!WARM||WARM.i>=WARM.q.length){ WARM=null; toast('Riscaldamento finito: ricorda le tre domande prima di ogni mossa'); return trainAct('train-hub'); }
  const k=WARM.q[WARM.i++];
  if(k==='drill') return nextDrill().then(()=>{ if(T) T.warm=true; renderPanel(); });
  return startSkill(k,{warm:true});
}
async function startSmart(){""")

# twin + causa principale + modalità GM in Allenati ora
rep("  const drills=await loadDrills(), items=await allItems(), belt=BELTS[beltIndex(s)];",
    "  const drills=await loadDrills(), items=await allItems(), belt=BELTS[beltIndex(s)];\n  if(SESSION.twin?.left>0){ SESSION.twin.left--; SESSION.count++; const k=SESSION.twin.kind;\n    if(k==='threat') return startSkill('threat',{smart:'twin'});\n    const pool=items.filter(x=>x.kind===k&&!s.seen.includes(puzzleId(x))); if(pool.length) return startPuzzle(pool[Math.floor(Math.random()*pool.length)],'puzzle',{smart:'twin'}); }")
rep("    const sk=skillPlan(BELT_SKILLS[belt.id], cnt);","    const tc=topCause(s.causes); const sk=skillPlan(tc?[tc.skill,...BELT_SKILLS[belt.id]]:BELT_SKILLS[belt.id], cnt);")
rep("  startPuzzle(task.puzzle, task.kind==='mistake'?'mistakes':'puzzle', {smart:task.kind, blind:task.kind==='blind'});",
    "  startPuzzle(task.puzzle, task.kind==='mistake'?'mistakes':'puzzle', {smart:task.kind, blind:task.kind==='blind', gmMode:task.kind==='new'&&s.belt>=1&&(task.puzzle.moves||[]).length>=4});\n  if(task.kind==='mistake') SESSION.twin={kind:twinOf(task.puzzle.fen, task.puzzle.moves[0]), left:2};")

# ---------- azioni ----------
rep("  if(a==='train-next' && T?.loop)","""  if(a==='train-warmup'){ WARM={q:['drill','threat','hawk','drill','threat','exchange','drill','hawk','threat','drill'],i:0}; return nextWarm(); }
  if(a==='train-next' && T?.warm) return nextWarm();
  if(a==='train-masters'){ stopTrain(); T={sub:'masters'}; return enterTrain('train'); }
  if(a.startsWith('train-master:')) return startMaster(a.slice(13));
  if(a==='train-gm:replay') return startReplay();
  if(a==='train-causes'){ stopTrain(); T={sub:'causes'}; return enterTrain('train'); }
  if(a.startsWith('train-pick:')){ T.brush=a.slice(11); return renderPanel(); }
  if(a==='train-recall-done'){ if(T?.task!=='recall'||T.state!=='place') return; T.res=reconstructScore(T.p.fen,T.placed); T.state='solved'; T.failed=!T.res.ok;
    const s=tstats(); s.recallLvl=Math.max(6,Math.min(30,(s.recallLvl||12)+(T.res.ok?2:-2))); saveStats(s); recordResult(T.res.ok); renderBoard(false); renderPanel(); return; }
  if(a==='train-cands-go') return compareCands();
  if(a.startsWith('train-evalans:')){ if(T?.task!=='eval'||!T.ev||T.state!=='choice') return; const b=+a.slice(14), ok=b===evalBucket(T.ev); T.given=b; T.state='solved'; T.failed=!ok; T.near=Math.abs(b-evalBucket(T.ev))===1; recordResult(ok); return renderPanel(); }
  if(a==='train-next' && T?.loop)""")
rep("function act(a){","function act(a){\n  if(a.startsWith('cause:')){ const [,id,...k]=a.split(':'); return recordCause(id,k.join(':')); }")

# ---------- testi del coach ----------
rep("  if(T.task==='exchange'){","""  if(T.task==='eval'){
    const side=new Chess(T.p.fen).turn()==='w'?'il Bianco':'il Nero';
    if(T.state==='choice') return bubble(`<span class="t">Chi sta meglio? Tocca a ${side}</span>`, cdesc(T.ev?'Conta il materiale, guarda la sicurezza dei re e le minacce. Poi scegli.':'Stockfish sta valutando la posizione…')+(T.ev?`<div class="answers" style="grid-template-columns:repeat(5,1fr)">${EVAL_BUCKETS.map((n,i)=>`<button type="button" class="cbtn" data-act="train-evalans:${i}">${n.replace('Il ','').replace(' sta ',' ')}</button>`).join('')}</div>`:''));
    const b=evalBucket(T.ev); return bubble(`${icon(T.failed?(T.near?'inaccuracy':'mistake'):'best',24)}<span class="t">${T.failed?(T.near?'Quasi: ':'No: ')+EVAL_BUCKETS[b].toLowerCase():'Giusto: '+EVAL_BUCKETS[b].toLowerCase()}</span>`, cdesc(`Stockfish: ${fmtEval(T.ev)}. Linea migliore: ${fig(pvToSan(T.p.fen,T.evLine||[],6))}.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='cands'){
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero';
    const list=`<div class="candlist">${T.cands.map(u=>`<span class="${T.top?.includes(u)?'hit':''}">${fig(uciToSan(T.p.fen,u))}</span>`).join('')||'<span>nessuna ancora</span>'}</div>`;
    if(T.state==='play') return bubble(`<span class="t">Mosse candidate: tocca al ${side}</span>`, cdesc('Prima di scegliere, elenca 3 mosse da considerare (Kotov). Muovi i pezzi: ogni mossa viene annotata e la posizione torna com’era.')+list, T.cands.length?'<button type="button" class="cbtn g" data-act="train-cands-go">Confronta con Stockfish</button>':'');
    if(T.state==='wait') return bubble('<span class="t">Stockfish cerca le sue 3 mosse migliori…</span>', list);
    return bubble(`${icon(T.sc.bestFound?'best':T.sc.found?'good':'mistake',24)}<span class="t">${T.sc.bestFound?'Avevi considerato la mossa migliore':T.sc.found?`Ne hai trovate ${T.sc.found} su 3`:'Le migliori ti erano sfuggite'}</span>`, list+cdesc(`Stockfish: ${T.topLines.map((l,i)=>`${i+1}) ${fig(uciToSan(T.p.fen,l.pv[0]))} ${fmtEval(scoreWhite(l,new Chess(T.p.fen).turn()))}`).join(' · ')}. Guarda sempre scacchi, catture e minacce prima delle mosse tranquille.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='recall'){
    if(T.state==='memo') return bubble(`<span class="t">Memorizza la posizione: <span class="memo" id="memo-t">7 s</span></span>`, cdesc('Non i singoli pezzi: cerca i gruppi (arrocco, catene di pedoni, pezzi che lavorano insieme). È così che ricordano i maestri.'));
    const pcs=['wk','wq','wr','wb','wn','wp','bk','bq','br','bb','bn','bp'];
    if(T.state==='place') return bubble('<span class="t">Ricostruisci la posizione</span>', `<div class="palette">${pcs.map(k=>`<button type="button" class="${T.brush===k?'on':''}" data-act="train-pick:${k}" style="background-image:url('${window.PIECES[k]}')" aria-label="${k}"></button>`).join('')}<button type="button" class="erase ${T.brush===''?'on':''}" data-act="train-pick:" aria-label="Gomma">✕</button></div>`+cdesc(`Scegli un pezzo e tocca le case. Pezzi messi: ${Object.keys(T.placed).length}.`), '<button type="button" class="cbtn g" data-act="train-recall-done">Verifica</button>');
    const r=T.res; return bubble(`${icon(r.ok?'best':r.pct>=60?'good':'mistake',24)}<span class="t">${r.pct}%: ${r.correct} pezzi su ${r.total} al posto giusto</span>`, cdesc(`In rosso le case sbagliate o vuote, in arancione i pezzi messi in più. Prossima posizione: ${tstats().recallLvl||12} pezzi circa.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='guess'){
    const G=T.game, g=G.g, side=g.side==='w'?'Bianco':'Nero', pct=G.max?Math.round(G.score/G.max*100):0, last=G.last;
    const head=`${esc(g.white)} – ${esc(g.black)}, ${esc(g.place)} ${g.year}`;
    if(T.state==='solved') return bubble(`${icon(pct>=70?'brilliant':pct>=45?'great':'good',24)}<span class="t">Partita finita: ${G.score}/${G.max} punti (${pct}%)</span>`, cdesc(esc(g.lesson)), '<button type="button" class="cbtn g" data-act="train-masters">Altre partite</button>');
    return bubble(`<span class="t">${T.state==='wait'?'Il maestro risponde…':`Gioca come il ${side}: mossa ${Math.floor(G.i/2)+1}`}</span>`, cdesc(head)+(last?cdesc(`Tu: ${fig(last.you)} · maestro: ${fig(last.master)} · <b>+${last.pts}</b>${last.pts<3&&last.loss>0?` (−${(last.loss/100).toFixed(1)})`:''}`):'')+cdesc(`Punti: ${G.score}/${G.max}`));
  }
  if(T.task==='exchange'){""")
rep("  if(T.blindHidden) return bubble(`<span class=\"t\">A memoria: tocca al ${side}</span>`,","  if(T.blindHidden&&T.gmMode) return bubble(`<span class=\"t\">Modalità GM: finisci a memoria</span>`, cdesc('Hai visto la risposta: ora i pezzi sono nascosti. Calcola il resto della variante in testa.'), helpB);\n  if(T.blindHidden) return bubble(`<span class=\"t\">A memoria: tocca al ${side}</span>`,")
# esercizio gemello: annuncio
rep("  const tag = T.smart==='review' ?","  const tag = T.smart==='twin' ? '<b>Esercizio gemello:</b> lo stesso schema del tuo errore. ' : T.smart==='review' ?")

# ---------- hub: metodi dei grandi maestri ----------
rep("  if(T?.sub==='lessons'){","""  if(T?.sub==='masters'){
    body.innerHTML=`<div class="section"><div class="hint">Giochi dalla parte di chi vince: prima di ogni mossa del maestro, prova a indovinarla. Stockfish dà i punti: 3 se è la sua mossa, meno se la tua è peggiore.</div>${MASTER_GAMES.map(g=>`<button type="button" class="end-row" data-act="train-master:${g.id}"><span><b>${esc(g.white)} – ${esc(g.black)}</b><small>${esc(g.place)} ${g.year} · ${esc(g.lesson.slice(0,60))}…</small></span>${s.masters?.[g.id]!=null?`<span class="ok">${s.masters[g.id]}%</span>`:''}</button>`).join('')}<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  if(T?.sub==='causes'){
    const tot=Object.values(s.causes||{}).reduce((a,b)=>a+b,0)||1;
    body.innerHTML=`<div class="section"><div class="playhead"><b>Diario degli errori</b><span>Ogni volta che in revisione dici perché hai sbagliato, la causa finisce qui. Allenati ora dà più spazio all’abilità che corregge la causa più frequente.</span></div>
      <div class="cbars">${CAUSES.map(c=>{ const n=s.causes?.[c.id]||0; return `<div><span>${c.n}<i style="width:${Math.round(n/tot*100)}%"></i></span><b>${n}</b></div>`; }).join('')}</div>
      ${topCause(s.causes)?`<div class="hint">Causa principale: <b>${topCause(s.causes).n.toLowerCase()}</b>. Allenamento consigliato: ${({threat:'Cosa minaccia?',exchange:'Conta gli scambi',hawk:'Occhio di falco',calc:'Calcolo a mente',eval:'Valuta la posizione',cands:'Mosse candidate'})[topCause(s.causes).skill]}.</div>`:'<div class="hint">Ancora vuoto: apri una tua partita in Revisione e, sui tuoi errori, tocca il motivo.</div>'}
      <button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  if(T?.sub==='lessons'){""")
rep("    </div><div class=\"subh\">Palestra delle abilità</div>","""    </div><div class="subh">Metodi dei grandi maestri</div><div class="tcards">
    ${card('train-warmup',icon('great',28),'#3a4a22','Riscaldamento pre-partita','10 esercizi rapidi prima di una partita al circolo: minacce, pezzi in presa, fondamentali.')}
    ${card('train-gm:replay',icon('blunder',28),'#4d2622','Rigioca il momento critico',`Dvoretsky e Yusupov: torna alla posizione in cui hai sbagliato e rigiocala contro Stockfish. Da rigiocare: <b>${criticalMoments().length}</b>`,'',!mistakePuzzles().length)}
    ${card('train-masters',icon('brilliant',28),'#1d4f4c','Partite dei maestri','Indovina le mosse di Morphy, Anderssen, Réti e altri nelle partite immortali.')}
    ${card('train-skill:cands',icon('book',28),'#24394d','Mosse candidate','Kotov: elenca 3 mosse prima di decidere, poi confrontale con le 3 migliori di Stockfish.')}
    ${card('train-skill:eval',icon('excellent',28),'#2e4420','Valuta la posizione','Chi sta meglio e di quanto? Allena il giudizio, non solo la tattica.')}
    ${card('train-skill:recall',icon('best',28),'#3d3326','Ricostruisci la posizione','De Groot: guarda 7 secondi, poi rimetti i pezzi a memoria. È ciò che distingue i maestri.')}
    ${card('train-causes',icon('mistake',28),'#4a4020','Diario degli errori',topCause(s.causes)?`Causa principale: <b>${topCause(s.causes).n.toLowerCase()}</b>`:'Annota perché sbagli: l’allenamento si adatta alla tua causa principale.')}
    </div><div class="subh">Palestra delle abilità</div>""")
rep("const SKILL_NAMES={threat:'Minacce',exchange:'Scambi',hawk:'Occhio di falco',calc:'Calcolo',convert:'Conversione'};",
    "const SKILL_NAMES={threat:'Minacce',exchange:'Scambi',hawk:'Occhio di falco',calc:'Calcolo',convert:'Conversione',cands:'Candidate',eval:'Valutazione',recall:'Memoria'};")
open(p,'w').write(t); print('ok')
