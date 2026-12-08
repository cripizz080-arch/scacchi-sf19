p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

rep("import { judge, updateRating, pickPuzzle, solverColor, randomSquare, ENDGAMES, puzzleId } from './src/train/puzzles.js';",
    "import { judge, updateRating, pickPuzzle, solverColor, randomSquare, ENDGAMES, puzzleId } from './src/train/puzzles.js';\nimport { nextTask, schedule, successRate, weakThemes, nextBlindMs, mainTheme, TARGET_RATE } from './src/train/coach.js';")

# CSS
rep(".modes{display:grid;",""".smart{display:flex;flex-direction:column;gap:10px;background:linear-gradient(160deg,#3d5c2a,#2c3f22);border-radius:12px;padding:16px;border:2px solid var(--accent)}
.smart h3{margin:0;font-size:20px}.smart p{margin:0;color:#d9e6cc;font-size:14px;line-height:1.45}
.smart .btn-main{font-size:18px}
.prof{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.prof div{background:var(--panel-2);border-radius:8px;padding:10px 8px;text-align:center}
.prof b{display:block;font-size:20px;font-variant-numeric:tabular-nums}.prof span{font-size:11.5px;color:var(--fg-3);font-weight:700}
.prof .good{color:var(--accent-h)}.prof .warn{color:#f7c631}
.subh{font-size:12px;font-weight:800;color:var(--fg-3);text-transform:uppercase;letter-spacing:.06em;margin-top:4px}
.memo{font-variant-numeric:tabular-nums}
.modes{display:grid;""")

# stato
rep("function tstats(){ return Object.assign({rating:1200,played:0,solved:0,streak:0,best:0,rushBest:0,coordsBest:0,seen:[],ends:{}}, store.get('train')||{}); }",
    "function tstats(){ return Object.assign({rating:1200,played:0,solved:0,streak:0,best:0,rushBest:0,coordsBest:0,seen:[],ends:{},srs:{},recent:[],th:{},blindMs:8000}, store.get('train')||{}); }\nlet SESSION={count:0,lastTheme:null};\nconst dueCount=s=>Object.values(s.srs||{}).filter(e=>e.due<=Date.now()).length;")

# startPuzzle con opzioni (allenamento intelligente, visualizzazione)
rep("function startPuzzle(p, mode){\n  const keep = mode==='rush' ? {rush:T?.rush, rushSeen:T?.rushSeen} : mode==='mistakes' ? {list:T?.list, mi:T?.mi} : {};\n  T={...keep, mode, p, c:new Chess(p.fen), idx:0, state:'play', failed:false, usedHelp:false, mark:null, hintSq:null};",
    "function startPuzzle(p, mode, extra={}){\n  const keep = mode==='rush' ? {rush:T?.rush, rushSeen:T?.rushSeen} : mode==='mistakes' ? {list:T?.list, mi:T?.mi} : {};\n  clearInterval(memoTimer);\n  T={...keep, ...extra, mode, p, c:new Chess(p.fen), idx:0, state:'play', failed:false, usedHelp:false, mark:null, hintSq:null, blindHidden:false};")
rep("    setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(p.moves[0])); T.idx=1; T.state='play'; sound(mv); renderBoard(true); renderPanel(); },650); }",
    "    setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(p.moves[0])); T.idx=1; T.state='play'; sound(mv); renderBoard(true); renderPanel(); if(T.blind) startMemo(); },650); }\n  else if(T.blind) startMemo();")
