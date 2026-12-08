import re,sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,old[:90]); sys.exit(1)
    s=s.replace(old,new)

# import
rep("import { MASTER_GAMES, gameMoves,", "import { numbered as lineNum, fenAfter, visQuestion, VIS_STEPS, nextVisLevel, LINE_LEVELS, nextLineLevel, commonPrefix, lineVerdict, linePair, lineCp, PIECE_IT } from './src/train/calcdia.js';\nimport { MASTER_GAMES, gameMoves,")

# CSS
rep(".answers{display:grid;", """.lsteps{display:flex;flex-wrap:wrap;gap:4px;margin-top:6px}.lsteps span{border-radius:6px;padding:3px 7px;font-weight:800;font-size:13px;background:#eeece9;color:#312e2b}.lsteps .ok{background:#e3efd6;color:#3d6b1f}.lsteps .bad{background:#f8dcd7;color:#a3321f}.lsteps .pend{opacity:.55}
.vq{font-weight:800;font-size:15px;color:#312e2b;margin-top:8px}
.lpair{display:flex;flex-direction:column;gap:6px;margin-top:6px}.lpair div{display:flex;gap:8px;align-items:baseline;background:#f1efec;border-radius:6px;padding:6px 8px;font-weight:800;font-size:14px;color:#312e2b}.lpair b{flex:none;width:22px;height:22px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:12px}.lpair small{margin-left:auto;font-weight:700;color:#6b6966;white-space:nowrap}
.answers{display:grid;""")

# board: frozen diagram + numbered arrows
rep("  const pos=new Chess(TRAIN_BOARD.has(view)&&T?.showFen&&T.state==='memo' ? T.showFen : curFen());",
    "  const frozenB = TRAIN_BOARD.has(view)&&T?.frozen;\n  const pos=new Chess(frozenB ? T.frozen : TRAIN_BOARD.has(view)&&T?.showFen&&T.state==='memo' ? T.showFen : curFen());")
rep("  else if(TRAIN_BOARD.has(view)){ if(T?.c){ const h=T.c.history({verbose:true});",
    "  else if(TRAIN_BOARD.has(view)){ if(T?.c&&!frozenB){ const h=T.c.history({verbose:true});")
rep("    if(!(TRAIN_BOARD.has(view)&&T?.blindHidden)) for(const s of SEL.targets)",
    "    if(!(TRAIN_BOARD.has(view)&&(T?.blindHidden||T?.frozen))) for(const s of SEL.targets)")
rep("  $('arrows').innerHTML = (threat ?",
    "  if(TRAIN_BOARD.has(view)&&T?.vmark) for(const [sq,c] of Object.entries(T.vmark)) setHl(sq,c);\n  $('arrows').innerHTML = (TRAIN_BOARD.has(view)&&T?.arrowsList ? T.arrowsList.map(a=>numArrow(a.u,a.c,a.n)).join('') : '') + (threat ?")
rep("function arrowSVG(a,b,color){",
    """function numArrow(u,color,label){
  const [x,y]=sqXY(u.slice(0,2));
  return arrowSVG(u.slice(0,2),u.slice(2,4),color)+(label!=null?`<g><circle cx="${x+.2}" cy="${y+.2}" r=".19" fill="${color}" stroke="#fff" stroke-width=".03"/><text x="${x+.2}" y="${y+.21}" text-anchor="middle" dominant-baseline="central" font-family="Figtree,Arial,sans-serif" font-weight="900" font-size=".24" fill="#fff">${label}</text></g>`:'');
}
function arrowSVG(a,b,color){""")

# pointer: vis taps, no drag on frozen board
rep("    if(T?.task==='hawk'){ if(T.state==='tap'){",
    "    if(T?.task==='vis'||T?.task==='pick'){ if(T.task==='vis'&&T.state==='answer'&&T.q.kind==='where'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq) visAnswer(sq); } return; }\n    if(T?.task==='hawk'){ if(T.state==='tap'){")
rep("    const el=pieceEls[sq]; if(el){ drag=", "    const el=pieceEls[sq]; if(el&&!(TRAIN_BOARD.has(view)&&T?.frozen)){ drag=")

