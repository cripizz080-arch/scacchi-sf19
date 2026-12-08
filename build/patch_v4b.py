import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

rep("import { brilliantCheck } from './src/review/brilliant.js';", """import { brilliantCheck } from './src/review/brilliant.js';
import { SUBJECTS, LESSONS as ALESSONS, TRAPS, lessonProgress, TOPIC_LESSON, CAUSE_LESSON } from './src/learn/curriculum.js';
import { analyzeLine, TOPIC_NAMES } from './src/learn/detect.js';
import { explainError, encyclopedia, lineSan } from './src/learn/mentor.js';
import { describe as describePos, miniPosition, attackersQuestion, checksQuestion, MENTAL_LEVELS, nextMental } from './src/learn/mental.js';
import { caroKann, emptyTree as repEmpty, addLine as repAddLine, nodeAt as repNodeAt, removeAt as repRemoveAt, fenAt as repFenAt, drillPositions, judgeRepMove, opponentReply, countNodes, leaves as repLeaves } from './src/learn/repertoire.js';
import { weeklyReport } from './src/train/report.js';""")
rep("import { SKILLS, SKILL_NAME, skillsOf,", "import { needScore, SKILLS, SKILL_NAME, skillsOf,")

# click sui pulsanti di navigazione dentro le pagine
rep("$('pbody').addEventListener('click',e=>{ const g=e.target.closest('[data-goto]');",
    "$('pbody').addEventListener('click',e=>{ const ng=e.target.closest('[data-nav-go]'); if(ng){ navTo(ng.dataset.navGo); return; } const g=e.target.closest('[data-goto]');")

# simulatore classico: niente controllo di sicurezza, intestazione propria
rep("  P={c:drill?new Chess(drill.fen):new Chess(), drill:drill||null, safety:!drill&&s.safety!==false,",
    "  P={c:drill?new Chess(drill.fen):new Chess(), classical:!!opts.classical, drill:drill||null, safety:!drill&&!opts.classical&&s.safety!==false,")
rep("  eng.setHeader('Event', drill ? 'Finale: '+drill.n : 'Partita contro Stockfish 19');",
    "  eng.setHeader('Event', drill ? 'Finale: '+drill.n : opts.classical ? `Partita lenta ${preset.s} (simulatore)` : 'Partita contro Stockfish 19');")

# linee del motore: etichetta didattica e profondità
rep("""function lineRow(l,fen){
  const sw=scoreWhite(l,new Chess(fen).turn()); const wa=sw.mate!==undefined?sw.mate>0:sw.cp>=0;
  return `<div class="line"><span class="ev ${wa?'w':'b'}">${fmtEval(sw)}</span><span class="pv">${fig(pvToSan(fen,l.pv))}</span></div>`;
}""","""/** Etichetta di una linea rispetto alla migliore (perdita in probabilità di vittoria per chi muove). */
function lineLabel(l, best){ if(!best||l===best) return ['Migliore','g']; const d=winOf(best.s)-winOf(l.s); return d<=2?['Buona alternativa','g']:d<=5?['Giocabile','b']:d<=10?['Imprecisa','a']:['Errore','r']; }
function lineRow(l,fen,best){
  const sw=scoreWhite(l,new Chess(fen).turn()); const wa=sw.mate!==undefined?sw.mate>0:sw.cp>=0; const lb=lineLabel(l,best);
  return `<div class="line"><span class="ev ${wa?'w':'b'}">${fmtEval(sw)}</span><span class="pv">${fig(pvToSan(fen,l.pv))}</span>${best?`<span class="chip2 ${lb[1]}" style="margin-left:auto">${lb[0]}</span>`:''}</div>`;
}""")
rep("""  return `<div class="lbl">Linee del motore · ${esc(R.meta.label)}</div><div class="lines">${ls.map(l=>lineRow(l,R.fens[ply])).join('')}</div>`;""",
    """  const dep=Math.max(0,...ls.map(l=>l.d||0));
  return `<div class="lbl">Linee del motore · ${esc(R.meta.label)}${dep?` · profondità ${dep}`:''}</div><div class="lines">${ls.map(l=>lineRow(l,R.fens[ply],ls[0])).join('')}</div><div class="hint" style="font-size:12.5px">Valutazioni a profondità limitata: indicano la tendenza, non una verità assoluta. Le etichette confrontano ogni linea con la migliore.</div>`;""")
rep("""    <div class="lines">${(L.lines||[]).map(l=>lineRow(l,fen)).join('')||'<div class="line"><span class="pv">Calcolo…</span></div>'}</div>`;""",
    """    <div class="lines">${(L.lines||[]).map(l=>lineRow(l,fen,L.lines[0])).join('')||'<div class="line"><span class="pv">Calcolo…</span></div>'}</div>`;""")

