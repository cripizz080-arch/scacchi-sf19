p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

rep("import { safetyCheck } from './src/train/safety.js';",
    "import { safetyCheck } from './src/train/safety.js';\nimport { BELTS, EXAM, DAILY_GOAL, beltIndex, beltProgress, examSet, finishExam, recordDay, todayCount, streak, history, ladderLevel, ladderWin } from './src/train/path.js';")

# ---------- CSS ----------
rep(".warnbox{position:absolute;",""".beltcard{display:flex;flex-direction:column;gap:10px;background:var(--panel-2);border-radius:12px;padding:14px;border-left:6px solid var(--bc,#fff)}
.beltcard .bh{display:flex;align-items:center;gap:10px}.beltcard .bh b{font-size:18px}
.beltdot{width:22px;height:22px;border-radius:50%;background:var(--bc);box-shadow:inset 0 0 0 2px rgba(0,0,0,.25);flex:none}
.beltcard p{margin:0;color:var(--fg-2);font-size:13.5px;line-height:1.45}
.pbar{height:10px;border-radius:5px;background:var(--panel-3);overflow:hidden}.pbar i{display:block;height:100%;background:var(--bc,var(--accent));border-radius:5px}
.belts{display:flex;gap:6px;flex-wrap:wrap}.belts span{width:28px;height:10px;border-radius:5px;background:var(--bc);opacity:.3}.belts span.on{opacity:1;box-shadow:0 0 0 2px #fff}.belts span.done{opacity:.85}
.daily{display:grid;grid-template-columns:auto 1fr;gap:12px;align-items:center;background:var(--panel-2);border-radius:12px;padding:12px 14px}
.daily b{font-size:15px}.daily small{display:block;color:var(--fg-3);font-size:12.5px}
.growth{background:var(--panel-2);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:6px}
.growth svg{width:100%;height:70px;display:block}
.ladder{display:flex;flex-direction:column;gap:8px;background:linear-gradient(160deg,#24394d,#1f2b38);border:2px solid #5c8bb0;border-radius:12px;padding:14px}
.ladder b{font-size:17px}.ladder p{margin:0;color:#cfdbe6;font-size:13.5px}
.examhud{display:flex;justify-content:space-between;font-weight:800;font-variant-numeric:tabular-nums}
.warnbox{position:absolute;""")

# ---------- dati ----------
rep("let PUZ=null, DRILLS=null, tTimer=null;","let PUZ=null, DRILLS=null, MOTIFS=null, tTimer=null, EXAMST=null, examTimer=null;\nasync function loadMotifs(){ if(MOTIFS) return MOTIFS; try{ const r=await fetch('motifs.json'); MOTIFS=r.ok?await r.json():[]; }catch{ MOTIFS=[]; } return MOTIFS; }\nconst KIND_THEME={free:'hanging',save:'defend'}; const kindTheme=p=>KIND_THEME[p.kind]||p.kind;\nasync function allItems(){ const [d,m]=await Promise.all([loadDrills(),loadMotifs()]); return [...d,...m]; }")
rep("const DRILL_T={mate1:'Matto in 1: trova lo scacco matto',","const DRILL_T={fork:'Trova la forchetta',pin:'Trova l’inchiodatura',skewer:'Trova l’infilata',discovered:'Trova l’attacco di scoperta',doubleCheck:'Trova lo scacco doppio',mate2:'Matto in 2: trova la prima mossa',backrank:'Matto sulla traversa',mate1:'Matto in 1: trova lo scacco matto',")
rep("const DRILL_OK={mate1:","const DRILL_OK={fork:'Forchetta! Cerca i pezzi avversari non protetti o il re: un solo pezzo può attaccarne due.',pin:'Inchiodato! Un pezzo davanti al re o alla donna non può scappare: attaccalo ancora.',skewer:'Infilata! Attacca il pezzo grosso: quando si sposta, prendi quello dietro.',discovered:'Scoperta! Muovi il pezzo che ne copre un altro: due minacce in una mossa.',doubleCheck:'Scacco doppio! Contro due scacchi si può solo muovere il re.',mate2:'Matto! Quando ogni risposta è obbligata, calcola fino in fondo.',backrank:'Matto sulla traversa: il re chiuso dietro i suoi pedoni è indifeso.',mate1:")
rep("function tstats(){ return Object.assign({rating:1200,played:0,solved:0,streak:0,best:0,rushBest:0,coordsBest:0,seen:[],ends:{},srs:{},recent:[],th:{},blindMs:8000}, store.get('train')||{}); }",
    "function tstats(){ return Object.assign({rating:1200,played:0,solved:0,streak:0,best:0,rushBest:0,coordsBest:0,seen:[],ends:{},srs:{},recent:[],th:{},blindMs:8000,belt:0,beltBase:{},days:{},blindOk:0,ladderBest:0,exams:[]}, store.get('train')||{}); }")