# names
rep("const SKILL_NAMES={threat:'Minacce',exchange:'Scambi',hawk:'Occhio di falco',calc:'Calcolo',convert:'Conversione',cands:'Candidate',eval:'Valutazione',recall:'Memoria'};",
    "const SKILL_NAMES={threat:'Minacce',exchange:'Scambi',hawk:'Occhio di falco',calc:'Calcolo',convert:'Conversione',cands:'Candidate',eval:'Valutazione',recall:'Memoria',line:'Calcolo lungo',vis:'Visualizzazione',pick:'Scelta della linea'};\nlet LINES=null; async function loadLines(){ return LINES ??= await loadJSON('lines.json'); }")
rep("    if(k==='calc'&&okk) s.blindOk=(s.blindOk||0)+1;", "    if((k==='calc'||k==='line'||k==='vis')&&okk) s.blindOk=(s.blindOk||0)+1;")

# puzzleMove intercept
rep("function puzzleMove(from,to,promotion,dragged){\n",
    """function puzzleMove(from,to,promotion,dragged){
  if(T?.task==='line' && T.state==='play'){
    if(T.entered.length>=12) return renderBoard(false);
    let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
    T.entered.push(mv.from+mv.to+(mv.promotion||'')); sound(mv); lineArrows(); renderBoard(false); renderPanel(); return;
  }
""")

# startSkill branches
rep("  const fens=(await allItems()).map(x=>x.fen).concat((await loadPuzzles()).map(x=>x.fen));\n  if(type==='exchange'){",
    """  if(type==='line') return startLine(extra);
  if(type==='vis') return startVis(extra);
  if(type==='pick') return startPick(extra);
  const fens=(await allItems()).map(x=>x.fen).concat((await loadPuzzles()).map(x=>x.fen));
  if(type==='exchange'){""")