# tempi delle mosse nella revisione
rep("    ${lessonsHTML()}\n    <div class=\"ctab\">${rows}</div>", "    ${timeHTML()}\n    ${lessonsHTML()}\n    <div class=\"ctab\">${rows}</div>")
rep("function renderSummary(body){", r"""/** Tempo di riflessione e qualità delle decisioni (dai tempi %clk della partita). */
function timeHTML(){
  if(!R?.clocks?.some(x=>x!=null)) return '';
  const h=R.headers||{}, me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null; if(!me) return '';
  const inc=+(String(h.TimeControl||'').split('+')[1]||0), rows=[];
  let prev=R.clockBase;
  for(const m of R.moves){ if(m.color!==me) continue; const c=R.clocks[m.i]; if(c==null||prev==null){ prev=c; continue; }
    rows.push({n:Math.ceil(m.i/2), san:m.san, sec:Math.max(0,prev+inc-c), loss:m.loss||0, cls:m.cls, i:m.i}); prev=c; }
  if(rows.length<5) return '';
  const max=Math.max(...rows.map(r=>r.sec),1), W=300, Hh=70, bw=W/rows.length;
  const col=c=>['mistake','blunder','miss'].includes(c)?'#e0603c':c==='inaccuracy'?'#e3a23a':'#81b64c';
  const fast=rows.filter(r=>r.sec<30), slow=rows.filter(r=>r.sec>=180), avg=a=>a.length?a.reduce((x,r)=>x+r.loss,0)/a.length:null;
  const errs=rows.filter(r=>['mistake','blunder','miss'].includes(r.cls));
  const fmtS=x=>x>=60?`${Math.floor(x/60)}:${String(Math.round(x%60)).padStart(2,'0')}`:`${Math.round(x)} s`;
  return `<div class="lbl">Tempo e qualità delle decisioni</div>
    <svg viewBox="0 0 ${W} ${Hh}" style="width:100%;height:auto" aria-label="Tempo per mossa">${rows.map((r,k)=>`<rect x="${(k*bw+0.5).toFixed(1)}" y="${(Hh-r.sec/max*Hh).toFixed(1)}" width="${Math.max(1,bw-1).toFixed(1)}" height="${Math.max(1,r.sec/max*Hh).toFixed(1)}" fill="${col(r.cls)}"><title>${r.n}. ${r.san}: ${fmtS(r.sec)}</title></rect>`).join('')}</svg>
    <div class="hint">Barre: tempo usato per ogni tua mossa (verde buona, arancione imprecisione, rosso errore). Tempo medio ${fmtS(rows.reduce((a,r)=>a+r.sec,0)/rows.length)}.
    ${fast.length&&slow.length?` Mosse veloci (sotto 30 s): perdita media ${avg(fast).toFixed(1)}%; mosse lunghe (oltre 3 min): ${avg(slow).toFixed(1)}%.`:''}
    ${errs.length?` Errori: ${errs.map(r=>`${r.n}. ${fig(r.san)} dopo ${fmtS(r.sec)}`).join(', ')}.${errs.some(r=>r.sec<30)?' Alcuni errori gravi sono arrivati in pochi secondi: nelle posizioni critiche conviene fermarsi e fare il controllo delle minacce.':''}`:''}</div>`;
}
function renderSummary(body){""")