# ---------- registrazione: temi per tipo di esercizio, giorno, visualizzazione ----------
rep("  if(rated||T.smart==='mistake'){ for(const th of (T.p.themes?.length?T.p.themes.filter(x=>!/^mateIn/.test(x)):[T.smart==='mistake'?'own':'altro'])){",
    "  if(rated||T.smart==='mistake'||T.p.kind){ for(const th of (T.p.kind?[kindTheme(T.p)]:T.p.themes?.length?T.p.themes.filter(x=>!/^mateIn/.test(x)):[T.smart==='mistake'?'own':'altro'])){")
rep("    if(T.smart==='blind') s.blindMs=nextBlindMs(s.blindMs, ok);","    if(T.smart==='blind'){ s.blindMs=nextBlindMs(s.blindMs, ok); if(ok) s.blindOk=(s.blindOk||0)+1; }")
rep("  if(T.mode==='rush' && ok) T.rush.score++;\n  saveStats(s);\n}","  if(T.mode==='rush' && ok) T.rush.score++;\n  Object.assign(s, recordDay(s, Date.now(), s.rating));\n  saveStats(s);\n}")

# ---------- allenati ora: temi della cintura ----------
rep("  const drills=await loadDrills();\n  const task=nextTask({now:Date.now(), srs:s.srs, puzzles:list, drills,",
    "  const drills=await loadDrills(), items=await allItems(), belt=BELTS[beltIndex(s)];\n  const focus=items.filter(p=>belt.themes.includes(kindTheme(p)));\n  const task=nextTask({now:Date.now(), srs:s.srs, puzzles:list, drills, focus,")
rep("  SESSION.count++; SESSION.lastTheme=mainTheme(task.puzzle);",
    "  if(belt.blind && task.kind==='new' && SESSION.count%2===0) task.kind='blind';\n  SESSION.count++; SESSION.lastTheme=mainTheme(task.puzzle);")

# ---------- esame di cintura ----------
rep("function trainAct(a){\n  if(a==='train-smart') return startSmart();","""async function startExam(){
  const s=tstats(), belt=BELTS[beltIndex(s)];
  const items = belt.themes.length ? await allItems() : await loadPuzzles();
  const set=examSet(items.map(p=>({...p, id:p.id||puzzleId(p)})), belt, new Set(s.seen));
  if(set.length<EXAM.n) return toast('Esercizi insufficienti per l’esame');
  EXAMST={set, i:0, errors:0, belt}; nextExam();
}
function nextExam(){
  clearInterval(examTimer);
  const E_=EXAMST; if(!E_) return;
  if(E_.errors>EXAM.maxErr || E_.i>=E_.set.length) return endExam();
  startPuzzle(E_.set[E_.i++], 'puzzle', {exam:true});
  const myT=T; T.examEnd=null;
  examTimer=setInterval(()=>{ if(T!==myT){ clearInterval(examTimer); return; }
    if(T.state==='play'&&!T.examEnd){ T.examEnd=performance.now()+EXAM.sec*1000; }
    if(!T.examEnd) return;
    const left=T.examEnd-performance.now(); const el=$('exam-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s';
    if(left<=0 && T.state==='play'){ clearInterval(examTimer); E_.errors++; T.state='wrong'; T.timeout=true; renderPanel(); setTimeout(()=>{ if(T===myT) nextExam(); },900); } },200);
}
function endExam(){
  clearInterval(examTimer);
  const E_=EXAMST; const r=finishExam(tstats(), E_.errors); saveStats(r.s);
  E_.done=true; E_.passed=r.passed; E_.next=BELTS[beltIndex(r.s)];
  soundTone(r.passed?[523,659,784,1047,1319]:[523,440,349]);
  T={mode:'puzzle', examResult:true}; enterTrain('puzzle');
}
function trainAct(a){
  if(a==='train-smart') return startSmart();
  if(a==='train-exam') return startExam();
  if(a==='train-belt-up'){ const r=finishExam(tstats(),0); saveStats(r.s); soundTone([523,659,784,1047,1319]); toast(r.s.belt>=BELTS.length-1?'Cintura nera!':'Nuova cintura!'); return renderPanel(); }""")