# new functions before isMine
rep("function isMine(color){", r"""/* ---- Calcolo sui diagrammi: la scacchiera resta ferma ---- */
const ARC={own:'rgba(92,139,176,.9)',opp:'rgba(224,120,60,.9)',ok:'rgba(129,182,76,.92)',bad:'rgba(224,80,60,.92)'};
function lineArrows(){
  if(!T) return;
  T.arrowsList=T.entered.map((u,i)=>{ const st=T.steps?.[i]; return {u, c: st ? (st.ok?ARC.ok:ARC.bad) : (i%2===0?ARC.own:ARC.opp), n: Math.floor(i/2)+1}; });
}
async function startLine(extra={}){
  const s=tstats(), L=await loadLines(); if(!L.length) return startSkill('calc',extra);
  const lv=LINE_LEVELS[s.lineSt?.lvl||0], seen=new Set(s.seen);
  let pool=L.filter(x=>lv.plies.includes(x.plies)&&!seen.has('L'+x.fen)); if(!pool.length) pool=L.filter(x=>lv.plies.includes(x.plies)); if(!pool.length) pool=L;
  const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push('L'+it.fen); saveStats(s);
  T={mode:'puzzle', task:'line', p:{fen:it.fen, moves:it.line, setup:false, id:'L'+it.fen}, c:new Chess(it.fen), frozen:it.fen, entered:[], state:'play', mate:it.mate, lvl:lv, ...extra};
  flipped=new Chess(it.fen).turn()==='b'; enterTrain('puzzle');
}
async function judgePly(fen,u){
  const r=await engine.search(fen,'go depth 12 movetime 1500'); if(!r?.length) return null;
  let l=r.find(x=>x.pv[0]===u); if(!l){ const r2=await engine.search(fen,`go depth 12 movetime 1500 searchmoves ${u}`); l=r2?.[0]; }
  if(!l) return null;
  const loss=lineCp(r[0].s)-lineCp(l.s);
  return {ok: loss<=60 || (r[0].s.mate>0&&l.s.mate>0), best:r[0].pv[0]};
}
async function checkLine(){
  if(!T||T.task!=='line'||T.state!=='play'||!T.entered.length) return;
  const myT=T, sol=T.p.moves, k=commonPrefix(T.entered,sol);
  T.state='check'; T.steps=T.entered.map((u,i)=>i<k?{u,own:i%2===0,ok:true}:null); renderPanel();
  if(k<T.entered.length){
    if(!(await ensureEngine())){ for(let i=k;i<T.entered.length;i++) T.steps[i]={u:T.entered[i],own:i%2===0,ok:false}; }
    else { const g=new Chess(T.p.fen); for(let i=0;i<k;i++) g.move(uciObj(T.entered[i]));
      for(let i=k;i<T.entered.length;i++){ if(T!==myT) return; const u=T.entered[i], j=await judgePly(g.fen(),u); if(T!==myT) return;
        T.steps[i]={u,own:i%2===0,ok:!!j?.ok,best:j?.best}; g.move(uciObj(u)); lineArrows(); renderBoard(false); renderPanel(); } }
  }
  T.verdict=lineVerdict(T.p.fen,T.steps,sol); T.state='solved'; T.failed=!T.verdict.ok;
  const s=tstats(); s.lineSt=nextLineLevel(s.lineSt,T.verdict.ok); saveStats(s); recordResult(T.verdict.ok);
  lineArrows(); renderBoard(false); renderPanel();
}
function animateLine(fen, ucis){
  if(!T) return; const myT=T; T.frozen=null; T.arrowsList=null; T.vmark=null; T.c=new Chess(fen); T.playing=true; T.lastMv=null; renderBoard(false); renderPanel();
  let i=0; const step=()=>{ if(T!==myT) return; if(i>=ucis.length){ T.playing=false; renderPanel(); return; }
    let mv; try{ mv=T.c.move(uciObj(ucis[i++])); }catch{ T.playing=false; return renderPanel(); } T.lastMv=mv; sound(mv); renderBoard(true); setTimeout(step,750); };
  setTimeout(step,400);
}
function masterSegment(n){
  const g=MASTER_GAMES[Math.floor(Math.random()*MASTER_GAMES.length)], mv=gameMoves(g); if(!mv||mv.length<n+8) return null;
  const i=6+Math.floor(Math.random()*(mv.length-n-6)); return {fen:mv[i].before, line:mv.slice(i,i+n).map(m=>m.from+m.to+(m.promotion||'')), src:`${g.white} – ${g.black}, ${g.year}`};
}
async function startVis(extra={}){
  const s=tstats(), n=VIS_STEPS[Math.min(s.visLvl||0,VIS_STEPS.length-1)], L=await loadLines();
  let seg=null, q=null;
  for(let t=0;t<30&&!q;t++){
    if(Math.random()<0.5||n>9){ seg=masterSegment(n); }
    else { const pool=L.filter(x=>x.plies>=n); const it=pool[Math.floor(Math.random()*pool.length)]; seg=it?{fen:it.fen,line:it.line.slice(0,n)}:masterSegment(n); }
    if(seg) q=visQuestion(seg.fen, seg.line);
  }
  if(!q) return startSkill('calc',extra);
  T={mode:'puzzle', task:'vis', p:{fen:seg.fen, moves:[], setup:false}, c:new Chess(seg.fen), frozen:seg.fen, line:seg.line, src:seg.src, q, n, state:'answer', ...extra};
  flipped=false; enterTrain('puzzle');
}
function visAnswer(a){
  if(!T||T.task!=='vis'||T.state!=='answer') return;
  const q=T.q, ok = q.kind==='where' ? a===q.answer : +a===q.answer;
  T.given=a; T.state='solved'; T.failed=!ok;
  if(q.kind==='where'){ T.vmark={[q.answer]:'rgba(129,182,76,.85)'}; if(!ok) T.vmark[a]='rgba(224,80,60,.8)'; }
  else if(q.kind==='what') T.vmark={[q.sq]:'rgba(92,139,176,.85)'};
  const s=tstats(); s.visLvl=nextVisLevel(s.visLvl||0,ok); saveStats(s); recordResult(ok); sound(ok?{san:'x',captured:'p'}:null); renderBoard(false); renderPanel();
}
async function startPick(extra={}){
  const L=(await loadLines()).filter(x=>x.plies>=3), motifs=await loadMotifs();
  const pool=L.map(x=>x.fen).concat(motifs.map(x=>x.fen));
  T={mode:'puzzle', task:'pick', p:{fen:pool[0]||START_FEN, moves:[], setup:false}, c:new Chess(pool[0]||START_FEN), frozen:pool[0]||START_FEN, state:'wait', ...extra}; flipped=false; enterTrain('puzzle');
  const myT=T; if(!(await ensureEngine())){ T.state='noengine'; return renderPanel(); }
  for(let t=0;t<6;t++){
    const f=pool[Math.floor(Math.random()*pool.length)]; const r=await engine.search(f,'go depth 13 movetime 2500'); if(T!==myT) return;
    const pair=r&&linePair(r,4); if(!pair) continue;
    Object.assign(T,{p:{fen:f,moves:[],setup:false}, c:new Chess(f), frozen:f, pair, state:'choice'}); flipped=new Chess(f).turn()==='b';
    T.arrowsList=[{u:pair.a.pv[0],c:ARC.own,n:'A'},{u:pair.b.pv[0],c:ARC.opp,n:'B'}];
    buildSquares(); renderBoard(false); renderPlayers(); renderPanel(); return;
  }
  T.state='noengine'; renderPanel();
}
function pickAnswer(i){
  if(!T||T.task!=='pick'||T.state!=='choice') return;
  const ok=+i===T.pair.better; T.given=+i; T.state='solved'; T.failed=!ok; recordResult(ok); renderPanel();
}
function lineCoach(){
  const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero';
  const chips=(ucis,steps,fen)=>{ const g=new Chess(fen); let n=g.moveNumber(), w=g.turn()==='w';
    return `<div class="lsteps">${ucis.map((u,i)=>{ let san; try{ san=g.move(uciObj(u)).san; }catch{ san=u; } const lab=(w?n+'. ':i===0?n+'… ':'')+san; if(!w) n++; w=!w;
      const st=steps?.[i]; return `<span class="${st?(st.ok?'ok':'bad'):steps?'pend':''}">${fig(lab)}${st?(st.ok?' ✓':' ✗'):''}</span>`; }).join('')||'<span class="pend">nessuna mossa</span>'}</div>`; };
  if(T.task==='line'){
    if(T.state==='play') return bubble(`<span class="t">Calcola fino in fondo: tocca al ${side}</span>`,
      cdesc(`La scacchiera resta ferma. Inserisci tutta la variante, le tue mosse <b style="color:#5c8bb0">in blu</b> e le risposte dell’avversario <b style="color:#e0783c">in arancione</b>, finché ${T.mate?'non dai matto':'non hai vinto materiale'}. Livello: ${T.lvl.n}.`)+chips(T.entered,null,T.p.fen),
      `<button type="button" class="cbtn" data-act="train-line-undo" ${T.entered.length?'':'disabled'}>Annulla</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button><button type="button" class="cbtn g" data-act="train-line-go" ${T.entered.length?'':'disabled'}>Verifica</button>`);
    if(T.state==='check') return bubble('<span class="t">Stockfish controlla la tua variante…</span>', chips(T.entered,T.steps,T.p.fen));
    const v=T.verdict, bad=v&&v.firstBad>=0?T.steps[v.firstBad]:null;
    let why='';
    if(T.shownSol) why='Ecco la variante giusta. Riguardala sulla scacchiera, poi prova a ricostruirla a occhi chiusi.';
    else if(v.ok) why=v.mate?'Matto calcolato dal diagramma, senza muovere i pezzi.':'Variante giusta fino in fondo.';
    else if(bad) why=`${bad.own?'La tua mossa':'La risposta che hai previsto'} ${fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,v.firstBad)),bad.u))} non va: ${bad.own?'meglio':'l’avversario si difende meglio con'} ${bad.best?fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,v.firstBad)),bad.best)):'un’altra mossa'}.`;
    else why=`Giusto finché arrivi, ma la variante non è finita: servono ${v.need} mosse tue, ne hai calcolate ${v.own}. Calcola sempre fino a una posizione chiara.`;
    return bubble(`${icon(T.shownSol?'book':v.ok?'brilliant':bad?'mistake':'good',24)}<span class="t">${T.shownSol?'Soluzione':v.ok?'Calcolato!':bad?'Errore nella variante':'Quasi'}</span>`,
      (T.shownSol?'':chips(T.entered,T.steps,T.p.fen))+cdesc(why)+cdesc(`Soluzione: ${fig(lineNum(T.p.fen,T.p.moves))}`)+cdesc(`Livello ${LINE_LEVELS[tstats().lineSt?.lvl||0].n}: ${LINE_LEVELS[tstats().lineSt?.lvl||0].plies.join(' o ')} semimosse.`),
      `<button type="button" class="cbtn" data-act="train-line-show" ${T.playing?'disabled':''}>Guarda la variante</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='vis'){
    const q=T.q, txt=lineNum(T.p.fen,T.line), pn=c=>c?`${c[0]==='w'?'Bianco':'Nero'}: ${PIECE_IT[c[1]]}`:'Vuota';
    const pieceTxt=c=>`il ${c[0]==='w'?'':''}${({p:'pedone',n:'cavallo',b:'alfiere',r:'la torre',q:'la donna',k:'re'})[c[1]]}`.replace('il la ','la ');
    const col=c=>c[0]==='w'?'bianco':'nero', colF=c=>c[0]==='w'?'bianca':'nera';
    const fem=c=>/[rq]/.test(c[1]);
    let ask='';
    if(q.kind==='where') ask=`Dove si trova ora ${pieceTxt(q.piece)} ${fem(q.piece)?colF(q.piece):col(q.piece)} che era in ${q.sq}? Tocca la casa.`;
    if(q.kind==='what') ask=`Alla fine della variante, cosa c’è in ${q.sq}?`;
    if(q.kind==='legal') ask=`Alla fine tocca al ${q.side==='w'?'Bianco':'Nero'}. Può giocare ${fig(({p:'',n:'N',b:'B',r:'R',q:'Q',k:'K'})[q.move.piece[1]])}${q.move.from}–${q.move.to}?`;
    if(q.kind==='material') ask='Alla fine della variante, chi ha più materiale?';
    const head=cdesc(`Variante di ${T.n} semimosse${T.src?` (${esc(T.src)})`:''}. Seguila in testa sul diagramma, senza muovere i pezzi.`)+`<div class="calcline">${fig(txt)}</div><div class="vq">${ask}</div>`;
    const opts=q.kind==='what'?q.choices.map(pn):q.choices||[];
    if(T.state==='answer') return bubble('<span class="t">Visualizza la variante</span>', head+(q.kind==='where'?'':`<div class="answers" style="grid-template-columns:repeat(${Math.min(opts.length,4)},1fr)">${opts.map((o,i)=>`<button type="button" class="cbtn" data-act="train-visans:${i}">${esc(o)}</button>`).join('')}</div>`));
    const right = q.kind==='where'?q.answer : q.kind==='material' ? `${opts[q.answer].toLowerCase()} (${q.diff>0?'+':''}${q.diff})` : opts[q.answer].toLowerCase();
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No':'Giusto'}: ${esc(String(right))}</span>`, head+cdesc(`Prossima variante: ${VIS_STEPS[Math.min(tstats().visLvl||0,VIS_STEPS.length-1)]} semimosse. Guardala sulla scacchiera per controllare dove hai perso il filo.`),
      `<button type="button" class="cbtn" data-act="train-vis-show" ${T.playing?'disabled':''}>Guarda la variante</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='pick'){
    if(T.state==='wait') return bubble('<span class="t">Stockfish prepara due varianti…</span>', cdesc('Una è buona, l’altra no. Dovrai calcolarle entrambe dal diagramma.'));
    if(T.state==='noengine') return bubble('<span class="t">Stockfish non è disponibile</span>', cdesc('Questo esercizio ha bisogno del motore. Riprova tra poco.'), '<button type="button" class="cbtn g" data-act="train-hub">Allenamenti</button>');
    const P_=T.pair, turn=new Chess(T.p.fen).turn(), side=turn==='w'?'Bianco':'Nero';
    const row=(k,l,c)=>`<div><b style="background:${c}">${k}</b><span>${fig(lineNum(T.p.fen,l.pv))}</span>${T.state==='solved'?`<small>${fmtEval(scoreWhite(l,turn))}</small>`:''}</div>`;
    const lines=`<div class="lpair">${row('A',P_.a,ARC.own)}${row('B',P_.b,ARC.opp)}</div>`;
    if(T.state==='choice') return bubble(`<span class="t">Tocca al ${side}: quale variante è migliore?</span>`, cdesc('Calcolale entrambe in testa fino all’ultima mossa e confronta le posizioni finali: materiale, re, minacce.')+lines+`<div class="answers" style="grid-template-columns:1fr 1fr"><button type="button" class="cbtn" data-act="train-lp:0">Variante A</button><button type="button" class="cbtn" data-act="train-lp:1">Variante B</button></div>`);
    const bk=P_.better===0?'A':'B';
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No: è migliore la '+bk:'Giusto: la '+bk+' è migliore'}</span>`, lines+cdesc('Valutazioni di Stockfish dal punto di vista del Bianco. Guarda la variante migliore sulla scacchiera per capire dove l’altra crolla.'),
      `<button type="button" class="cbtn" data-act="train-lp-show" ${T.playing?'disabled':''}>Guarda la ${bk}</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  return '';
}
function isMine(color){""")