# ---- Accademia ----
rep("/* ---- Progressi: le cinque domande dell'allenatore ---- */", r"""/* ===== Accademia ===== */
let LEARN=null;
async function loadLearn(){ if(LEARN) return LEARN; try{ const r=await fetch('learn.json'); LEARN=r.ok?await r.json():{}; }catch{ LEARN={}; } return LEARN; }
loadLearn();
function acadState(s, id){ return (s.academy||{})[id]||{}; }
function saveAcad(id, f){ const s=tstats(); s.academy={...(s.academy||{})}; s.academy[id]={...(s.academy[id]||{})}; f(s.academy[id], s); saveStats(s); return s.academy[id]; }
/** Prossima lezione consigliata: la prima non completata della materia con la competenza più debole. */
function nextLesson(s){
  const now=Date.now(), tg=beltTargets(BELTS[beltIndex(s)].id);
  const subjSkill={tattica:['tactics','patterns'], strategia:['strategy','evaluation'], aperture:['opening'], calcolo:['calculation','visualization','candidates']};
  const order=SUBJECTS.map(x=>({id:x.id, p:Math.max(...subjSkill[x.id].map(k=>needScore(s.model?.[k], tg[k]??1000, now)))})).sort((a,b)=>b.p-a.p).map(x=>x.id);
  for(const sid of order){ const l=ALESSONS.filter(x=>x.subject===sid).sort((a,b)=>a.level-b.level).find(x=>!lessonProgress(x, acadState(s,x.id)).complete); if(l) return {l, p:lessonProgress(l, acadState(s,l.id))}; }
  return null;
}
/** Esercizi di una lezione, dal più facile al più difficile. */
function lessonItems(l){
  const D=LEARN||{}, out=[];
  for(const k of l.sets||[]) for(const x of (D.tactic?.[k]||[])) if(!l.minPlies||x.moves.length>=l.minPlies) out.push({...x, setup:false, id:'A'+(x.id||x.fen)});
  for(const k of l.strategy||[]) for(const x of (D.strategy?.[k]||[])) out.push({...x, setup:false, d:1150, id:'S'+x.fen, stratTag:k});
  for(const k of l.opening||[]) for(const x of (D.opening?.[k]||[])) out.push({...x, setup:false, d:900, id:'O'+x.fen, openTag:k});
  for(const k of l.struct||[]) for(const x of (D.structure?.[k]||[])) out.push({...x, struct:k, d:900, id:'Q'+k+x.color+x.fen});
  if(l.traps) for(const t of TRAPS){ const g=new Chess(); for(const m of t.moves.split(' ')) g.move(m); const fen=g.fen(), u=[]; for(const m of t.solution.split(' ')){ const mv=g.move(m); u.push(mv.from+mv.to+(mv.promotion||'')); } out.push({fen, moves:u, setup:false, d:800, id:'T'+t.id, trap:t}); }
  const seen=new Set(); const uniq=out.filter(x=>!seen.has(x.id)&&seen.add(x.id));
  // alterna le fonti (per esempio inchiodature assolute e relative) e ordina per difficoltà a gruppi
  uniq.sort((a,b)=>(a.d||900)-(b.d||900));
  return uniq;
}
function academyHTML(){
  const s=tstats();
  if(PG.lesson){ const l=ALESSONS.find(x=>x.id===PG.lesson); if(l) return lessonPageHTML(l, s); }
  const sub=SUBJECTS.find(x=>x.id===PG.acadSub)||SUBJECTS[0];
  const ls=ALESSONS.filter(x=>x.subject===sub.id).sort((a,b)=>a.level-b.level);
  const done=ls.filter(l=>lessonProgress(l, acadState(s,l.id)).complete).length;
  return `<div class="pg"><div class="pg-h"><h1>Accademia</h1><p>Ogni lezione: teoria, esempio commentato, esercizi guidati, esercizi senza aiuti e verifica finale.</p></div>
    <div class="tabs2">${SUBJECTS.map(x=>`<button type="button" data-act="acad-sub:${x.id}" aria-pressed="${x.id===sub.id}">${x.n}</button>`).join('')}</div>
    <p style="margin:0;color:var(--fg-2);font-size:14px">${esc(sub.desc)} Completate: <b>${done}/${ls.length}</b>.</p>
    <div class="list2">${ls.map(l=>{ const p=lessonProgress(l, acadState(s,l.id)); const n=lessonItems(l).length;
      return `<button type="button" class="lrow" data-act="lesson-open:${l.id}"><span><b>${esc(l.title)}</b><small>${esc(l.goal)}</small><span class="meta" style="display:flex;gap:6px;margin-top:6px;align-items:center"><span class="chip2">Livello ${l.level}</span>${p.complete?'<span class="chip2 g">Completata</span>':''}${l.sparse||(!l.tasks&&n<8)?`<span class="chip2 a">${n} esercizi verificati</span>`:''}<span class="dots">${p.parts.map(x=>`<i class="${x?'on':''}"></i>`).join('')}</span></span></span><span class="go">›</span></button>`; }).join('')}</div></div>`;
}
function lessonPageHTML(l, s){
  const st=acadState(s,l.id), p=lessonProgress(l,st), items=LEARN?lessonItems(l):[];
  const steps=[['Teoria', st.theory, 'lesson-theory'], ['Esempio commentato', st.example, 'lesson-example'], [`Esercizi guidati (${Math.min(st.guided||0,l.guided)}/${l.guided})`, (st.guided||0)>=l.guided, 'lesson-run:guided'], [`Senza suggerimenti (${Math.min(st.solo||0,l.solo)}/${l.solo})`, (st.solo||0)>=l.solo, 'lesson-run:solo'], [`Verifica finale${st.test?` · ultimo esito ${st.test.score}/${l.test.n}`:''}`, st.test?.passed, 'lesson-run:test']];
  const scarce=!l.tasks&&items.length<l.guided+l.solo+l.test.n;
  return `<div class="pg"><button class="btn-ghost" type="button" data-act="acad-back" style="align-self:flex-start">‹ ${esc(SUBJECTS.find(x=>x.id===l.subject).n)}</button>
    <div class="pg-h"><span class="kick">Livello ${l.level} · ${p.done}/${p.total} passi</span><h1>${esc(l.title)}</h1><p><b>Obiettivo:</b> ${esc(l.goal)}</p></div>
    <section class="cardx"><h2>Teoria</h2>${l.theory.map(t=>`<p>${esc(t)}</p>`).join('')}
      <div class="kick" style="margin-top:4px">Come riconoscerlo</div><ul class="plan">${l.look.map(t=>`<li><b>?</b>${esc(t)}</li>`).join('')}</ul>
      <div class="note2"><b>Principio:</b> ${esc(l.principle)}</div>
      ${!st.theory?'<div class="act"><button class="btn2" type="button" data-act="lesson-theory">Ho letto la teoria</button></div>':''}</section>
    ${scarce?`<div class="warn2">Per questo tema il database contiene solo ${items.length} esercizi verificati da Stockfish: preferisco pochi esercizi corretti a molti fuori tema. I passi si completano anche con ripetizioni.</div>`:''}
    <section class="cardx"><h2>Percorso</h2><div class="list2">${steps.map(([n,ok,a],i)=>`<button type="button" class="lrow" data-act="${a}"><span><b>${i+1}. ${n}</b><small>${i===2?'Con suggerimenti e Maestro: ti guida passo per passo.':i===3?'Nessun suggerimento: dimostri di saperlo fare.':i===4?`${l.test.n} esercizi mai visti, superata con ${l.test.pass} giusti.`:''}</small></span><span class="go">${ok?'✓':'›'}</span></button>`).join('')}</div></section></div>`;
}
/** Avvia un esercizio della lezione. */
async function lessonRun(id, phase){
  await loadLearn(); const l=ALESSONS.find(x=>x.id===id); if(!l) return;
  const s=tstats(), st=acadState(s,id), seen=new Set(st.seen||[]);
  if(phase==='test'&&!(T?.lessonRun?.test)) { T={lessonRun:{id, phase, test:{i:0, ok:0}}}; }
  const run={id, phase, test:phase==='test'?(T?.lessonRun?.test||{i:0,ok:0}):null};
  const extra={lessonRun:run, noHints:phase!=='guided'};
  if(l.tasks){ const task=l.tasks[(st.runs||0)%l.tasks.length]; saveAcad(id, a=>{ a.runs=(a.runs||0)+1; }); return task==='mental'?startMental(extra):startSkill(task, extra); }
  const items=lessonItems(l); if(!items.length){ toast('Nessun esercizio disponibile per questa lezione'); return; }
  const fresh=items.filter(x=>!seen.has(x.id));
  const pool=fresh.length?fresh:items;
  // guidati dai più facili, senza aiuti a metà, verifica dalla parte più difficile fra quelli mai visti
  const k = phase==='guided' ? 0 : phase==='solo' ? Math.floor(pool.length*0.35) : Math.floor(pool.length*0.5);
  const it=pool[Math.min(pool.length-1, k + Math.floor(Math.random()*Math.min(4,pool.length-k)))];
  saveAcad(id, a=>{ a.seen=[...(a.seen||[]), it.id].slice(-400); });
  if(it.struct) return startStruct(it, extra);
  startPuzzle({fen:it.fen, moves:it.moves, accept:it.accept||[], setup:false, id:it.id, d:it.d, rating:it.d, kind:null, themes:[], lessonItem:it}, 'puzzle', extra);
}
/** Fine di un esercizio della lezione: aggiorna i passi e decide cosa viene dopo. */
function lessonAdvance(){
  const run=T.lessonRun, l=ALESSONS.find(x=>x.id===run.id);
  const ok = T.task ? (T.score!=null ? T.score>=0.75 : (T.skillOk ?? !T.failed)) : (!T.failed && !T.usedHelp);
  if(run.phase==='test'){
    const t=run.test; t.i++; if(ok) t.ok++;
    if(t.i>=l.test.n){ const passed=t.ok>=l.test.pass; saveAcad(l.id, a=>{ a.test={passed:passed||!!a.test?.passed, score:t.ok, at:Date.now(), last:passed}; a.next=Date.now()+14*864e5; });
      soundTone(passed?[523,659,784,1047]:[523,440,349]); toast(passed?`Verifica superata: ${t.ok}/${l.test.n}`:`Verifica non superata: ${t.ok}/${l.test.n}. Ripassa gli esempi e riprova.`);
      return openLesson(l.id); }
    T={lessonRun:{...run, test:t}}; return lessonRun(l.id,'test');
  }
  const st=saveAcad(l.id, a=>{ if(ok) a[run.phase]=(a[run.phase]||0)+1; });
  const need=run.phase==='guided'?l.guided:l.solo;
  if((st[run.phase]||0)>=need){ toast(run.phase==='guided'?'Esercizi guidati completati: ora senza suggerimenti':'Fatto: ora la verifica finale'); return openLesson(l.id); }
  return lessonRun(l.id, run.phase);
}
function openLesson(id){ try{ flushPending(); }catch{} stopTrain(); T=null; flipped=false; PG={...PG, lesson:id}; view='academy'; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{} }
/** Esempio commentato: la variante del primo esercizio del set, con un commento per ogni mossa ricavato dalla posizione. */
async function lessonExample(id){
  await loadLearn(); const l=ALESSONS.find(x=>x.id===id); if(!l) return;
  saveAcad(id, a=>{ a.theory=1; });
  if(l.tasks){ saveAcad(id, a=>{ a.example=1; }); toast('In questa lezione l’esempio è il primo esercizio guidato'); return lessonRun(id,'guided'); }
  const items=lessonItems(l).filter(x=>!x.struct); const sx=lessonItems(l).find(x=>x.struct);
  const it=items.find(x=>x.moves.length>=3) || items[0];
  if(!it && sx){ return startStruct(sx, {lessonView:{id, example:true}}); }
  if(!it){ saveAcad(id, a=>{ a.example=1; }); return openLesson(id); }
  const g=new Chess(it.fen), notes=[], facts=analyzeLine(it.fen, it.moves);
  for(let k=0;k<it.moves.length;k++){ const fen=g.fen(), u=it.moves[k]; const mv=g.move(uciObj(u)); let ideas=[]; try{ ideas=moveIdeas(fen,u); }catch{}
    notes.push(`${k%2===0?'Mossa chiave':'Risposta'}: ${fig(mv.san)}${ideas.length?' – '+ideas.join(' e '):''}.${g.isCheckmate()?' Scacco matto.':''}`); }
  const tl=(facts.topics||[]).filter(t=>TOPIC_NAMES[t]).map(t=>TOPIC_NAMES[t].toLowerCase());
  T={mode:'puzzle', lessonView:{id, example:true}, task:'example', p:{fen:it.fen, moves:it.moves, setup:false}, c:new Chess(it.fen), ex:{i:0, notes, topics:tl, it}, state:'example'};
  flipped=new Chess(it.fen).turn()==='b'; enterTrain('puzzle');
}
function exampleStep(d){
  if(T?.task!=='example') return; const E_=T.ex, n=T.p.moves.length;
  const i=Math.max(0,Math.min(n,E_.i+d)); T.c=new Chess(T.p.fen); let last=null; for(let k=0;k<i;k++) last=T.c.move(uciObj(T.p.moves[k]));
  E_.i=i; T.lastMv=last; if(last) sound(last); renderBoard(!!last&&d>0); renderPanel();
  if(i>=n) saveAcad(T.lessonView.id, a=>{ a.example=1; });
}
/* ---- Struttura pedonale: domande con risposta calcolata ---- */
const STRUCT_Q={
  isolated:{multi:true, q:c=>`Tocca tutti i pedoni isolati del ${c}`, why:'nessun pedone dello stesso colore sulle colonne vicine'},
  doubled:{multi:true, q:c=>`Tocca tutti i pedoni doppiati del ${c}`, why:'due o più pedoni dello stesso colore sulla stessa colonna'},
  backward:{multi:true, q:c=>`Tocca il pedone arretrato del ${c}`, why:'non può essere difeso da pedoni e la casa davanti è controllata da un pedone avversario'},
  passed:{multi:true, q:c=>`Tocca i pedoni passati del ${c}`, why:'nessun pedone avversario davanti, né sulla sua colonna né su quelle vicine'},
  outpost:{multi:false, q:c=>`Tocca una casa che è un avamposto per il ${c}`, why:'casa nella metà avversaria, difesa da un tuo pedone, che nessun pedone avversario potrà più attaccare'},
  worst:{multi:false, q:c=>`Tocca il pezzo peggiore del ${c} (cavallo, alfiere o torre)`, why:'è il pezzo con meno mosse disponibili'},
  files:{files:true, q:c=>`Quali colonne sono aperte o semiaperte per il ${c}?`, why:'aperta: senza pedoni; semiaperta: senza pedoni tuoi'},
  majority:{choice:['donna','re','nessuna'], q:()=>'Dove ha la maggioranza di pedoni il Bianco?', why:'si contano i pedoni sulle colonne a–d (lato di donna) ed e–h (lato di re)'},
};
function startStruct(it, extra={}){
  flushPending(); const Q=STRUCT_Q[it.struct];
  T={mode:'puzzle', task:'struct', q:it, Q, p:{fen:it.fen, moves:[], setup:false, id:it.id}, c:new Chess(it.fen), marks:new Set(), state:Q.choice||Q.files?'choice':'tap', ...extra};
  flipped=it.color==='b'&&it.struct!=='majority'; enterTrain('puzzle');
  if(extra.lessonView?.example){ structCheck(true); }
}
function structCheck(show){
  if(T?.task!=='struct') return; const it=T.q, Q=T.Q;
  let ok;
  if(Q.choice) ok = T.given===it.answer;
  else if(Q.files) ok = [...T.marks].sort().join()===it.answer.join();
  else if(Q.multi) ok = [...T.marks].sort().join()===[...it.answer].sort().join();
  else ok = T.marks.size===1 && it.answer.includes([...T.marks][0]);
  T.state='solved'; T.failed=!show&&!ok; T.structOk=ok;
  if(!Q.choice&&!Q.files){ T.vmark={}; for(const sq of it.answer) T.vmark[sq]='rgba(129,182,76,.85)'; for(const sq of T.marks) if(!it.answer.includes(sq)) T.vmark[sq]='rgba(224,80,60,.8)'; }
  if(show){ saveAcad(T.lessonView.id, a=>{ a.example=1; }); } else recordResult(ok);
  renderBoard(false); renderPanel();
}
/* ---- Scacchiera mentale ---- */
async function startMental(extra={}){
  flushPending(); const s=tstats(), lvl=s.mentalLvl||0, L_=MENTAL_LEVELS[lvl];
  const pool=(await loadCalcs()).map(x=>x.show).concat((await loadLines()).map(x=>x.fen));
  const base=pool[Math.floor(Math.random()*pool.length)];
  const kind=Math.random()<0.5?'attackers':'words';
  if(kind==='attackers'){ const q=attackersQuestion(base); if(!q) return startMental(extra);
    T={mode:'puzzle', task:'mental', mk:'attackers', q, lvl, p:{fen:base, moves:[], setup:false}, c:new Chess(base), marks:new Set(), state:'memo', ...extra};
    flipped=false; enterTrain('puzzle'); const myT=T; T.memoEnd=performance.now()+L_.memo; clearInterval(memoTimer);
    memoTimer=setInterval(()=>{ if(T!==myT){ clearInterval(memoTimer); return; } const left=T.memoEnd-performance.now(); const el=$('memo-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s'; if(left<=0){ clearInterval(memoTimer); T.blindHidden=true; T.state='tap'; T.t0=performance.now(); renderBoard(false); renderPanel(); } },100);
    return; }
  const mini=miniPosition(base, L_.pieces); if(!mini) return startMental(extra);
  const chk=checksQuestion(mini), aq=attackersQuestion(mini), useAtt=aq&&Math.random()<0.5;
  T={mode:'puzzle', task:'mental', mk:useAtt?'wattackers':'checks', q:useAtt?aq:chk, lvl, text:describePos(mini), p:{fen:mini, moves:[], setup:false}, c:new Chess(mini), marks:new Set(), blindHidden:true, state:useAtt?'tap':'choice', ...extra};
  flipped=false; enterTrain('puzzle');
}
function mentalCheck(ans){
  if(T?.task!=='mental'||T.state==='solved') return; let ok;
  if(T.mk==='checks') ok = (ans==='si')===T.q.yes; else ok = [...T.marks].sort().join()===T.q.answer.join();
  T.state='solved'; T.failed=!ok; T.given=ans; T.blindHidden=false;
  if(T.mk!=='checks'){ T.vmark={}; for(const sq of T.q.answer) T.vmark[sq]='rgba(129,182,76,.85)'; for(const sq of T.marks) if(!T.q.answer.includes(sq)) T.vmark[sq]='rgba(224,80,60,.8)'; T.vmark[T.q.sq]='rgba(92,139,176,.85)'; }
  const s=tstats(); s.mentalLvl=nextMental(s.mentalLvl||0, ok); saveStats(s); recordResult(ok); renderBoard(false); renderPanel();
}
/* ---- Progressi: le cinque domande dell'allenatore ---- */""")