rep("  if(a==='train-hub'){ stopTrain(); T=null; flipped=false; return enterTrain('train'); }",
    "  if(a==='train-hub'){ stopTrain(); clearInterval(examTimer); EXAMST=null; T=null; flipped=false; return enterTrain('train'); }")
# esame: niente seconda possibilità, si passa al prossimo
rep("    if(T.mode==='rush'){ T.rush.lives--; renderPanel(); const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },750); return; }",
    "    if(T.mode==='rush'){ T.rush.lives--; renderPanel(); const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },750); return; }\n    if(T.exam){ EXAMST.errors++; clearInterval(examTimer); renderPanel(); const myT=T; setTimeout(()=>{ if(T===myT) nextExam(); },900); return; }")
rep("    if(T.mode==='rush'){ const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },500); }",
    "    if(T.mode==='rush'){ const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },500); }\n    if(T.exam){ clearInterval(examTimer); const myT=T; setTimeout(()=>{ if(T===myT) nextExam(); },500); }")
# l'esame non tocca il punteggio dei puzzle: niente recordResult, ma conta per il giorno
rep("function recordResult(ok){\n  const s=tstats();","function recordResult(ok){\n  const s=tstats();\n  if(T.exam){ Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); return; }")

# ---------- testi del coach in esame ----------
rep("  if(T.rush?.over){","""  if(T.examResult){ const E_=EXAMST||{}; return E_.passed
      ? bubble(`${icon('brilliant',24)}<span class="t">${E_.next.n} conquistata!</span>`, cdesc(`Errori: ${E_.errors} su ${EXAM.n}. Ora si allena: ${E_.next.focus.toLowerCase()}.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>')
      : bubble(`${icon('mistake',24)}<span class="t">Esame non superato</span>`, cdesc(`Errori: ${E_.errors} (massimo ${EXAM.maxErr}). Allenati ancora sui temi della cintura e riprova quando vuoi.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>'); }
  if(T.exam){ const E_=EXAMST; const hud=`<div class="examhud"><span>Esame · ${E_.i}/${EXAM.n}</span><span>Errori ${E_.errors}/${EXAM.maxErr}</span><span id="exam-t">${EXAM.sec} s</span></div>`;
    const side0 = solverColor(T.p)==='w'?'Bianco':'Nero';
    if(T.state==='wrong') return bubble(`${icon('blunder',24)}<span class="t">${T.timeout?'Tempo scaduto':'Sbagliato'}</span>`, hud);
    if(T.state==='solved') return bubble(`${icon('best',24)}<span class="t">Giusto</span>`, hud);
    if(T.state==='wait') return bubble('<span class="t">Guarda la mossa dell’avversario…</span>', hud);
    return bubble(`<span class="t">Tocca al ${side0}: trova la mossa migliore</span>`, hud); }
  if(T.rush?.over){""")

# ---------- hub: percorso, giornata, crescita ----------
rep("  body.innerHTML=`<div class=\"section\">\n    ${!s.levelSet&&!s.played?","""  const bp=beltProgress(s), bi=beltIndex(s), today=todayCount(s,Date.now()), st=streak(s,Date.now());
  const hist=history(s,30);
  let chart='<small>Il grafico comparirà dopo il secondo giorno di allenamento.</small>';
  if(hist.length>=2){ const W=300,H=70,rs=hist.map(h=>h.r), lo=Math.min(...rs)-20, hi=Math.max(...rs)+20, x=i=>i*(W/(hist.length-1)), y=r=>H-(r-lo)/(hi-lo)*H;
    chart=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Crescita del punteggio"><path d="M0 ${H} ${hist.map((h,i)=>`L${x(i).toFixed(1)} ${y(h.r).toFixed(1)}`).join(' ')} L${W} ${H}Z" fill="rgba(129,182,76,.25)"/><polyline points="${hist.map((h,i)=>`${x(i).toFixed(1)},${y(h.r).toFixed(1)}`).join(' ')}" fill="none" stroke="#81b64c" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><small>${hist[0].r} → <b style="color:#a3d160">${hist[hist.length-1].r}</b> in ${hist.length} giorni di allenamento</small>`; }
  const pathHTML=`<div class="beltcard" style="--bc:${bp.belt.color}">
      <div class="bh"><span class="beltdot"></span><b>${bp.belt.n}</b></div>
      <div class="belts">${BELTS.map((b,i)=>`<span style="--bc:${b.color}" class="${i===bi?'on':i<bi?'done':''}" title="${b.n}"></span>`).join('')}</div>
      <p>${esc(bp.belt.focus)}</p>
      ${bp.need?`<div class="pbar"><i style="width:${Math.round(bp.done/bp.need*100)}%"></i></div><small style="color:var(--fg-3);font-size:12.5px">${bp.done}/${bp.need} ${bp.belt.endgames?'traguardi':bp.belt.blind?'esercizi a memoria risolti':'esercizi risolti'}${bp.ready?' · esame sbloccato':''}</small>`:''}
      ${bp.ready?`<button class="btn-main" type="button" data-act="train-exam">Esame: ${EXAM.n} esercizi, max ${EXAM.maxErr} errori, ${EXAM.sec} s l’uno</button>`:''}
      ${bp.complete?'<button class="btn-main" type="button" data-act="train-belt-up">Conquista la cintura nera</button>':''}
    </div>
    <div class="daily"><svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="none" stroke="#3a3835" stroke-width="6"/><circle cx="23" cy="23" r="19" fill="none" stroke="${today>=DAILY_GOAL?'#a3d160':'#81b64c'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(Math.min(1,today/DAILY_GOAL)*119.4).toFixed(1)} 200" transform="rotate(-90 23 23)"/></svg>
      <div><b>Oggi ${Math.min(today,DAILY_GOAL)}/${DAILY_GOAL} esercizi${today>=DAILY_GOAL?' · obiettivo raggiunto':''}</b><small>${st?`Serie: ${st} ${st===1?'giorno':'giorni'} di fila`:'Raggiungi l’obiettivo ogni giorno per iniziare una serie'}</small></div></div>`;
  body.innerHTML=`<div class="section">
    ${!s.levelSet&&!s.played?""")