rep("function recordResult(ok){\n  const s=tstats();\n  if(T.mode==='puzzle'){ const before=s.rating;",
    """let memoTimer=null;
function startMemo(){
  const myT=T, s=tstats(); T.state='memo'; T.memoMs=s.blindMs; T.memoEnd=performance.now()+s.blindMs; renderPanel();
  clearInterval(memoTimer);
  memoTimer=setInterval(()=>{ if(T!==myT){ clearInterval(memoTimer); return; }
    const left=T.memoEnd-performance.now(); const el=$('memo-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s';
    if(left<=0){ clearInterval(memoTimer); T.blindHidden=true; T.state='play'; renderBoard(false); renderPanel(); } },100);
}
function recordResult(ok){
  const s=tstats();
  const rated = T.mode==='puzzle' && (!T.smart || T.smart==='new' || T.smart==='blind');
  if(T.smart){
    const id=puzzleId(T.p), nx=schedule(s.srs[id], ok, Date.now());
    if(nx) s.srs[id]={...nx, ...(T.p.setup===false?{p:T.p}:{})}; else delete s.srs[id];
    T.srsInfo = T.smart==='review' || !ok ? (nx ? `Lo rivedrai tra ${Math.round((nx.due-Date.now())/864e5)} ${Math.round((nx.due-Date.now())/864e5)===1?'giorno':'giorni'}.` : 'Schema imparato: esce dai ripassi.') : '';
    if(T.smart==='blind') s.blindMs=nextBlindMs(s.blindMs, ok);
    if(!s.seen.includes(id)) s.seen.push(id);
  }
  if(rated||T.smart==='mistake'){ for(const th of (T.p.themes?.length?T.p.themes.filter(x=>!/^mateIn/.test(x)):[T.smart==='mistake'?'own':'altro'])){ const st=s.th[th]||{ok:0,n:0}; st.n++; if(ok) st.ok++; s.th[th]=st; } }
  if(rated){ s.recent=[...(s.recent||[]), ok?1:0].slice(-40); }
  if(T.mode==='puzzle' && rated){ const before=s.rating;""")
rep("    if(ok){ s.solved++; s.streak++; s.best=Math.max(s.best,s.streak); } else s.streak=0; s.seen.push(puzzleId(T.p)); }",
    "    if(ok){ s.solved++; s.streak++; s.best=Math.max(s.best,s.streak); } else s.streak=0; if(!s.seen.includes(puzzleId(T.p))) s.seen.push(puzzleId(T.p)); }")

# visualizzazione: pezzi nascosti, niente pallini
rep("  if(SEL){ setHl(SEL.from,'rgba(255,255,51,.55)');\n    for(const s of SEL.targets){",
    "  $('pieces').style.visibility = (TRAIN_BOARD.has(view)&&T?.blindHidden) ? 'hidden' : '';\n  if(SEL){ setHl(SEL.from,'rgba(255,255,51,.55)');\n    if(!(TRAIN_BOARD.has(view)&&T?.blindHidden)) for(const s of SEL.targets){")
# a errore o soluzione, i pezzi tornano visibili
rep("    sound(mv); T.state='wrong'; T.mark={sq:to,cls:'blunder'}; renderBoard(!dragged);",
    "    sound(mv); T.state='wrong'; T.blindHidden=false; T.mark={sq:to,cls:'blunder'}; renderBoard(!dragged);")
rep("    T.state='solved'; if(!T.failed) recordResult(!T.usedHelp); renderBoard(!dragged);",
    "    T.state='solved'; T.blindHidden=false; if(!T.failed) recordResult(!T.usedHelp); renderBoard(!dragged);")
rep("  T.usedHelp=true; T.state='shown'; T.hintSq=null; const myT=T;","  T.usedHelp=true; T.state='shown'; T.hintSq=null; T.blindHidden=false; clearInterval(memoTimer); const myT=T;")

# allenamento intelligente
rep("function trainAct(a){","""async function startSmart(){
  const list=await loadPuzzles(), s=tstats();
  const task=nextTask({now:Date.now(), srs:s.srs, puzzles:list, mistakes:mistakePuzzles(), seen:new Set(s.seen), rating:s.rating, recent:s.recent, th:s.th, lastTheme:SESSION.lastTheme, count:SESSION.count});
  if(!task){ T={mode:'puzzle',empty:true}; return enterTrain('puzzle'); }
  SESSION.count++; SESSION.lastTheme=mainTheme(task.puzzle);
  startPuzzle(task.puzzle, task.kind==='mistake'?'mistakes':'puzzle', {smart:task.kind, blind:task.kind==='blind'});
}
function trainAct(a){
  if(a==='train-smart') return startSmart();""")
rep("  if(a==='train-next') return T?.mode==='mistakes' ? nextMistake() : nextPuzzle();",
    "  if(a==='train-next') return T?.smart ? startSmart() : T?.mode==='mistakes' ? nextMistake() : nextPuzzle();")

# testi del coach
rep("  const nextB = `<button type=\"button\" class=\"cbtn g\" data-act=\"train-next\">${T.mode==='mistakes'?'Prossimo errore':'Prossimo puzzle'}</button>`;",
    "  const nextB = `<button type=\"button\" class=\"cbtn g\" data-act=\"train-next\">${T.smart?'Avanti':T.mode==='mistakes'?'Prossimo errore':'Prossimo puzzle'}</button>`;\n  const tag = T.smart==='review' ? '<b>Ripasso.</b> L’avevi sbagliato: ritrova la soluzione. ' : '';")