# coach per esempio, struttura e scacchiera mentale
rep("  if(T.task==='think'){\n    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero', san=u=>fig(uciToSan(T.p.fen,u));", r"""  if(T.task==='example'){
    const E_=T.ex, n=T.p.moves.length, l=ALESSONS.find(x=>x.id===T.lessonView.id);
    const body = E_.i===0 ? cdesc(`${esc(l.title)}: segui la variante mossa per mossa.${E_.topics.length?` Schemi presenti: ${E_.topics.join(', ')}.`:''} Prima di avanzare, prova a indovinare la mossa.`) : cdesc(E_.notes[E_.i-1]);
    return bubble(`<span class="t">Esempio · ${E_.i}/${n}</span>`, body+(E_.i>=n?cdesc(`<b>Principio:</b> ${esc(l.principle)}`):''),
      `<button type="button" class="cbtn" data-act="ex-step:-1" ${E_.i?'':'disabled'}>Indietro</button>`+(E_.i<n?'<button type="button" class="cbtn g" data-act="ex-step:1">Avanti</button>':`<button type="button" class="cbtn g" data-act="lesson-open:${l.id}">Alla lezione</button>`));
  }
  if(T.task==='struct'){
    const it=T.q, Q=T.Q, col=it.color==='w'?'Bianco':'Nero';
    if(T.state!=='solved'){
      const files=Q.files?`<div class="answers" style="grid-template-columns:repeat(8,1fr)">${'abcdefgh'.split('').map(f=>`<button type="button" class="cbtn ${T.marks.has(f)?'g':''}" data-act="struct-file:${f}">${f}</button>`).join('')}</div>`:'';
      const choice=Q.choice?Q.choice.map(c=>`<button type="button" class="cbtn" data-act="struct-ans:${c}">${c==='nessuna'?'Nessuna':'Lato di '+c}</button>`).join(''):'';
      return bubble(`<span class="t">${esc(Q.q(col))}</span>`, cdesc(Q.multi?`Tocca le case, poi Fatto. Segnati: ${T.marks.size}.`:Q.files?'Tocca le colonne, poi Fatto.':Q.choice?'':'Una casa basta.')+files, Q.choice?choice:(Q.multi||Q.files?'<button type="button" class="cbtn g" data-act="struct-done">Fatto</button>':''));
    }
    const ans=Q.choice?(it.answer==='nessuna'?'nessuna maggioranza':'lato di '+it.answer):it.answer.join(', ');
    const ex=T.lessonView?.example;
    return bubble(`${icon(ex?'book':T.structOk?'best':'mistake',24)}<span class="t">${ex?'Esempio':T.structOk?'Giusto':'Non esatto'}: ${esc(ans)}</span>`, cdesc(`${esc(Q.why[0].toUpperCase()+Q.why.slice(1))}.`)+(T.askConf?confAsk():''), ex?`<button type="button" class="cbtn g" data-act="lesson-open:${T.lessonView.id}">Alla lezione</button>`:'<button type="button" class="cbtn g" data-act="train-next">Avanti</button>');
  }
  if(T.task==='mental'){
    const col=T.q?.color==='w'?'bianchi':'neri';
    if(T.state==='memo') return bubble(`<span class="t">Memorizza: <span class="memo" id="memo-t">…</span></span>`, cdesc('Fra poco i pezzi spariscono: dovrai rispondere a memoria.'));
    const txt=T.text?`<div class="calcline" style="font-size:13.5px">${esc(T.text)}</div>`:'';
    if(T.state==='tap') return bubble(`<span class="t">Quali pezzi ${col} attaccano ${T.q.sq}?</span>`, txt+cdesc(`Tocca le case dei pezzi sulla scacchiera vuota, poi Fatto. Segnati: ${T.marks.size}.`), '<button type="button" class="cbtn g" data-act="mental-done">Fatto</button>');
    if(T.state==='choice') return bubble('<span class="t">Chi muove ha almeno uno scacco?</span>', txt+cdesc('Immagina la posizione: guarda ogni pezzo di chi muove.'), '<button type="button" class="cbtn" data-act="mental-ans:si">Sì</button><button type="button" class="cbtn" data-act="mental-ans:no">No</button>');
    const right = T.mk==='checks' ? (T.q.yes?`sì: ${T.q.checks.map(fig).join(', ')}`:'no, nessuno scacco') : T.q.answer.join(', ');
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No':'Giusto'}: ${right}</span>`, txt+cdesc(`Prossimo livello: ${MENTAL_LEVELS[tstats().mentalLvl||0].pieces} pezzi.`), '<button type="button" class="cbtn g" data-act="train-next">Avanti</button>');
  }
  if(T.task==='think'){
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero', san=u=>fig(uciToSan(T.p.fen,u));""")

