p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

rep("import { BELTS, EXAM,","import { see, exchangeQuestion, hangingAll, conversionFen, skillPlan, LESSONS, BELT_LESSONS, BELT_SKILLS } from './src/train/skills.js';\nimport { BELTS, EXAM,")

# ---------- CSS ----------
rep(".beltcard{display:flex;",""".answers{display:flex;flex-direction:column;gap:6px;margin-top:8px}
.answers .cbtn{flex:none;width:100%}
.calcline{font-weight:800;font-size:15px;color:#312e2b;background:#f1efec;border-radius:6px;padding:6px 8px;margin-top:6px;font-variant-numeric:tabular-nums}
.skills{display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:6px}
.skills div{background:var(--panel-2);border-radius:8px;padding:8px;text-align:center}
.skills b{display:block;font-size:17px;font-variant-numeric:tabular-nums}.skills span{font-size:11.5px;color:var(--fg-3);font-weight:700}
.beltcard{display:flex;""")

# ---------- dati ----------
rep("async function allItems(){","let THREATS=null, CALCS=null;\nasync function loadJSON(name){ try{ const r=await fetch(name); return r.ok?await r.json():[]; }catch{ return []; } }\nasync function loadThreats(){ return THREATS ??= await loadJSON('threats.json'); }\nasync function loadCalcs(){ return CALCS ??= await loadJSON('calc.json'); }\nconst SKILL_NAMES={threat:'Minacce',exchange:'Scambi',hawk:'Occhio di falco',calc:'Calcolo',convert:'Conversione'};\nconst flipFen=f=>{ const p=f.split(' '); p[1]=p[1]==='w'?'b':'w'; p[3]='-'; return p.join(' '); };\nasync function allItems(){")

# ---------- scacchiera: posizione mostrata, ultima mossa, frecce, segni ----------
rep("function renderBoard(animate){\n  const pos=new Chess(curFen());",
    "function renderBoard(animate){\n  const pos=new Chess(TRAIN_BOARD.has(view)&&T?.showFen&&T.state==='memo' ? T.showFen : curFen());")
rep("  else if(TRAIN_BOARD.has(view)){ if(T?.c){ const h=T.c.history({verbose:true}); mv=h[h.length-1]||null; if(mv&&T.mark&&T.mark.sq===mv.to) cls=T.mark.cls; } }",
    "  else if(TRAIN_BOARD.has(view)){ if(T?.c){ const h=T.c.history({verbose:true}); mv=h[h.length-1]||T.lastMv||null; if(mv&&T.mark&&T.mark.sq===mv.to) cls=T.mark.cls; }\n    if(T?.arrowU){ arrow=T.arrowU; acol=T.arrowC||'var(--arrow)'; } }")
rep("  if(TRAIN_BOARD.has(view)&&T?.hintSq) setHl(T.hintSq,'rgba(92,139,176,.8)');",
    """  if(TRAIN_BOARD.has(view)&&T?.hintSq) setHl(T.hintSq,'rgba(92,139,176,.8)');
  if(TRAIN_BOARD.has(view)&&T?.task==='hawk'){
    if(T.check){ for(const s of T.answer) setHl(s, T.marks.has(s)?'rgba(129,182,76,.85)':'rgba(224,80,60,.8)'); for(const s of T.marks) if(!T.answer.includes(s)) setHl(s,'rgba(255,164,89,.85)'); }
    else for(const s of T.marks) setHl(s,'rgba(92,139,176,.85)'); }""")

# ---------- input: minaccia, occhio di falco ----------
rep("  else if(view==='puzzle'||view==='rush'){ if(!T?.c||T.state!=='play') return; }",
    "  else if(view==='puzzle'||view==='rush'){\n    if(T?.task==='hawk'){ if(T.state==='tap'){ const sq=sqFromPoint(e.clientX,e.clientY); const pc=sq&&new Chess(T.q.fen).get(sq); if(pc&&pc.type!=='k'){ T.marks.has(sq)?T.marks.delete(sq):T.marks.add(sq); renderBoard(false); } } return; }\n    if(!T?.c||(T.state!=='play'&&T.state!=='guess')) return; }")
