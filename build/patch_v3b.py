import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

# esercizi specifici (ripassi) per minacce, calcolo a mente, calcolo completo
rep("    const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push(puzzleId(it)); saveStats(s);\n    return startPuzzle({...it, moves:[it.setupMove, it.moves[0]], setup:true}, 'puzzle', {task:'threat', ...extra}); }",
    "    const it=extra.item||pickNear(pool, extra.target); s.seen.push(puzzleId(it)); saveStats(s);\n    return startPuzzle({...it, moves:[it.setupMove, it.moves[0]], setup:true}, 'puzzle', {task:'threat', ...extra}); }")
rep("    const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push(puzzleId(it)); saveStats(s);\n    return startPuzzle(it, 'puzzle', {task:'calc',",
    "    const it=extra.item||pickNear(pool, extra.target); s.seen.push(puzzleId(it)); saveStats(s);\n    return startPuzzle(it, 'puzzle', {task:'calc',")
rep("  const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push('L'+it.fen); saveStats(s);\n  T={mode:'puzzle', task:'line',",
    "  flushPending(); const it=extra.item||pool[Math.floor(Math.random()*pool.length)]; s.seen.push('L'+it.fen); saveStats(s);\n  T={mode:'puzzle', task:'line',")
rep("next:extra.smart?'train-smart':'train-skill:convert',", "next:extra.sessItem?'train-sess-next':extra.smart?'train-smart':'train-skill:convert',")
rep("function startMaster(id){", "function startMaster(id, extra={}){\n  flushPending();")
rep("  T={mode:'puzzle', task:'guess', p:{fen:new Chess().fen(), moves:[], setup:false}, c:new Chess(), game:{id, g, mv, i:0, score:0, max:0, side:g.side}, state:'play'};",
    "  T={mode:'puzzle', task:'guess', p:{fen:new Chess().fen(), moves:[], setup:false}, c:new Chess(), game:{id, g, mv, i:0, score:0, max:0, side:g.side}, state:'play', ...extra};")
# partite dei maestri: alla fine aggiorna il profilo (apertura, strategia, candidate)
rep("  if(G.i>=G.mv.length){ T.state='solved'; const s=tstats(); s.masters=",
    "  if(G.i>=G.mv.length){ T.state='solved'; T.score=G.max?G.score/G.max:0; try{ coachRecord(T.score>=0.67); }catch{} const s=tstats(); s.masters=")
# finali e conversione: aggiornano il profilo; nella sessione si prosegue
rep("  if(ok&&g.drill.id!=='conv'){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }",
    "  if(ok&&g.drill.id!=='conv'){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }\n  if(g.drill&&['conv','replay'].includes(g.drill.id)||ENDGAMES.some(e=>e.id===g.drill?.id)){ const s=tstats(); s.model=applyResult(s.model, {task:g.drill.id==='conv'?'convert':g.drill.id==='replay'?'replay':'endgame'}, {score:ok?1:0, d:g.drill.id==='conv'?1200:1050, now:Date.now()}); s.mhist=snapshot(s.mhist,s.model,Date.now()); saveStats(s); if(SESS) SESS.results.push({type:'game', score:ok?1:0, skills:['endgame'], ms:0}); }")
rep("  if(a==='train-end:'.slice(0,0)+'x'){}", "", 0) if False else None
rep("  if(a.startsWith('train-end:')){ const d=ENDGAMES.find(e=>e.id===a.slice(10)); if(d) startGame(undefined,d); return; }",
    "  if(a.startsWith('train-end:')){ const d=ENDGAMES.find(e=>e.id===a.slice(10)); if(d) startGame(undefined,d); return; }\n  if(a==='train-sess-next') return nextSessionItem();\n  if(a==='train-sess-end') return endSession();\n  if(a.startsWith('train-sess:')) return startSession(a.slice(11));")
rep("  if(a==='train-smart') return startSmart();", "  if(a==='train-smart') return startSession(tstats().sessLen||'media');\n  if(a==='train-next' && SESS && T?.sessItem) return nextSessionItem();")