# senza suggerimenti nelle fasi "senza aiuti" e "verifica"
rep("  const helpB = T.mode!=='rush' ? '<button type=\"button\" class=\"cbtn\" data-act=\"train-hint\">Suggerimento</button><button type=\"button\" class=\"cbtn\" data-act=\"train-solution\">Soluzione</button>' : '';",
    "  const helpB = T.mode==='rush' ? '' : T.noHints ? (T.lessonRun?.phase==='test' ? '' : '<button type=\"button\" class=\"cbtn\" data-act=\"train-solution\">Soluzione</button>') : '<button type=\"button\" class=\"cbtn\" data-act=\"train-tutor\">Maestro</button><button type=\"button\" class=\"cbtn\" data-act=\"train-hint\">Suggerimento</button><button type=\"button\" class=\"cbtn\" data-act=\"train-solution\">Soluzione</button>';")

# input sulla scacchiera per struttura e scacchiera mentale
rep("    if(T?.task==='vis'||T?.task==='pick'){", """    if(T?.task==='struct'||T?.task==='mental'){ if(T.state==='tap'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq){
        if(T.task==='struct'&&!T.Q.multi){ T.marks=new Set([sq]); structCheck(false); } else { T.marks.has(sq)?T.marks.delete(sq):T.marks.add(sq); renderBoard(false); renderPanel(); } } } return; }
    if(T?.task==='example') return;
    if(T?.task==='vis'||T?.task==='pick'){""")
