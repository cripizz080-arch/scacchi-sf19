import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

# input sulla scacchiera
rep("function puzzleMove(from,to,promotion,dragged){\n", """function puzzleMove(from,to,promotion,dragged){
  if(T?.task==='think' && T.state==='play'){
    if(T.stage==='cands'){ const u=from+to+(promotion||''); if(!T.cands.includes(u)&&T.cands.length<3){ T.cands.push(u); try{ sound(new Chess(T.p.fen).move({from,to,promotion})); }catch{} }
      T.arrowsList=T.cands.map((x,i)=>({u:x,c:ARC.own,n:i+1})); renderBoard(false); renderPanel(); return; }
    if(T.stage==='line'){ if(T.entered.length>=10) return renderBoard(false); let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
      T.entered.push(mv.from+mv.to+(mv.promotion||'')); sound(mv); lineArrows(); renderBoard(false); renderPanel(); return; }
  }
""")
rep("  if(a==='train-line-undo'){ if(T?.task==='line'&&T.state==='play'&&T.entered.length){",
    "  if(a==='train-line-undo'){ if((T?.task==='line'||(T?.task==='think'&&T.stage==='line'))&&T.state==='play'&&T.entered.length){")
rep("  if(a==='train-line-go') return checkLine();", """  if(a==='train-line-go') return checkLine();
  if(a==='train-think-cands'){ if(T?.task!=='think'||T.stage!=='cands'||!T.cands.length) return; T.stage='line'; T.frozen=T.p.fen; T.c=new Chess(T.p.fen); T.entered=[]; T.arrowsList=null; renderBoard(false); return renderPanel(); }
  if(a==='train-think-line'){ if(T?.task!=='think'||T.stage!=='line'||!T.entered.length) return; T.stage='eval'; T.state='choice'; return renderPanel(); }
  if(a.startsWith('train-think-eval:')){ if(T?.task!=='think'||T.stage!=='eval') return; T.given=+a.slice(17); return checkThink(); }""")