rep("function puzzleMove(from,to,promotion,dragged){","""function puzzleMove(from,to,promotion,dragged){
  if(T?.task==='threat' && T.state==='guess'){
    const u=from+to+(promotion||''), it=T.p, ok=u===it.threat||(it.threatAccept||[]).includes(u);
    let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
    sound(mv); T.guessOk=ok; T.state='guessed'; T.mark={sq:to,cls:ok?'best':'blunder'}; renderBoard(!dragged); renderPanel();
    const myT=T;
    setTimeout(()=>{ if(T!==myT) return; T.c=new Chess(T.realFen); T.mark=null; T.arrowU=it.threat; T.arrowC='var(--arrow-threat)'; T.state='play'; renderBoard(false); renderPanel(); }, ok?900:1400);
    return;
  }""")
rep("    setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(p.moves[0])); T.idx=1; T.state='play'; sound(mv); renderBoard(true); renderPanel(); if(T.blind) startMemo(); },650); }",
    "    setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(p.moves[0])); T.idx=1; T.state='play'; sound(mv); T.lastMv=mv;\n      if(T.task==='threat'){ T.realFen=T.c.fen(); T.c=new Chess(flipFen(T.realFen)); T.state='guess'; }\n      renderBoard(true); renderPanel(); if(T.blind) startMemo(); },650); }")
rep("  const myT=T, s=tstats(); T.state='memo'; T.memoMs=s.blindMs; T.memoEnd=performance.now()+s.blindMs; renderPanel();",
    "  const myT=T, s=tstats(); T.state='memo'; T.memoMs=T.memoFixed||s.blindMs; T.memoEnd=performance.now()+T.memoMs; renderBoard(false); renderPanel();")

# ---------- registrazione delle abilità ----------
rep("  if(T.exam){ Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); return; }",
"""  if(T.exam){ Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); return; }
  if(T.lesson){ s.lessons={...(s.lessons||{}),[T.lesson.id]:true}; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); return; }
  if(T.task){ const k=T.task, okk = k==='threat' ? ok && T.guessOk : ok; s.skills={...(s.skills||{})}; const st={...(s.skills[k]||{ok:0,n:0})}; st.n++; if(okk) st.ok++; s.skills[k]=st;
    if(k==='calc'&&okk) s.blindOk=(s.blindOk||0)+1; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); T.skillOk=okk; return; }""")

# ---------- avvio delle abilità e delle lezioni ----------
rep("async function startSmart(){","""function startLesson(l, extra={}){
  startPuzzle({fen:l.fen, moves:l.moves, accept:l.accept||[], setup:false, id:'L'+l.id, rating:0}, 'puzzle', {lesson:l, ...extra});
}
let exRot=0;
async function startSkill(type, extra={}){
  const s=tstats(), seen=new Set(s.seen);
  if(type==='threat'){ const L=await loadThreats(); if(!L.length) return nextPuzzle(); let pool=L.filter(x=>!seen.has(puzzleId(x))); if(!pool.length) pool=L;
    const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push(puzzleId(it)); saveStats(s);
    return startPuzzle({...it, moves:[it.setupMove, it.moves[0]], setup:true}, 'puzzle', {task:'threat', ...extra}); }
  if(type==='calc'){ const L=await loadCalcs(); if(!L.length) return nextPuzzle(); const st=s.skills?.calc, long=st&&st.n>=6&&st.ok/st.n>=0.75;
    let pool=L.filter(x=>!seen.has(puzzleId(x))&&(long?x.line.length>=4:x.line.length<=2)); if(!pool.length) pool=L;
    const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push(puzzleId(it)); saveStats(s);
    return startPuzzle(it, 'puzzle', {task:'calc', blind:true, showFen:it.show, memoFixed:6000+it.line.length*1500, ...extra}); }
  const fens=(await allItems()).map(x=>x.fen).concat((await loadPuzzles()).map(x=>x.fen));
  if(type==='exchange'){ const want=['win','equal','lose'][exRot++%3]; let q=null;
    for(let i=0;i<80&&!q;i++) q=exchangeQuestion(fens[Math.floor(Math.random()*fens.length)], want);
    if(!q) return nextPuzzle();
    T={mode:'puzzle', task:'exchange', q, p:{fen:q.fen, moves:[]}, c:new Chess(q.fen), state:'choice', arrowU:q.uci, arrowC:'rgba(92,139,176,.85)', ...extra};
    flipped=new Chess(q.fen).turn()==='b'; return enterTrain('puzzle'); }
  if(type==='hawk'){ let q=null;
    for(let i=0;i<80&&!q;i++){ const f=fens[Math.floor(Math.random()*fens.length)]; const a=hangingAll(f); if(a.length>=1&&a.length<=4) q={fen:f, answer:a}; }
    if(!q) return nextPuzzle();
    T={mode:'puzzle', task:'hawk', q, answer:q.answer, marks:new Set(), p:{fen:q.fen, moves:[]}, c:new Chess(q.fen), state:'tap', ...extra};
    flipped=new Chess(q.fen).turn()==='b'; return enterTrain('puzzle'); }
  if(type==='convert'){ const items=(await loadMotifs()).concat(await loadPuzzles()); let c=null;
    for(let i=0;i<120&&!c;i++) c=conversionFen(items[Math.floor(Math.random()*items.length)]);
    if(!c) return nextPuzzle();
    return startGame(undefined, {id:'conv', n:'Converti il vantaggio', fen:c.fen, me:c.me, elo:1500, goal:'win', next:extra.smart?'train-smart':'train-skill:convert',
      tip:'Sei in vantaggio: scambia i pezzi (non i pedoni), metti al sicuro il re, non lasciare pezzi in presa e spingi i pedoni quando la scacchiera si svuota.'}); }
}
async function startSmart(){""")
rep("  if(belt.blind && task.kind==='new' && SESSION.count%2===0) task.kind='blind';\n  SESSION.count++; SESSION.lastTheme=mainTheme(task.puzzle);",
"""  if(belt.blind && task.kind==='new' && SESSION.count%2===0) task.kind='blind';
  const cnt=SESSION.count++;
  if(task.kind!=='review'&&task.kind!=='mistake'){
    const lid=(BELT_LESSONS[belt.id]||[]).find(id=>!s.lessons?.[id]);
    if(lid) return startLesson(LESSONS.find(l=>l.id===lid), {smart:'lesson'});
    const sk=skillPlan(BELT_SKILLS[belt.id], cnt);
    if(sk) return startSkill(sk, {smart:'skill'});
  }
  SESSION.lastTheme=mainTheme(task.puzzle);""")

