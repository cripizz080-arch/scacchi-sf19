import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

# errori di partita: tutti i dati per la spiegazione
rep("      out.push({...e, id:gid, p:p0, label, n:Math.ceil(m.i/2), played:m.san, phase:m.phase, when:g.when||Date.now(), cls:m.cls});",
    """      const hh=rv.hist[m.i-1], ra0=rv.an[m.i]?.[0];
      let topics=[]; try{ topics=analyzeLine(rv.fens[m.i-1], (ls[0]?.pv||[]).slice(0,5)).topics; }catch{}
      out.push({...e, id:gid, p:p0, label, n:Math.ceil(m.i/2), played:m.san, playedUci:hh.from+hh.to+(hh.promotion||''), fen:rv.fens[m.i-1], bestPv:ls[0]?.pv||[], replyPv:ra0?.pv||[], wb:m.wb, wa:m.wa, topics, gi:lib.indexOf(g), ply:m.i, phase:m.phase, when:g.when||Date.now(), cls:m.cls});""")

# laboratorio: aggiungi la posizione dalla revisione
rep("  const btns = (showBest?`<button type=\"button\" class=\"cbtn\" data-act=\"best\">${icon('best',16)} Migliore</button>`:'')+(bad?",
    "  const btns = `<button type=\"button\" class=\"cbtn\" data-act=\"lab-add\" title=\"Trasforma questa posizione in un esercizio\">＋ Laboratorio</button>`+(showBest?`<button type=\"button\" class=\"cbtn\" data-act=\"best\">${icon('best',16)} Migliore</button>`:'')+(bad?")

# laboratorio: fase "minaccia" fra candidate e variante
rep("  if(a==='train-think-cands'){ if(T?.task!=='think'||T.stage!=='cands'||!T.cands.length) return; T.stage='line';",
    """  if(a==='train-think-cands'&&T?.labItem&&T.stage==='cands'&&T.cands.length){ T.stage='threat'; T.arrowsList=null; T.c=new Chess(flipFen(T.p.fen)); T.state='play'; renderBoard(false); return renderPanel(); }
  if(a==='lab-nothreat'){ if(T?.stage!=='threat') return; T.threatGuess=null; T.stage='line'; T.frozen=T.p.fen; T.c=new Chess(T.p.fen); T.entered=[]; renderBoard(false); return renderPanel(); }
  if(a==='train-think-cands'){ if(T?.task!=='think'||T.stage!=='cands'||!T.cands.length) return; T.stage='line';""")
rep("function puzzleMove(from,to,promotion,dragged){\n  if(T?.task==='think' && T.state==='play'){\n",
    """function puzzleMove(from,to,promotion,dragged){
  if(T?.task==='think' && T.state==='play' && T.stage==='threat'){
    let mv; try{ mv=new Chess(flipFen(T.p.fen)).move({from,to,promotion}); }catch{ return renderBoard(false); }
    T.threatGuess=mv.from+mv.to+(mv.promotion||''); sound(mv); T.stage='line'; T.frozen=T.p.fen; T.c=new Chess(T.p.fen); T.entered=[]; renderBoard(false); renderPanel(); return;
  }
  if(T?.task==='think' && T.state==='play'){
""")
rep("""  const fb=T.steps.findIndex(x=>!x.ok), lineScore = fb<0 ? (T.entered.length>=Math.min(3,sol.length)?1:0.7) : fb/Math.max(1,T.entered.length)*0.6;""",
"""  const fb=T.steps.findIndex(x=>!x.ok), lineScore = fb<0 ? (T.entered.length>=Math.min(3,sol.length)?1:0.7) : fb/Math.max(1,T.entered.length)*0.6;
  // minaccia (solo laboratorio): la migliore mossa dell'avversario se toccasse a lui, se vince materiale o dà matto
  let threatScore=null;
  if(T.labItem){ const ff=flipFen(fen); let real=null, okSet=[];
    try{ const tr=await engine.search(ff,'go depth 12 movetime 1500'); if(T!==myT) return;
      const b=tr?.[0]; if(b){ const mv=new Chess(ff).move(uciObj(b.pv[0])); const gain=mv.captured?see(ff,b.pv[0]).net:0;
        if(b.s.mate>0||gain>=2) { real={u:b.pv[0], san:mv.san, mate:b.s.mate>0}; okSet=tr.filter(l=>lineCp(b.s)-lineCp(l.s)<=60).map(l=>l.pv[0]); } } }catch{}
    T.threatReal=real; threatScore = real ? (okSet.includes(T.threatGuess)?1:0) : (T.threatGuess==null?1:0.5); }""")