# motore della sessione
rep("function isMine(color){", r"""/* ---- Sessione giornaliera (session.js decide, qui si esegue) ---- */
let SESS=null, ITEM_INDEX=null;
async function itemIndex(){
  if(ITEM_INDEX) return ITEM_INDEX;
  const [pz,dr,mo,th,ca,li]=await Promise.all([loadPuzzles(),loadDrills(),loadMotifs(),loadThreats(),loadCalcs(),loadLines()]);
  const m=new Map(); for(const [set,a] of [['puzzles',pz],['drills',dr],['motifs',mo],['threats',th],['calc',ca]]) for(const x of a) m.set(puzzleId(x),{x,set});
  for(const x of li) m.set('L'+x.fen,{x,set:'lines'}); return ITEM_INDEX=m;
}
function pickNear(pool, target){
  if(!pool.length) return null; if(target==null) return pool[Math.floor(Math.random()*pool.length)];
  for(const w of [80,150,250,400,700,5000]){ const near=pool.filter(x=>Math.abs((x.d||x.rating||900)-target)<=w); if(near.length) return near[Math.floor(Math.random()*near.length)]; }
  return pool[0];
}
/** Difficoltà a cui puntare per la tattica nuova: circa 250 punti sotto la stima (riuscita attesa ~80%). */
function tacticTarget(){ const st=tstats().model?.tactics; return Math.round((st?.mu??900)-250); }
async function pickItem(type, sub, target){
  const s=tstats(), seen=new Set(s.seen), carded=new Set(Object.keys(s.cards||{})), fresh=a=>a.filter(x=>!seen.has(puzzleId(x))&&!carded.has(puzzleId(x)));
  if(type==='puzzle'){ const pool=[...await loadPuzzles(), ...(await loadMotifs()).filter(x=>x.kind==='mate2')]; return pickNear(fresh(pool).length?fresh(pool):pool, target); }
  if(type==='motif'){ const mo=await loadMotifs(), kinds=['fork','pin','skewer','discovered'];
    // il motivo che sbagli di più negli ultimi 60 giorni (registro dei tentativi), altrimenti a rotazione
    const since=Date.now()-60*864e5, rate=k=>{ const a=(s.mlog||[]).filter(e=>e.t>=since&&e.m===k); return a.length?(a.filter(e=>!e.ok).length+1)/(a.length+2):0.5; };
    const kind=kinds.map(k=>[k,rate(k)+Math.random()*0.2]).sort((a,b)=>b[1]-a[1])[0][0];
    const pool=mo.filter(x=>x.kind===kind); return pickNear(fresh(pool).length?fresh(pool):pool, target); }
  if(type==='drill'){ const dr=await loadDrills(), mo=await loadMotifs();
    const pool = sub==='save'?dr.filter(x=>x.kind==='save') : sub ? [...dr,...mo].filter(x=>x.kind===sub) : [...dr.filter(x=>x.kind==='mate1'), ...mo.filter(x=>['backrank','mate2'].includes(x.kind))];
    return pickNear(fresh(pool).length?fresh(pool):pool, target); }
  return null;
}
async function startCard(c, extra){
  if(c.p){ startPuzzle(c.p,'puzzle',{...extra, gameItem: c.cause||c.gkind?{id:c.id, p:c.p, cause:c.cause, kind:c.gkind, label:c.game, evidence:[]}:null}); return true; }
  const ix=await itemIndex(), hit=ix.get(c.src||c.id); if(!hit) return false;
  if(hit.set==='threats'){ await startSkill('threat',{...extra, item:hit.x}); return true; }
  if(hit.set==='calc'){ await startSkill('calc',{...extra, item:hit.x}); return true; }
  if(hit.set==='lines'){ await startLine({...extra, item:hit.x}); return true; }
  startPuzzle(hit.x,'puzzle',extra); return true;
}
/** Gli errori delle partite contano una volta sola come prova contro le competenze coinvolte. */
function syncGame(s){
  s.gseen={...(s.gseen||{})};
  for(const e of gameErrors().val){ if(e.kind==='gthreat'||s.gseen[e.id]) continue; s.gseen[e.id]=1;
    s.model=applyResult(s.model,{cause:e.cause},{score:0, d:1000, now:e.when||Date.now(), w:0.5}); }
}
function sessionPlan(len){
  const s=tstats(); syncGame(s); saveStats(s);
  const belt=BELTS[beltIndex(s)];
  const ge=gameErrors().val.filter(e=>!s.cards?.[e.id]).sort((a,b)=>b.when-a.when).map(e=>({...e,
    why: e.kind==='gthreat'?`Dalla tua partita ${e.label}: dopo ${e.played} l’avversario aveva una risposta forte. Trovala tu`:`Dalla tua partita ${e.label}, mossa ${e.n}: avevi giocato ${e.played}. Causa probabile: ${(CAUSE_NAMES[e.cause]||'').toLowerCase()}`}));
  const cards=Object.fromEntries(Object.entries(s.cards||{}).filter(([,c])=>c.reps>0));
  const plan=planSession({minutes:LENGTHS[len]?.min||25, now:Date.now(), cards, model:s.model||{}, gameItems:ge, targets:beltTargets(belt.id)});
  const lid=(BELT_LESSONS[belt.id]||[]).find(id=>!s.lessons?.[id]);
  if(lid) plan.unshift({type:'lesson', lesson:lid, why:'Lezione preparatoria della tua cintura: prima la regola, poi gli esercizi', min:COST.lesson});
  return plan;
}
function startSession(len){
  flushPending(); stopTrain(); if(!LENGTHS[len]) len='media';
  const plan=sessionPlan(len), s=tstats(); s.sessLen=len; saveStats(s);
  SESS={plan, i:0, results:[], len, at:Date.now(), before:JSON.parse(JSON.stringify(s.model||{}))};
  nextSessionItem();
}
async function nextSessionItem(){
  flushPending();
  if(!SESS) return trainAct('train-hub');
  while(SESS && SESS.i<SESS.plan.length){
    const it=SESS.plan[SESS.i++];
    let ok=false; try{ ok=await runSessionItem(it); }catch(e){ console.warn('sessione', e); }
    if(ok!==false) return;
  }
  endSession();
}
async function runSessionItem(it){
  const extra={sessItem:it, verify:!!it.verify, target:it.target}, s=tstats(), [base,sub]=it.type.split(':');
  if(it.type==='lesson'){ const l=TLESSONS.find(x=>x.id===it.lesson); if(!l) return false; startLesson(l, extra); return true; }
  if(it.type==='review'){ const c=s.cards?.[it.cardId]; return c ? startCard(c, extra) : false; }
  if(it.type==='game'||it.type==='gthreat'){ startPuzzle(it.item.p,'puzzle',{...extra, gameItem:it.item}); return true; }
  if(['puzzle','motif','drill'].includes(base)){ const item=await pickItem(base, sub, it.target ?? tacticTarget()); if(!item) return false; startPuzzle(item,'puzzle',extra); return true; }
  if(it.type==='ends'){ const d=ENDGAMES.find(e=>!s.ends[e.id])||ENDGAMES[Math.floor(Math.random()*ENDGAMES.length)]; startGame(undefined,{...d, next:'train-sess-next'}); return true; }
  if(it.type==='guess'){ startMaster(MASTER_GAMES[Math.floor(Math.random()*MASTER_GAMES.length)].id, extra); return true; }
  if(it.type==='think') return startThink(extra);
  await startSkill(it.type, extra); return true;
}
function endSession(){
  flushPending();
  if(!SESS) return trainAct('train-hub');
  const S_=SESS; SESS=null; const s=tstats(), sum=sessionSummary(S_.results), now=Date.now();
  const touched=[...new Set(S_.results.flatMap(r=>r.skills||[]))];
  const deltas=touched.map(k=>({k, before:S_.before[k]?Math.round(S_.before[k].mu):null, after:s.model?.[k]?estimate(s.model[k],now):null})).filter(x=>x.after);
  s.sessions=[...(s.sessions||[]), {at:S_.at, len:S_.len, n:sum.n, ok:sum.ok, rev:sum.reviews, min:Math.round((now-S_.at)/60000)}].slice(-90); saveStats(s);
  stopTrain(); T={sub:'sessend', sum, deltas, len:S_.len, min:Math.round((now-S_.at)/60000)}; flipped=false; enterTrain('train');
}
function isMine(color){""")
open(p,'w').write(s); print('ok')