rep("  if(T.state==='wait') return bubble(`<span class=\"t\">${T.idx===0?'Guarda la mossa dell’avversario…':'Risposta dell’avversario…'}</span>`, intro);",
    """  if(T.state==='wait') return bubble(`<span class="t">${T.idx===0?'Guarda la mossa dell’avversario…':'Risposta dell’avversario…'}</span>`, intro);
  if(T.state==='memo') return bubble(`<span class="t">Memorizza la posizione: <span class="memo" id="memo-t">${Math.ceil(Math.max(0,T.memoEnd-performance.now())/1000)} s</span></span>`, cdesc(`Tra poco i pezzi spariranno: tocca al ${side}, risolvi a memoria. Calcola tutta la variante prima di muovere.`));""")
rep("    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · ')), T.mode==='rush'?'':nextB);",
    "    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · '))+(T.srsInfo?cdesc(T.srsInfo):''), T.mode==='rush'?'':nextB);")
rep("  return bubble(`<span class=\"t\">Tocca al ${side}: trova la mossa migliore</span>`, intro, helpB);",
    "  if(T.blindHidden) return bubble(`<span class=\"t\">A memoria: tocca al ${side}</span>`, cdesc('Tocca la casa di partenza e poi quella di arrivo. La scacchiera ti mostra solo le case.'), helpB);\n  return bubble(`<span class=\"t\">${T.smart==='blind'?'Visualizzazione':'Tocca al '+side+': trova la mossa migliore'}</span>`, cdesc(tag)+intro, helpB);")

# pannello: profilo nell'allenamento intelligente
rep("  else if(T?.mode==='puzzle') extra=`<div class=\"tstats\">",
    "  else if(T?.smart) extra=profileHTML();\n  else if(T?.mode==='puzzle') extra=`<div class=\"tstats\">")
rep("function renderTrainHub(body){","""function profileHTML(){
  const s=tstats(), r=successRate(s.recent), due=dueCount(s);
  const rc = r==null ? '' : r>=TARGET_RATE-0.05 && r<=TARGET_RATE+0.08 ? 'good' : 'warn';
  return `<div class="prof"><div><b>${s.rating}</b><span>Punteggio</span></div><div><b class="${rc}">${r==null?'–':Math.round(r*100)+'%'}</b><span>Riuscita (obiettivo 85%)</span></div><div><b>${due}</b><span>Ripassi da fare</span></div></div>`;
}
function renderTrainHub(body){""")
rep("  body.innerHTML=`<div class=\"section\"><div class=\"tcards\">\n    ${card('train-puzzle',",
"""  const weak=weakThemes(s.th).map(x=>({fork:'forchette',hanging:'pezzi indifesi',mate:'matti',check:'scacchi',long:'combinazioni lunghe',own:'i tuoi errori'}[x]||x));
  const due=dueCount(s), nmis=mistakePuzzles().filter(m=>!s.seen.includes(puzzleId(m))).length;
  const why = due ? `Prima ${due} ${due===1?'ripasso':'ripassi'} di puzzle che avevi sbagliato.` : nmis ? `Prima ${nmis===1?'un tuo errore':nmis+' tuoi errori'} dalle partite analizzate.` : 'Puzzle alla tua misura, con temi mescolati e qualche esercizio a memoria.';
  body.innerHTML=`<div class="section">
    <div class="smart"><h3>Allenati ora</h3><p>Ogni volta scelgo l’esercizio che ti fa crescere di più: ripassi al momento giusto, i tuoi errori, puzzle che risolvi circa 4 volte su 5${weak.length?', più spazio a '+weak.join(' e '):''}. ${why}</p>
      <button class="btn-main" type="button" data-act="train-smart">Inizia</button></div>
    ${profileHTML()}
    <div class="subh">Allenamenti liberi</div>
    <div class="tcards">
    ${card('train-puzzle',""")
rep("    ${card('train-puzzle',icon('brilliant',28),'#1d4f4c','Puzzle',`Tattiche create con Stockfish 19. Il tuo punteggio: <b>${s.rating}</b> · risolti ${s.solved}`,'main')}",
    "    ${card('train-puzzle',icon('brilliant',28),'#1d4f4c','Puzzle',`Tattiche create con Stockfish 19, una dopo l’altra. Risolti: <b>${s.solved}</b>`)}")
open(p,'w').write(t); print('ok')