# coach dispatch
rep("  if(T.task==='eval'){\n    const side=new Chess(T.p.fen).turn()==='w'?'al Bianco':'al Nero';",
    "  if(T.task==='line'||T.task==='vis'||T.task==='pick') return lineCoach();\n  if(T.task==='eval'){\n    const side=new Chess(T.p.fen).turn()==='w'?'al Bianco':'al Nero';")

# actions
rep("  if(a==='train-cands-go') return compareCands();",
    """  if(a==='train-cands-go') return compareCands();
  if(a==='train-line-undo'){ if(T?.task==='line'&&T.state==='play'&&T.entered.length){ T.entered.pop(); T.c.undo(); lineArrows(); renderBoard(false); renderPanel(); } return; }
  if(a==='train-line-go') return checkLine();
  if(a==='train-solution' && T?.task==='line'){ if(T.state!=='play') return; T.shownSol=true; T.failed=true; T.verdict={ok:false,firstBad:-1}; T.state='solved'; const s=tstats(); s.lineSt=nextLineLevel(s.lineSt,false); saveStats(s); recordResult(false); return animateLine(T.p.fen,T.p.moves); }
  if(a==='train-line-show'){ if(T?.task!=='line'||T.playing) return; return animateLine(T.p.fen, T.verdict?.ok?T.entered:T.p.moves); }
  if(a.startsWith('train-visans:')) return visAnswer(a.slice(13));
  if(a==='train-vis-show'){ if(T?.task!=='vis'||T.playing) return; return animateLine(T.p.fen,T.line); }
  if(a.startsWith('train-lp:')) return pickAnswer(a.slice(9));
  if(a==='train-lp-show'){ if(T?.task!=='pick'||T.playing) return; const b=T.pair.better===0?T.pair.a:T.pair.b; return animateLine(T.p.fen,b.pv); }""")