rep("  T.parts={cand:candScore, line:lineScore, eval:evalScore}; T.score=(candScore+lineScore+evalScore)/3;",
    "  T.parts={cand:candScore, line:lineScore, eval:evalScore, threat:threatScore}; T.score=threatScore==null?(candScore+lineScore+evalScore)/3:(candScore+lineScore+evalScore+threatScore)/4;")
rep("    if(T.stage==='cands') return bubble(`<span class=\"t\">1. Le tue candidate: tocca al ${side}</span>`,",
    """    if(T.stage==='threat') return bubble(`<span class="t">2. Che cosa minaccia l’avversario?</span>`, cdesc('Se toccasse a lui, che cosa giocherebbe? Muovi un suo pezzo, oppure tocca “Nessuna minaccia”.'), '<button type="button" class="cbtn" data-act="lab-nothreat">Nessuna minaccia</button>');
    if(T.stage==='cands') return bubble(`<span class="t">1. Le tue candidate: tocca al ${side}</span>`,""")
rep("""      +cdesc(`<b>${mk(P_.eval)} Valutazione:</b>""", """      +(P_.threat!=null?cdesc(`<b>${mk(P_.threat)} Minaccia:</b> ${T.threatReal?`l’avversario minacciava ${fig(T.threatReal.san)}${T.threatReal.mate?' (matto)':''}`:'nessuna minaccia concreta'}; tu hai indicato ${T.threatGuess?fig(uciToSan(flipFen(T.p.fen),T.threatGuess)):'nessuna minaccia'}.`):'')
      +cdesc(`<b>${mk(P_.eval)} Valutazione:</b>""")

# tutor: osserva -> minacce -> candidate -> indizio
rep("  if(T.blindHidden) return bubble(`<span class=\"t\">A memoria: tocca al ${side}</span>`,", """  if(T.tutor&&T.state==='play') return tutorHTML(side, helpB);
  if(T.blindHidden) return bubble(`<span class="t">A memoria: tocca al ${side}</span>`,""")