# ---------- azioni ----------
rep("  if(a==='train-next') return T?.smart ?","  if(a.startsWith('train-ans:')) return answerExchange(a.slice(10));\n  if(a==='train-hawk-done') return checkHawk();\n  if(a.startsWith('train-skill:')){ stopTrain(); return startSkill(a.slice(12), {loop:a.slice(12)}); }\n  if(a.startsWith('train-lesson:')){ const l=LESSONS.find(x=>x.id===a.slice(13)); return l&&startLesson(l,{loopLesson:true}); }\n  if(a==='train-lessons'){ stopTrain(); T={sub:'lessons'}; return enterTrain('train'); }\n  if(a==='train-next' && T?.loop) return startSkill(T.loop, {loop:T.loop});\n  if(a==='train-next' && T?.loopLesson){ const s=tstats(); const l=LESSONS.find(x=>!s.lessons?.[x.id])||LESSONS[Math.floor(Math.random()*LESSONS.length)]; return startLesson(l,{loopLesson:true}); }\n  if(a==='train-next') return T?.smart ?")
rep("function nextMistake(){","""function answerExchange(ans){
  if(!T||T.task!=='exchange'||T.state!=='choice') return;
  const ok=ans===T.q.answer; T.state='solved'; T.failed=!ok; T.given=ans; recordResult(ok); sound({san:'x',captured:'p'}); renderPanel();
}
function checkHawk(){
  if(!T||T.task!=='hawk'||T.state!=='tap') return;
  const ok=T.answer.length===T.marks.size&&T.answer.every(s=>T.marks.has(s));
  T.check=true; T.state='solved'; T.failed=!ok; recordResult(ok); renderBoard(false); renderPanel();
}
function nextMistake(){""")