rep("async function judgePly(fen,u){", r"""/* ---- Processo completo: candidate -> variante -> valutazione, poi confronto con Stockfish ---- */
async function startThink(extra={}){
  flushPending();
  const s=tstats(), cm=s.model?.calculation?.mu??900, want=cm<1000?[3]:cm<1250?[5]:[7,9];
  const L=(await loadLines()).filter(x=>x.plies>=3), seen=new Set(s.seen);
  let pool=L.filter(x=>want.includes(x.plies)&&!seen.has('K'+x.fen)); if(!pool.length) pool=L.filter(x=>!seen.has('K'+x.fen)); if(!pool.length) pool=L;
  if(!pool.length) return false;
  const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push('K'+it.fen); saveStats(s);
  T={mode:'puzzle', task:'think', p:{fen:it.fen, moves:it.line, setup:false, id:'K'+it.fen}, c:new Chess(it.fen), cands:[], entered:[], stage:'cands', state:'play', ...extra};
  flipped=new Chess(it.fen).turn()==='b'; enterTrain('puzzle'); return true;
}
async function checkThink(){
  const myT=T; T.stage='check'; T.state='check'; renderPanel();
  if(!(await ensureEngine())){ T.stage='solved'; T.state='solved'; T.noEngine=true; return renderPanel(); }
  const fen=T.p.fen, turn=new Chess(fen).turn();
  const root=await engine.search(fen,'go depth 14 movetime 2500'); if(T!==myT) return;
  T.top=(root||[]).slice(0,3).map(l=>l.pv[0]); T.topLines=(root||[]).slice(0,3);
  const cs=candidatesScore(T.cands, T.top); T.cs=cs; const candScore=cs.bestFound?1:cs.found?0.5:0;
  // la variante: uguale alla soluzione finché coincide, poi ogni semimossa giudicata da Stockfish
  const sol=T.p.moves, k=commonPrefix(T.entered, sol), g=new Chess(fen); for(let i=0;i<k;i++) g.move(uciObj(T.entered[i]));
  T.steps=T.entered.map((u,i)=>i<k?{u,own:i%2===0,ok:true}:null);
  for(let i=k;i<T.entered.length;i++){ const j=await judgePly(g.fen(),T.entered[i]); if(T!==myT) return; T.steps[i]={u:T.entered[i],own:i%2===0,ok:!!j?.ok,best:j?.best}; g.move(uciObj(T.entered[i])); }
  const fb=T.steps.findIndex(x=>!x.ok), lineScore = fb<0 ? (T.entered.length>=Math.min(3,sol.length)?1:0.7) : fb/Math.max(1,T.entered.length)*0.6;
  // la valutazione della posizione finale della TUA variante
  const endFen=g.fen(); const eg=new Chess(endFen);
  let ev; if(eg.isCheckmate()) ev={mate:eg.turn()==='w'?-1:1}; else { const r=await engine.search(endFen,'go depth 12 movetime 1500'); if(T!==myT) return; ev=r?.[0]?scoreWhite(r[0],eg.turn()):{cp:0}; }
  T.endEv=ev; const b=evalBucket(ev), evalScore = T.given===b?1:Math.abs(T.given-b)===1?0.4:0;
  T.parts={cand:candScore, line:lineScore, eval:evalScore}; T.score=(candScore+lineScore+evalScore)/3;
  const s=tstats(), now=Date.now(), ms=T.t0?Math.round(performance.now()-T.t0):null;
  for(const [task,sc,d] of [['cands',candScore,1100],['line',lineScore,1100+80*sol.length],['eval',evalScore,1050]]) s.model=applyResult(s.model,{task},{score:sc,d,now,ms,w:0.8,chance:task==='eval'?0.2:0});
  s.mhist=snapshot(s.mhist,s.model,now); Object.assign(s, recordDay(s, now, s.rating)); saveStats(s);
  if(SESS) SESS.results.push({type:'think', score:T.score, skills:['candidates','calculation','evaluation'], ms});
  T.stage='solved'; T.state='solved'; T.failed=T.score<0.67; lineArrows(); renderBoard(false); renderPanel();
}
async function judgePly(fen,u){""")
rep("  if(T.task==='line'||T.task==='vis'||T.task==='pick') return lineCoach();", r"""  if(T.task==='think'){
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero', san=u=>fig(uciToSan(T.p.fen,u));
    if(T.stage==='cands') return bubble(`<span class="t">1. Le tue candidate: tocca al ${side}</span>`, cdesc('Posizione critica. Prima di calcolare, scegli fino a 3 mosse da considerare: scacchi, catture, minacce, ma anche le mosse tranquille.')+`<div class="candlist">${T.cands.map(u=>`<span>${san(u)}</span>`).join('')||'<span>nessuna ancora</span>'}</div>`, T.cands.length?'<button type="button" class="cbtn g" data-act="train-think-cands">Ho le mie candidate</button>':'');
    if(T.stage==='line') return bubble('<span class="t">2. Calcola la variante della candidata migliore</span>', (T.entered.length?'':cdesc('La scacchiera resta ferma: inserisci la variante (tue mosse e risposte) fino a una posizione che sai giudicare.'))+`<div class="lsteps">${T.entered.map((u,i)=>`<span>${fig(pvToSan(T.p.fen,T.entered.slice(0,i+1),99).split(' ').slice(-1)[0])}</span>`).join('')||'<span class="pend">nessuna mossa</span>'}</div>`, `<button type="button" class="cbtn" data-act="train-line-undo" ${T.entered.length?'':'disabled'}>Annulla</button><button type="button" class="cbtn g" data-act="train-think-line" ${T.entered.length?'':'disabled'}>Fine variante</button>`);
    if(T.stage==='eval') return bubble('<span class="t">3. Alla fine della tua variante, chi sta meglio?</span>', cdesc(`Variante: ${fig(pvToSan(T.p.fen,T.entered,99))}`)+`<div class="answers" style="grid-template-columns:repeat(5,1fr)">${EVAL_BUCKETS.map((n,i)=>`<button type="button" class="cbtn" data-act="train-think-eval:${i}">${n.replace('Il ','').replace(' sta ',' ')}</button>`).join('')}</div>`);
    if(T.stage==='check') return bubble('<span class="t">Stockfish confronta il tuo ragionamento…</span>', cdesc('Candidate, variante e valutazione, una per una.'));
    if(T.noEngine) return bubble('<span class="t">Stockfish non è disponibile</span>', cdesc('Riprova tra poco.'), '<button type="button" class="cbtn g" data-act="train-next">Avanti</button>');
    const P_=T.parts, mk=v=>v>=1?'✓':v>0?'≈':'✗', bad=T.steps.find(x=>!x.ok);
    return bubble(`${icon(T.score>=0.85?'brilliant':T.score>=0.67?'best':T.score>=0.4?'good':'mistake',24)}<span class="t">Processo: ${Math.round(T.score*100)}%</span>`,
      cdesc(`<b>${mk(P_.cand)} Candidate:</b> ${T.cs.bestFound?'avevi considerato la mossa migliore':T.cs.found?`ne avevi ${T.cs.found} delle 3 migliori`:'le migliori ti erano sfuggite'}. Stockfish: ${T.top.map(san).join(', ')}.`)
      +cdesc(`<b>${mk(P_.line)} Variante:</b> ${bad?`${bad.own?'la tua mossa':'la risposta prevista'} ${fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,T.steps.indexOf(bad))),bad.u))} non va (meglio ${bad.best?fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,T.steps.indexOf(bad))),bad.best)):'altro'})`:'corretta'}. Linea forzata: ${fig(lineNum(T.p.fen,T.p.moves))}.`)
      +cdesc(`<b>${mk(P_.eval)} Valutazione:</b> hai detto “${EVAL_BUCKETS[T.given].toLowerCase()}”, Stockfish ${fmtEval(T.endEv)} (${EVAL_BUCKETS[evalBucket(T.endEv)].toLowerCase()}).`)
      +cdesc('Conta il processo, non solo la mossa: candidate complete, calcolo fino a una posizione chiara, giudizio corretto.'),
      `<button type="button" class="cbtn" data-act="train-line-show" ${T.playing?'disabled':''}>Guarda la linea</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='line'||T.task==='vis'||T.task==='pick') return lineCoach();""")
rep("  if(a==='train-line-show'){ if(T?.task!=='line'||T.playing) return;", "  if(a==='train-line-show'){ if(!['line','think'].includes(T?.task)||T.playing) return;")
rep("const SKILL_NAMES={threat:'Minacce',", "const SKILL_NAMES={think:'Processo completo',threat:'Minacce',")
rep("  if(type==='line') return startLine(extra);", "  if(type==='line') return startLine(extra);\n  if(type==='think') return startThink(extra);")
# carta nel hub, sezione calcolo
rep("    ${card('train-skill:line',icon('brilliant',28),'#24394d','Calcola fino in fondo',",
    "    ${card('train-skill:think',icon('great',28),'#3d3326','Processo completo','Candidate, poi la variante, poi il giudizio sulla posizione finale. Stockfish confronta il tuo ragionamento passo per passo, non solo la mossa.')}\n    ${card('train-skill:line',icon('brilliant',28),'#24394d','Calcola fino in fondo',")
open(p,'w').write(s); print('ok')