rep("/* ===== Pagine della piattaforma ===== */", r"""/* ===== Maestro: tutor passo per passo nei puzzle ===== */
function tutorFacts(){
  const fen=T.c.fen(), g=new Chess(fen), me=g.turn(), opp=me==='w'?'b':'w';
  const mine=g.moves({verbose:true}), checks=mine.filter(m=>/[+#]/.test(m.san)), caps=mine.filter(m=>m.captured);
  const hang=hangingAll(fen), myHang=hang.filter(q=>g.get(q)?.color===me), oppHang=hang.filter(q=>g.get(q)?.color===opp);
  const md=materialDiff(fen, me);
  const ff=flipFen(fen); let oppThreats=[]; try{ const og=new Chess(ff); oppThreats=og.moves({verbose:true}).filter(m=>/[+#]/.test(m.san)||(m.captured&&see(ff,m.from+m.to+(m.promotion||'')).net>0)).map(m=>m.san); }catch{}
  return {checks, caps, myHang, oppHang, md, oppThreats};
}
function tutorHTML(side, helpB){
  const f=tutorFacts(), st=T.tutor;
  const steps=[
    ['1. Che cosa noti?', `Materiale: ${f.md===0?'pari':f.md>0?`sei avanti di ${f.md}`:`sei indietro di ${-f.md}`}. Pezzi avversari che si possono vincere: ${f.oppHang.length?f.oppHang.join(', '):'nessuno a prima vista'}. Tuoi pezzi in presa: ${f.myHang.length?f.myHang.join(', '):'nessuno'}.`],
    ['2. Che cosa vuole l’avversario?', f.oppThreats.length?`Se toccasse a lui avrebbe ${f.oppThreats.length} mosse forzanti (scacchi o catture vincenti), per esempio ${f.oppThreats.slice(0,3).map(fig).join(', ')}. Tienile presenti: la tua mossa deve funzionare anche contro queste.`:'Non ha scacchi né catture vincenti: puoi pensare al tuo attacco.'],
    ['3. Le tue candidate', `Hai ${f.checks.length} ${f.checks.length===1?'scacco':'scacchi'} e ${f.caps.length} ${f.caps.length===1?'cattura':'catture'}. Elencale mentalmente e scegline al massimo tre da calcolare fino in fondo: prima le più forzanti.`],
    ['4. Un indizio', T.tutorHintTxt||'—'],
  ];
  const shown=steps.slice(0, Math.min(st, 4)).map(([t,x])=>cdesc(`<b>${t}</b> ${x}`)).join('');
  const nextB = st<3 ? '<button type="button" class="cbtn g" data-act="train-tutor">Passo successivo</button>' : st===3 ? '<button type="button" class="cbtn" data-act="train-tutor">Un indizio</button>' : '<button type="button" class="cbtn" data-act="train-hint">Quale pezzo?</button>';
  return bubble(`<span class="t">Maestro: tocca al ${side}</span>`, shown+cdesc('Quando hai deciso, gioca la mossa: Stockfish la verifica.'), nextB+'<button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
}
/* ===== Il mio maestro ===== */
function miniBoard(fen, arrows=[], flip=false){
  const g=new Chess(fen), sq=s0=>{ const f='abcdefgh'.indexOf(s0[0]), r=+s0[1]-1; return flip?[7-f,r]:[f,7-r]; };
  let out='';
  for(let y=0;y<8;y++) for(let x=0;x<8;x++) out+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${(x+y)%2?'#739552':'#ebecd0'}"/>`;
  for(const p of g.board().flat()) if(p){ const [x,y]=sq(p.square); out+=`<image href="${window.PIECES[p.color+p.type]}" x="${x}" y="${y}" width="1" height="1"/>`; }
  for(const a of arrows){ if(!a?.u) continue; const [x1,y1]=sq(a.u.slice(0,2)), [x2,y2]=sq(a.u.slice(2,4)); out+=`<line x1="${x1+.5}" y1="${y1+.5}" x2="${x2+.5}" y2="${y2+.5}" stroke="${a.c}" stroke-width=".16" stroke-linecap="round" opacity=".9"/><circle cx="${x2+.5}" cy="${y2+.5}" r=".2" fill="${a.c}"/>`; }
  return `<svg class="mini" viewBox="0 0 8 8" role="img" aria-label="Diagramma">${out}</svg>`;
}
function errorDetailHTML(e){
  const x=explainError({fen:e.fen, played:e.playedUci, bestPv:e.bestPv, replyPv:e.replyPv, wb:e.wb, wa:e.wa, cause:e.cause, evidence:e.evidence});
  const l=x.lesson&&ALESSONS.find(z=>z.id===x.lesson), flip=x.me==='b';
  const drillAct = x.drill.kind==='topic' ? `m-topic:${x.drill.topic}` : `train-skill:${x.drill.skill==='opening'?'eval':x.drill.skill}`;
  return `<div class="cardx" style="margin-top:6px">
    ${miniBoard(e.fen, [{u:e.playedUci,c:'#e0603c'},{u:e.bestPv?.[0],c:'#81b64c'}], flip)}
    <small style="color:var(--fg-3)">Rosso: la tua mossa. Verde: la migliore secondo Stockfish.</small>
    <div class="qa"><b>1–2. Hai giocato ${fig(x.playedSan)}; la migliore era ${fig(x.bestSan||'—')}</b><span>Linea migliore: ${fig(x.bestLine)}</span></div>
    <div class="qa"><b>3. Perché ${fig(x.playedSan)} è un errore</b><span>${fig(x.why)}</span></div>
    ${x.threat?`<div class="qa"><b>4. La minaccia che non hai visto</b><span>${fig(x.threat)}</span></div>`:''}
    ${x.idea?`<div class="qa"><b>5. L’idea da trovare</b><span>${fig(x.idea)}</span></div>`:''}
    <div class="qa"><b>6. Come ragionare</b><span>${x.reasoning.map(esc).join(' ')}</span></div>
    <div class="qa"><b>7. Il principio</b><span>${esc(x.principle)}</span></div>
    <div class="qa"><b>Causa probabile: ${esc(CAUSE_NAMES[e.cause]||'—')}</b><span>${esc((e.evidence||[]).join('; '))}. È una deduzione dalla posizione, non un giudizio su come hai pensato.</span></div>
    <div class="act"><button class="btn2" type="button" data-act="m-retry:${e.id}">8. Riprova la posizione</button>${l?`<button class="btn2 alt" type="button" data-act="lesson-open:${l.id}">9. Lezione: ${esc(l.title)}</button>`:''}<button class="btn2 alt" type="button" data-act="${drillAct}">10. Esercizi</button><button class="btn2 alt" type="button" data-act="m-game:${e.gi}:${e.ply}">Nella partita</button></div></div>`;
}
function maestroHTML(){
  const s=tstats(), now=Date.now(), errs=gameErrors().val.filter(e=>e.kind!=='gthreat');
  const tab=PG.maestroTab||'errori';
  const tabs=`<div class="tabs2">${[['errori','Errori spiegati'],['enc','Enciclopedia'],['lab','Laboratorio']].map(([k,n])=>`<button type="button" data-act="m-tab:${k}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>`;
  const head=`<div class="pg-h"><h1>Il mio maestro</h1><p>Stockfish 19 analizza le tue partite; il maestro spiega ogni errore e lo trasforma in lezione ed esercizi.</p></div>`;
  if(!errs.length&&tab!=='lab') return `<div class="pg">${head}${tabs}<div class="cardx"><h2>Nessuna partita da spiegare</h2><p>Importa un PGN o gioca una partita nel simulatore, poi analizzala. Metti “Tu” come nome del tuo colore (le partite giocate nell’app lo fanno da sole).</p><div class="act"><button class="btn2" type="button" data-act="games-import">Importa una partita</button><button class="btn2 alt" type="button" data-act="games-classic">Partita lenta</button></div></div></div>`;
  if(tab==='enc'){
    const lib=store.get('games')||[], g30=lib.filter(g=>(g.when||0)>=now-30*864e5).length, g60=lib.filter(g=>(g.when||0)>=now-60*864e5&&(g.when||0)<now-30*864e5).length;
    const enc=encyclopedia(errs, {recent:g30, before:g60}, now);
    const TR={migliora:['In miglioramento','g'], peggiora:['Più frequente','r'], stabile:['Stabile','a'], nuovo:['Nuovo','b'], fermo:['Non recente','']};
    return `<div class="pg">${head}${tabs}<p style="margin:0;color:var(--fg-2);font-size:14px">Ogni tipo di errore con quante volte compare, negli ultimi 30 giorni rispetto ai 30 precedenti (in proporzione alle partite giocate).</p>
      <div class="list2">${enc.map(r=>{ const [kind,key]=r.key.split(':'), name=kind==='causa'?CAUSE_NAMES[key]:TOPIC_NAMES[key], tr=TR[r.trend];
        const lid=kind==='causa'?CAUSE_LESSON[key]:TOPIC_LESSON[key];
        return `<div class="lrow"><span><b>${esc(name||key)}</b><small>${r.n} ${r.n===1?'volta':'volte'} in tutto · ${r.recent} negli ultimi 30 giorni${kind==='schema'?' (schema della mossa che non hai trovato)':''}</small><span style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><span class="chip2 ${tr[1]}">${tr[0]}</span>${lid?`<button type="button" class="chip2 b" data-act="lesson-open:${lid}">Lezione</button>`:''}${kind==='schema'?`<button type="button" class="chip2 g" data-act="m-topic:${key}">Esercizi</button>`:''}</span></span></div>`; }).join('')}</div></div>`;
  }
  if(tab==='lab'){
    const custom=s.lab||[];
    return `<div class="pg">${head}${tabs}<p style="margin:0;color:var(--fg-2);font-size:14px">Le posizioni più importanti delle tue partite. Per ognuna: candidate, minaccia avversaria, variante, valutazione. Solo alla fine vedi l’analisi di Stockfish.</p>
      <div class="list2">${errs.slice().sort((a,b)=>b.when-a.when).slice(0,30).map(e=>`<button type="button" class="lrow" data-act="lab-start:${e.id}"><span><b>${esc(e.label)}, mossa ${e.n}</b><small>Prima di ${fig(e.played)} · ${esc(CAUSE_NAMES[e.cause]||'')}</small></span><span class="go">›</span></button>`).join('')}
      ${custom.map((c,k)=>`<button type="button" class="lrow" data-act="lab-custom:${k}"><span><b>${esc(c.label||'Posizione salvata')}</b><small>Aggiunta dalla revisione</small></span><span class="go">›</span></button>`).join('')}</div>
      <div class="note2">Per aggiungere una posizione qualsiasi: apri una partita in revisione, vai alla mossa e tocca “＋ Laboratorio”.</div></div>`;
  }
  // errori spiegati, per partita
  const byG={}; for(const e of errs) (byG[e.label+'|'+e.when] ??= []).push(e);
  const groups=Object.entries(byG).sort((a,b)=>b[1][0].when-a[1][0].when);
  return `<div class="pg">${head}${tabs}${groups.map(([k,es])=>`<section class="cardx"><h2>${esc(es[0].label)}</h2><small style="color:var(--fg-3)">${new Date(es[0].when).toLocaleDateString('it-IT')} · ${es.length} ${es.length===1?'errore':'errori'}</small>
    <div class="list2">${es.sort((a,b)=>a.ply-b.ply).map(e=>`<button type="button" class="lrow" data-act="m-open:${e.id}"><span><b>Mossa ${e.n}: ${fig(e.played)}</b><small>${esc(CAUSE_NAMES[e.cause]||'')} · ${CL[e.cls]?.n||''}</small></span><span class="go">${PG.open===e.id?'⌄':'›'}</span></button>${PG.open===e.id?errorDetailHTML(e):''}`).join('')}</div></section>`).join('')}</div>`;
}
async function startTopic(topic){
  await loadLearn(); const items=(LEARN.tactic?.[topic]||[]); if(!items.length) return toast('Nessun esercizio su questo schema');
  const s=tstats(), fresh=items.filter(x=>!s.seen.includes('A'+(x.id||x.fen))), it=(fresh.length?fresh:items)[Math.floor(Math.random()*Math.min(6,(fresh.length?fresh:items).length))];
  s.seen.push('A'+(it.id||it.fen)); saveStats(s);
  startPuzzle({fen:it.fen, moves:it.moves, accept:it.accept||[], setup:false, id:'A'+(it.id||it.fen), d:it.d, rating:it.d}, 'puzzle', {topicLoop:topic});
}
function startLab(item){
  flushPending();
  T={mode:'puzzle', task:'think', labItem:true, p:{fen:item.fen, moves:item.pv||[], setup:false, id:'K'+item.fen}, c:new Chess(item.fen), cands:[], entered:[], stage:'cands', state:'play', labSrc:item};
  flipped=new Chess(item.fen).turn()==='b'; enterTrain('puzzle');
}
/* ===== Pagine della piattaforma ===== */""")