rep("    if(TRAIN_BOARD.has(view)&&T?.vmark) for(const [sq,c] of Object.entries(T.vmark)) setHl(sq,c);",
    "    if(TRAIN_BOARD.has(view)&&T?.vmark) for(const [sq,c] of Object.entries(T.vmark)) setHl(sq,c);\n  if(TRAIN_BOARD.has(view)&&(T?.task==='struct'||T?.task==='mental')&&T.state==='tap') for(const sq of T.marks) setHl(sq,'rgba(92,139,176,.85)');") if False else None
rep("  if(TRAIN_BOARD.has(view)&&T?.vmark) for(const [sq,c] of Object.entries(T.vmark)) setHl(sq,c);",
    "  if(TRAIN_BOARD.has(view)&&T?.vmark) for(const [sq,c] of Object.entries(T.vmark)) setHl(sq,c);\n  if(TRAIN_BOARD.has(view)&&(T?.task==='struct'||T?.task==='mental')&&T.state==='tap') for(const sq of T.marks) setHl(sq,'rgba(92,139,176,.85)');")

# azioni
rep("  if(a==='train-profile'){", """  if(a==='train-next' && T?.lessonRun) return lessonAdvance();
  if(a.startsWith('struct-file:')){ if(T?.task!=='struct') return; const f=a.slice(12); T.marks.has(f)?T.marks.delete(f):T.marks.add(f); return renderPanel(); }
  if(a==='struct-done') return structCheck(false);
  if(a.startsWith('struct-ans:')){ if(T?.task!=='struct') return; T.given=a.slice(11); return structCheck(false); }
  if(a==='mental-done') return mentalCheck();
  if(a.startsWith('mental-ans:')) return mentalCheck(a.slice(11));
  if(a.startsWith('ex-step:')) return exampleStep(+a.slice(8));
  if(a==='train-profile'){""")
rep("  if(type==='think') return startThink(extra);", "  if(type==='think') return startThink(extra);\n  if(type==='mental') return startMental(extra);")
rep("function act(a){\n", """function act(a){
  if(a.startsWith('acad-sub:')){ PG={...PG, acadSub:a.slice(9), lesson:null}; return renderPanel(); }
  if(a==='acad-back'){ PG={...PG, lesson:null}; return renderPanel(); }
  if(a.startsWith('lesson-open:')) return openLesson(a.slice(12));
  if(a==='lesson-theory'){ saveAcad(PG.lesson, x=>{ x.theory=1; }); return lessonExample(PG.lesson); }
  if(a==='lesson-example') return lessonExample(PG.lesson);
  if(a.startsWith('lesson-run:')){ const ph=a.slice(11); if(ph==='test') T=null; return lessonRun(PG.lesson, ph); }
""")
open(p,'w').write(s); print('ok')