rep("      <button class=\"btn-main\" type=\"button\" data-act=\"train-smart\">Inizia</button></div>\n    ${profileHTML()}",
    "      <button class=\"btn-main\" type=\"button\" data-act=\"train-smart\">Inizia</button></div>\n    ${pathHTML}\n    ${profileHTML()}\n    <div class=\"growth\"><div class=\"subh\" style=\"margin:0\">La tua crescita</div>${chart}</div>")

# ---------- la Scala in Gioca ----------
rep("async function startGame(colorPick, drill){","async function startGame(colorPick, drill, opts={}){")
rep("  const preset = drill ? PRESETS.find(x=>x.id==='none') : PRESETS.find(x=>x.id===s.tc)||PRESETS[1];",
    "  const preset = drill ? PRESETS.find(x=>x.id==='none') : opts.tc ? PRESETS.find(x=>x.id===opts.tc) : PRESETS.find(x=>x.id===s.tc)||PRESETS[1];")
rep("me:color, elo:drill?SF_MAX:s.elo, preset,","me:color, elo:drill?SF_MAX:(opts.elo??s.elo), ladder:!!opts.ladder, preset,")
rep("  if(ok){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }",
    "  if(ok){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }\n  let ladderMsg='';\n  if(g.ladder && won){ const s=ladderWin(tstats()); saveStats(s); ladderMsg=`Gradino superato! Prossimo: Stockfish ${ladderLevel(s)}.`; }\n  else if(g.ladder) ladderMsg=`Il gradino ${g.elo} resta da battere: riprova.`;")
rep("  else o.innerHTML=`<div class=\"card\"><h2>${st.result==='1/2-1/2'?'Patta':won?'Hai vinto!':'Hai perso'}</h2><p>${esc(st.reason)}</p>",
    "  else o.innerHTML=`<div class=\"card\"><h2>${st.result==='1/2-1/2'?'Patta':won?'Hai vinto!':'Hai perso'}</h2><p>${esc(st.reason)}${ladderMsg?'<br><b>'+esc(ladderMsg)+'</b>':''}</p>")
rep("  if(a==='play-go') return startGame();","  if(a==='play-go') return startGame();\n  if(a==='play-ladder') return startGame(undefined, undefined, {elo:ladderLevel(tstats()), tc:'rapid', ladder:true});")
rep("""  body.innerHTML=`<div class="section form">
    <div class="h" style="font-weight:700;font-size:14px">Avversario</div>""","""  const lv=ladderLevel(tstats());
  body.innerHTML=`<div class="section form">
    <div class="ladder"><b>La Scala · prossimo gradino: Stockfish ${lv}</b><p>Partita Rapid 10+0 con il controllo di sicurezza. Vinci e sali di 100 punti. Battere Stockfish 1200 è uno dei traguardi della cintura blu.</p><button class="btn-main" type="button" data-act="play-ladder" style="font-size:16px;padding:11px">Sfida il gradino</button></div>
    <div class="h" style="font-weight:700;font-size:14px">Oppure scegli tu l’avversario</div>""")
open(p,'w').write(t); print('ok')