# azioni del maestro e del tutor
rep("function act(a){\n", """function act(a){
  if(a.startsWith('m-tab:')){ PG={...PG, maestroTab:a.slice(6)}; return renderPanel(); }
  if(a.startsWith('m-open:')){ PG={...PG, open:PG.open===a.slice(7)?null:a.slice(7)}; return renderPanel(); }
  if(a.startsWith('m-retry:')){ const e=gameErrors().val.find(x=>x.id===a.slice(8)); if(e) startPuzzle(e.p,'puzzle',{gameItem:e}); return; }
  if(a.startsWith('m-topic:')) return startTopic(a.slice(8));
  if(a.startsWith('m-game:')){ const [,gi,pl]=a.split(':'); const g=(store.get('games')||[])[+gi]; if(g){ loadEntry(g); setTimeout(()=>{ try{ setTab('rev'); go(+pl,false); }catch{} },50); } return; }
  if(a.startsWith('lab-start:')){ const e=gameErrors().val.find(x=>x.id===a.slice(10)); if(e) startLab({fen:e.fen, pv:(e.bestPv||[]).slice(0,5), label:e.label}); return; }
  if(a.startsWith('lab-custom:')){ const c=(tstats().lab||[])[+a.slice(11)]; if(c) startLab(c); return; }
  if(a==='lab-add'){ if(!R) return; const s=tstats(), fen=R.fens[ply], h=R.headers||{}; s.lab=[...(s.lab||[]).filter(x=>x.fen!==fen), {fen, pv:(R.an[ply]?.[0]?.pv||[]).slice(0,5), label:`${h.White||'Bianco'} – ${h.Black||'Nero'}, dopo ${ply?R.moves[ply-1].san:'l’inizio'}`, at:Date.now()}].slice(-60); saveStats(s); return toast('Posizione aggiunta al Laboratorio (Il mio maestro)'); }
""")
rep("  if(a==='train-next' && T?.lessonRun) return lessonAdvance();", """  if(a==='train-next' && T?.lessonRun) return lessonAdvance();
  if(a==='train-next' && T?.topicLoop) return startTopic(T.topicLoop);
  if(a==='train-next' && T?.labItem) return navTo('maestro');
  if(a==='train-tutor'){ if(!T||T.state!=='play') return; T.tutor=(T.tutor||0)+1; if(T.tutor===4){ T.tutorHint=true; T.tutorHintTxt=hintMotif(T.c.fen(), T.p.moves[T.idx])||'cerca fra le mosse forzanti: scacchi e catture'; } return renderPanel(); }""")
# il tutor conta come aiuto parziale: risolto con l'indizio = voto "a fatica"
rep("  if(ok && score>=1 && P.card){ T.pending=P; T.askConf=true; return; }   // prima chiedo quanto eri sicuro",
    "  if(T.tutorHint&&ok){ P.rec.score=0.6; P.attempts=2; }\n  if(ok && P.rec.score>=1 && P.card){ T.pending=P; T.askConf=true; return; }   // prima chiedo quanto eri sicuro")
rep("    const g=gradeAttempt({ok:P.rec.score>0, ms:r.ms, attempts:1, hint:P.hint, conf, expected:P.card.meta.exp});",
    "    const g=gradeAttempt({ok:P.rec.score>0, ms:r.ms, attempts:P.attempts||1, hint:P.hint, conf, expected:P.card.meta.exp});")
open(p,'w').write(s); print('ok')