# hub cards
rep("    </div><div class=\"subh\">Palestra delle abilità</div>",
    """    </div><div class="subh">Calcolo sui diagrammi</div><div class="hint" style="margin-top:-2px">Come nei libri di calcolo: la scacchiera non si muove, la variante la giochi solo in testa. È l’allenamento che fa vedere più lontano in partita.</div><div class="tcards">
    ${card('train-skill:line',icon('brilliant',28),'#24394d','Calcola fino in fondo',`Inserisci tutta la variante sul diagramma fermo, mosse tue e risposte. Stockfish la controlla mossa per mossa. Livello: <b>${LINE_LEVELS[s.lineSt?.lvl||0].n}</b>`)}
    ${card('train-skill:vis',icon('great',28),'#1d4f4c','Visualizza la variante',`Leggi una variante e rispondi: dov’è finito il pezzo, cosa c’è su quella casa, quella mossa è possibile? Ora: <b>${VIS_STEPS[Math.min(s.visLvl||0,VIS_STEPS.length-1)]} semimosse</b>`)}
    ${card('train-skill:pick',icon('excellent',28),'#3a4a22','Quale variante è migliore?','Due varianti dallo stesso diagramma: calcolale entrambe e scegli quella che funziona.')}
    </div><div class="subh">Palestra delle abilità</div>""")

# causes map
rep("({threat:'Cosa minaccia?',exchange:'Conta gli scambi',hawk:'Occhio di falco',calc:'Calcolo a mente',eval:'Valuta la posizione',cands:'Mosse candidate'})",
    "({threat:'Cosa minaccia?',exchange:'Conta gli scambi',hawk:'Occhio di falco',calc:'Calcolo a mente',line:'Calcola fino in fondo',eval:'Valuta la posizione',cands:'Mosse candidate'})")

# test hook
rep("smart:T.smart||null}:null; // lettura per i test", "smart:T.smart||null,entered:T.entered||null,q:T.q||null,pair:T.pair||null,steps:T.steps||null,verdict:T.verdict||null}:null; // lettura per i test")
open(p,'w').write(s); print('ok')