# ---------- testi del coach ----------
rep("  if(T.examResult){","""  if(T.task==='exchange'){
    const q=T.q, nm={win:'Vinco materiale',equal:'Scambio alla pari',lose:'Perdo materiale'};
    if(T.state==='choice') return bubble(`<span class="t">Conviene ${fig(q.san)}?</span>`, cdesc('Conta attaccanti e difensori della casa e quanto vale ogni pezzo. Poi scegli.')+`<div class="answers">${['win','equal','lose'].map(k=>`<button type="button" class="cbtn" data-act="train-ans:${k}">${nm[k]}</button>`).join('')}</div>`);
    const res = q.net>0?`guadagni ${q.net} ${q.net===1?'punto':'punti'} di materiale`:q.net<0?`perdi ${-q.net} ${-q.net===1?'punto':'punti'} di materiale`:'il materiale resta pari';
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No: '+nm[q.answer].toLowerCase():'Giusto: '+nm[q.answer].toLowerCase()}</span>`, cdesc(`Tutte le catture possibili sulla casa: ${q.seq.map(fig).join(' ')}. Giocando al meglio (ognuno può fermarsi quando non conviene più) ${res}.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='hawk'){
    if(T.state==='tap') return bubble('<span class="t">Occhio di falco: tocca tutti i pezzi in presa</span>', cdesc(`Tuoi e dell’avversario: quelli che si possono catturare guadagnando materiale. Poi tocca Fatto. (${T.marks.size} segnati)`), '<button type="button" class="cbtn g" data-act="train-hawk-done">Fatto</button>');
    const found=T.answer.filter(s=>T.marks.has(s)).length;
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?`Ne hai visti ${found} su ${T.answer.length}`:'Visti tutti!'}</span>`, cdesc(`In verde quelli trovati, in rosso quelli sfuggiti, in arancione i segni sbagliati. In presa: ${T.answer.join(', ')}.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='threat'){
    const side=new Chess(T.realFen||T.p.fen).turn(), oppName=(T.state==='guess'||T.state==='guessed')?(side==='w'?'Nero':'Bianco'):'';
    const lm=T.lastMv?fig(T.lastMv.san):'';
    if(T.state==='wait') return bubble('<span class="t">Guarda la mossa dell’avversario…</span>', '');
    if(T.state==='guess') return bubble(`<span class="t">L’avversario ha giocato ${lm}. Cosa minaccia?</span>`, cdesc('Muovi un suo pezzo come vorrebbe fare lui alla prossima mossa.'));
    if(T.state==='guessed') return bubble(`${icon(T.guessOk?'best':'mistake',24)}<span class="t">${T.guessOk?'Esatto, è quella la minaccia':'No: la minaccia è un’altra'}</span>`, cdesc('Ora la freccia rossa ti mostra la minaccia vera.'));
    if(T.state==='play') return bubble(`<span class="t">Ora difenditi</span>`, cdesc(`Freccia rossa: la minaccia ${fig(uciToSan(flipFen(T.realFen), T.p.threat))}. Trova una mossa che la neutralizza.`), '<button type="button" class="cbtn" data-act="train-hint">Suggerimento</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
    if(T.state==='solved') return bubble(`${icon(T.skillOk?'best':'good',24)}<span class="t">${T.skillOk?'Minaccia vista e parata':T.guessOk?'Minaccia vista, difesa al secondo tentativo':'Difesa trovata, ma la minaccia ti era sfuggita'}</span>`, cdesc('Dopo ogni mossa avversaria: cosa vuole fare? Questa domanda vale più di ogni apertura.'), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='calc'){
    const sh=new Chess(T.p.show), sans=[]; for(const u of T.p.line){ try{ sans.push(sh.move(uciObj(u)).san); }catch{} }
    const g0=new Chess(T.p.show); let num=g0.moveNumber(), white=g0.turn()==='w', txt='';
    sans.forEach((s,i)=>{ if(white) txt+=`${num}. ${fig(s)} `; else { txt+= (i===0?`${num}… `:'')+fig(s)+' '; num++; } white=!white; });
    const goal=T.p.task==='mate1'?'trova lo scacco matto':'trova la cattura che vince materiale';
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero';
    if(T.state==='memo') return bubble(`<span class="t">Calcolo a mente: <span class="memo" id="memo-t">${Math.ceil(Math.max(0,T.memoEnd-performance.now())/1000)} s</span></span>`, `<div class="calcline">${txt}</div>`+cdesc(`Guarda la posizione e immagina la variante. Poi i pezzi spariscono: tocca al ${side}, ${goal}.`));
    if(T.state==='play'||T.state==='wrong') return bubble(`<span class="t">${T.state==='wrong'?'Non è questa. Riprova':`A mente: tocca al ${side}, ${goal}`}</span>`, `<div class="calcline">${txt}</div>`, '<button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
    if(T.state==='solved') return bubble(`${icon(T.failed?'good':'best',24)}<span class="t">${T.failed?'Ecco la soluzione':'Calcolato!'}</span>`, `<div class="calcline">${txt}</div>`+cdesc('Più calcoli a mente, più lontano vedi in partita. Quando ne indovini molti, le varianti si allungano.'), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.lesson){ const l=T.lesson;
    if(T.state==='solved') return bubble(`${icon('book',24)}<span class="t">${esc(l.title)}</span>`, cdesc(esc(l.after)), `<button type="button" class="cbtn g" data-act="train-next">Ho capito</button>`);
    return bubble(`${icon('book',24)}<span class="t">Lezione: ${esc(l.title)}</span>`, cdesc(esc(l.rule))+cdesc(`<b>Prova tu:</b> tocca al ${new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero'}, gioca la mossa giusta.`), '<button type="button" class="cbtn" data-act="train-hint">Suggerimento</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>'); }
  if(T.examResult){""")

# ---------- finali/conversione: colore, forza, "Avanti" ----------
rep("  const s=playPrefs(); const color = drill ? new Chess(drill.fen).turn() :","  const s=playPrefs(); const color = drill ? (drill.me || new Chess(drill.fen).turn()) :")
rep("me:color, elo:drill?SF_MAX:(opts.elo??s.elo)","me:color, elo:drill?(drill.elo??SF_MAX):(opts.elo??s.elo)")
rep("    <button class=\"btn-main\" type=\"button\" data-go=\"play-drill-retry\">${ok?'Rifallo':'Riprova'}</button><button class=\"btn-ghost\" type=\"button\" data-go=\"train-ends\">Altri finali</button></div>",
    "    ${g.drill.next?`<button class=\"btn-main\" type=\"button\" data-go=\"${g.drill.next}\">Avanti</button><button class=\"btn-ghost\" type=\"button\" data-go=\"play-drill-retry\">Riprova questa</button>`:`<button class=\"btn-main\" type=\"button\" data-go=\"play-drill-retry\">${ok?'Rifallo':'Riprova'}</button><button class=\"btn-ghost\" type=\"button\" data-go=\"train-ends\">Altri finali</button>`}</div>")
rep("  if(ok){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }",
    "  if(ok&&g.drill.id!=='conv'){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }\n  if(g.drill?.id==='conv'){ const s=tstats(); s.skills={...(s.skills||{})}; const c={...(s.skills.convert||{ok:0,n:0})}; c.n++; if(ok) c.ok++; s.skills.convert=c; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); }")

# ---------- hub: palestra delle abilità + lezioni ----------
rep("    ${card('train-drills',","""    </div><div class="subh">Palestra delle abilità</div>
    <div class="skills">${Object.entries(SKILL_NAMES).map(([k,n])=>{ const st=s.skills?.[k]; return `<div><b>${st&&st.n?Math.round(st.ok/st.n*100)+'%':'–'}</b><span>${n}</span></div>`; }).join('')}</div>
    <div class="tcards">
    ${card('train-skill:threat',icon('mistake',28),'#4d2622','Cosa minaccia?','L’avversario muove: trova la sua minaccia, poi difenditi. L’abitudine che evita più sviste.')}
    ${card('train-skill:exchange',icon('inaccuracy',28),'#4a4020','Conta gli scambi','Questa cattura fa vincere, pareggiare o perdere materiale? Impara a contare attaccanti e difensori.')}
    ${card('train-skill:hawk',icon('best',28),'#2e4420','Occhio di falco','Tocca tutti i pezzi in presa, tuoi e dell’avversario.')}
    ${card('train-skill:calc',icon('great',28),'#24394d','Calcolo a mente','Leggi una variante, i pezzi spariscono: trova il colpo nella posizione finale.')}
    ${card('train-skill:convert',icon('excellent',28),'#3a4a22','Converti il vantaggio','Sei in vantaggio: portalo a casa contro Stockfish 1500.')}
    ${card('train-lessons',icon('book',28),'#3d3326','Lezioni',`La regola e un esempio per ogni tema. Lette: <b>${Object.keys(s.lessons||{}).length}/${LESSONS.length}</b>`)}
    </div><div class="subh">Altri allenamenti</div><div class="tcards">
    ${card('train-drills',""")
rep("  if(T?.sub==='ends'){","  if(T?.sub==='lessons'){\n    body.innerHTML=`<div class=\"section\"><div class=\"hint\">Ogni lezione: la regola, poi un esempio da giocare.</div>${LESSONS.map(l=>`<button type=\"button\" class=\"end-row\" data-act=\"train-lesson:${l.id}\"><span><b>${esc(l.title)}</b><small>${esc(l.rule.slice(0,70))}…</small></span>${s.lessons?.[l.id]?'<span class=\"ok\">✓</span>':''}</button>`).join('')}<button class=\"btn-ghost\" type=\"button\" data-act=\"train-hub\" style=\"align-self:flex-start\">‹ Tutti gli allenamenti</button></div>`;\n    return;\n  }\n  if(T?.sub==='ends'){")
open(p,'w').write(t); print('ok')
