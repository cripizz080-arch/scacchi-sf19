import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

rep("import { brilliantCheck } from './src/review/brilliant.js';", """import { brilliantCheck } from './src/review/brilliant.js';
import { gradeAttempt, review as srsReview, newCard, retrievability, dueCards, cardStatus, measuredRetention, migrateOldSrs, expectedMs, DAY as SDAY } from './src/train/srs.js';
import { SKILLS, SKILL_NAME, skillsOf, applyResult, status as skillStatus, estimate, stability, reach, snapshot, seedFromLegacy, wilsonLow, CAUSE_SKILLS, rdNow } from './src/train/model.js';
import { planSession, LENGTHS, sessionSummary, COST } from './src/train/session.js';
import { BELT_REQ, BELT_PREP, beltTargets, beltReadiness, examSetFresh, examPassed, recheckDue } from './src/train/path.js';""")
rep("import { errorKind, ERR_TEXT } from './src/review/errtype.js';", "import { errorKind, ERR_TEXT, errorCause, CAUSE_NAMES } from './src/review/errtype.js';")

# esercizi in quarantena e doppioni esclusi
rep("async function loadJSON(name){ try{ const r=await fetch(name); return r.ok?await r.json():[]; }catch{ return []; } }",
    "const usable=a=>(Array.isArray(a)?a:[]).filter(x=>!x.bad&&!x.dup);\nasync function loadJSON(name){ try{ const r=await fetch(name); return r.ok?usable(await r.json()):[]; }catch{ return []; } }")
rep("MOTIFS=r.ok?await r.json():[];", "MOTIFS=r.ok?usable(await r.json()):[];")
rep("DRILLS=r.ok?await r.json():[];", "DRILLS=r.ok?usable(await r.json()):[];")
rep("PUZ=r.ok?await r.json():[];", "PUZ=r.ok?usable(await r.json()):[];")

# migrazione con backup
rep("const SKILL_NAMES={", r"""/* ---- Dati v3: migrazione con copia di sicurezza ----
 * v2 -> v3: il vecchio ripasso a scatole diventa una scheda di memoria per esercizio (srs.js),
 * le vecchie statistiche per tema/abilità seminano il profilo per competenze (model.js) con incertezza alta.
 * Prima di toccare qualcosa si salva una copia completa in 'train_backup_v2'. */
const DATA_V=3;
function migrateTrain(){
  const t=store.get('train'); if(!t||t.v>=DATA_V) return;
  if(!store.get('train_backup_v2')) store.set('train_backup_v2',{at:Date.now(), data:t});
  t.cards={...migrateOldSrs(t.srs), ...(t.cards||{})};
  if(!t.model||!Object.keys(t.model).length) t.model=seedFromLegacy(t.th, t.skills, Date.now());
  t.v=DATA_V; store.set('train',t);
}
try{ migrateTrain(); }catch(e){ console.warn('migrazione', e); }
const SKILL_NAMES={""")

# registrazione unificata
rep("function recordResult(ok){\n  const s=tstats();", r"""function recordResult(ok){ legacyRecord(ok); try{ coachRecord(ok); }catch(e){ console.warn(e); } }
const CHANCE={eval:0.2, exchange:1/3, pick:0.5};
function exDesc(){ if(T.task&&T.task!=='calc') return {task:T.task}; if(T.task==='calc') return {task:'calc'}; if(T.gameItem) return T.gameItem.kind==='gthreat'?{task:'gthreat'}:{cause:T.gameItem.cause}; if(T.p?.kind) return {kind:T.p.kind}; return {themes:(T.p?.themes||[]).filter(x=>!/^mateIn/.test(x))}; }
function exDiff(){ const p=T.p||{};
  switch(T.task){ case 'line': return ({3:950,5:1150,7:1350,9:1450})[p.moves?.length]||1150; case 'vis': return 650+70*(T.n||2); case 'pick': return 1100; case 'eval': return 1050;
    case 'cands': return 1100; case 'exchange': return 800+60*(T.q?.seq?.length||2); case 'hawk': return 750+90*(T.answer?.length||1); case 'recall': return 500+25*(new Chess(p.fen).board().flat().filter(Boolean).length); case 'think': return 1200; }
  return p.d||p.rating||(T.gameItem?1000:900); }
function chanceOf(){ if(T.task==='vis'){ const q=T.q; return q.kind==='where'?0.03:q.kind==='what'?1/q.choices.length:q.kind==='legal'?0.5:1/3; } return CHANCE[T.task]||0; }
const cardable=()=>!!T?.p?.moves?.length && (!T.task||['threat','line','calc'].includes(T.task)) && T.mode!=='rush' && !T.lesson && !T.exam;
function cardMeta(){ const p=T.p, gi=T.gameItem; const solver=Math.ceil((p.moves.length-(p.setup===false?0:1))/2);
  const m={kind:p.kind||null, task:T.task||null, src:p.id||null, exp:expectedMs({solverMoves:solver})};
  if(gi) Object.assign(m,{p:gi.p, game:gi.label, cause:gi.cause, gkind:gi.kind});
  return m; }
function coachRecord(ok){
  if(!T||view==='coords') return;
  const now=Date.now(), ms=T.t0?Math.round(performance.now()-T.t0):null;
  const score=Math.max(0,Math.min(1,T.score ?? (ok?1:0)));
  const P={rec:{score, d:exDiff(), chance:chanceOf(), ms, now, motif:attemptMotifs()[0], verify:!!T.verify, w:T.mode==='rush'?0.5:1}, ex:exDesc(),
    card: cardable()?{id:T.gameItem?.id||puzzleId(T.p), meta:cardMeta()}:null, hint:!!T.usedHelp, type:T.sessItem?.type||T.task||'puzzle'};
  if(ok && score>=1 && P.card){ T.pending=P; T.askConf=true; return; }   // prima chiedo quanto eri sicuro
  T.cardInfo=commitRecord(P, null);
}
function commitRecord(P, conf){
  const s=tstats(), r={...P.rec};
  if(conf==='unsure') r.score=Math.min(r.score,0.75); if(conf==='guess') r.score=Math.min(r.score,0.4);
  s.model=applyResult(s.model, P.ex, r); s.mhist=snapshot(s.mhist, s.model, r.now);
  let info=null;
  if(P.card){ const prev=s.cards?.[P.card.id]||newCard(P.card.id, P.card.meta);
    const g=gradeAttempt({ok:P.rec.score>0, ms:r.ms, attempts:1, hint:P.hint, conf, expected:P.card.meta.exp});
    const nc=srsReview({...prev, ...P.card.meta}, g, r.now, {ms:r.ms??undefined, conf:conf||undefined, hint:P.hint||undefined});
    s.cards={...(s.cards||{}), [P.card.id]:nc}; info={g, due:nc.due, S:nc.S}; }
  if(SESS) SESS.results.push({type:P.type, score:r.score, skills:Object.keys(skillsOf(P.ex)), ms:r.ms, verify:r.verify});
  saveStats(s); return info;
}
function flushPending(conf=null){ if(T?.pending){ const P=T.pending; T.pending=null; T.askConf=false; T.cardInfo=commitRecord(P, conf); } }
window.addEventListener('pagehide',()=>{ try{ flushPending(); }catch{} });
function cardInfoText(){ const i=T?.cardInfo; if(!i) return ''; const d=(i.due-Date.now())/SDAY;
  return d<0.05?'Lo riproverai fra qualche minuto, in questa sessione.':`Prossimo ripasso fra ${d<1.5?'circa un giorno':Math.round(d)+' giorni'} (${['','sbagliato','a fatica','bene','facile'][i.g]}).`; }
function confBtns(){ return T?.askConf ? '<button type="button" class="cbtn g" data-act="train-conf:sure">Sicuro</button><button type="button" class="cbtn" data-act="train-conf:unsure">Incerto</button><button type="button" class="cbtn" data-act="train-conf:guess">A caso</button>' : ''; }
const confAsk=()=>T?.askConf?cdesc('<b>Quanto eri sicuro?</b> Serve a decidere quando ripassarlo: una risposta giusta per caso non è un’abilità.'):'';
function legacyRecord(ok){
  const s=tstats();""")

# il tempo parte quando l'esercizio è sullo schermo
rep("function enterTrain(v){ X=null;", "function enterTrain(v){ if(T&&!T.t0) T.t0=performance.now(); X=null;")
rep("    if(left<=0){ clearInterval(memoTimer); T.blindHidden=true; T.state='play'; renderBoard(false); renderPanel(); } },100);",
    "    if(left<=0){ clearInterval(memoTimer); T.blindHidden=true; T.state='play'; T.t0=performance.now(); renderBoard(false); renderPanel(); } },100);")
# flush prima di cambiare esercizio
rep("function startPuzzle(p, mode, extra={}){\n", "function startPuzzle(p, mode, extra={}){\n  flushPending();\n")
rep("async function startSkill(type, extra={}){\n", "async function startSkill(type, extra={}){\n  flushPending();\n")
rep("function trainAct(a){\n", "function trainAct(a){\n  if(a.startsWith('train-conf:')){ flushPending(a.slice(11)); return trainAct('train-next'); }\n  flushPending();\n")
rep("$('modes').onclick=e=>{\n", "$('modes').onclick=e=>{\n  try{ flushPending(); }catch{}\n")

# pulsanti di sicurezza al posto di "Avanti" quando serve
rep("""    if(T.p.kind) return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>`, kI+cdesc(DRILL_OK[T.p.kind])+cdesc(d)+(T.srsInfo?cdesc(T.srsInfo):''), nextB);
    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, kI+cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · '))+(T.srsInfo?cdesc(T.srsInfo):''), T.mode==='rush'?'':nextB);""",
"""    const gi=T.gameItem?cdesc(`<b>Causa probabile dell’errore in partita:</b> ${CAUSE_NAMES[T.gameItem.cause]||'—'}. ${esc((T.gameItem.evidence||[]).join('; '))}.`):'';
    const nb2 = T.askConf ? confBtns() : nextB, ci=T.askConf?confAsk():cdesc(cardInfoText());
    if(T.p.kind) return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>`, ci+kI+cdesc(DRILL_OK[T.p.kind])+cdesc(d), nb2);
    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, ci+gi+kI+cdesc([d, T.p.rating?`Difficoltà ${T.p.d||T.p.rating}`:'', th].filter(Boolean).join(' · ')), T.mode==='rush'?'':nb2);""")
rep("""    if(T.state==='solved') return bubble(`${icon(T.skillOk?'best':'good',24)}<span class="t">${T.skillOk?'Minaccia vista e parata':T.guessOk?'Minaccia vista, difesa al secondo tentativo':'Difesa trovata, ma la minaccia ti era sfuggita'}</span>`, cdesc('Dopo ogni mossa avversaria: cosa vuole fare? Questa domanda vale più di ogni apertura.'), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);""",
"""    if(T.state==='solved') return bubble(`${icon(T.skillOk?'best':'good',24)}<span class="t">${T.skillOk?'Minaccia vista e parata':T.guessOk?'Minaccia vista, difesa al secondo tentativo':'Difesa trovata, ma la minaccia ti era sfuggita'}</span>`, (T.askConf?confAsk():cdesc(cardInfoText()))+cdesc('Dopo ogni mossa avversaria: cosa vuole fare? Questa domanda vale più di ogni apertura.'), T.askConf?confBtns():`<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);""")
rep("""    if(T.state==='solved') return bubble(`${icon(T.failed?'good':'best',24)}<span class="t">${T.failed?'Ecco la soluzione':'Calcolato!'}</span>`, `<div class="calcline">${txt}</div>`+cdesc('Più calcoli a mente, più lontano vedi in partita. Quando ne indovini molti, le varianti si allungano.'), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);""",
"""    if(T.state==='solved') return bubble(`${icon(T.failed?'good':'best',24)}<span class="t">${T.failed?'Ecco la soluzione':'Calcolato!'}</span>`, (T.askConf?confAsk():cdesc(cardInfoText()))+`<div class="calcline">${txt}</div>`+cdesc('Più calcoli a mente, più lontano vedi in partita. Quando ne indovini molti, le varianti si allungano.'), T.askConf?confBtns():`<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);""")
# calcola fino in fondo: punteggio parziale e sicurezza
rep("  T.verdict=lineVerdict(T.p.fen,T.steps,sol); T.state='solved'; T.failed=!T.verdict.ok;",
    "  T.verdict=lineVerdict(T.p.fen,T.steps,sol); T.state='solved'; T.failed=!T.verdict.ok;\n  if(!T.verdict.ok){ const good=T.steps.filter((x,i)=>x.own&&(T.verdict.firstBad<0||i<T.verdict.firstBad)).length; T.score=Math.min(0.6, good/Math.max(1,T.verdict.need)*0.6); }")
rep("""      `<button type="button" class="cbtn" data-act="train-line-show" ${T.playing?'disabled':''}>Guarda la variante</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }""","""      T.askConf ? confBtns() : `<button type="button" class="cbtn" data-act="train-line-show" ${T.playing?'disabled':''}>Guarda la variante</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }""")
# candidate e valutazione: punteggi parziali
rep("T.top=r.slice(0,3).map(l=>l.pv[0]); T.topLines=r.slice(0,3); const sc=candidatesScore(T.cands,T.top); T.sc=sc; T.state='solved'; T.failed=!sc.ok;",
    "T.top=r.slice(0,3).map(l=>l.pv[0]); T.topLines=r.slice(0,3); const sc=candidatesScore(T.cands,T.top); T.sc=sc; T.state='solved'; T.failed=!sc.ok; T.score=sc.bestFound?1:sc.found?0.5:0;")
rep("T.given=b; T.state='solved'; T.failed=!ok; T.near=Math.abs(b-evalBucket(T.ev))===1; recordResult(ok);",
    "T.given=b; T.state='solved'; T.failed=!ok; T.near=Math.abs(b-evalBucket(T.ev))===1; T.score=ok?1:T.near?0.4:0; recordResult(ok);")

# errori di partita: causa probabile, esercizi derivati
rep("""      const e=moveErrKind(rv, m.i); if(!e) continue;
      out.push({...e, phase:m.phase, when:g.when||Date.now(), cls:m.cls});""",
"""      const e=moveErrKind(rv, m.i); if(!e) continue;
      const gid=`g:${g.when||0}:${m.i}`, label=`${h.White&&h.White!=='?'?h.White:'Bianco'} – ${h.Black&&h.Black!=='?'?h.Black:'Nero'}`;
      const ls=rv.an[m.i-1]||[], wb0=ls[0]?winOf(ls[0].s):50;
      const p0={fen:rv.fens[m.i-1], moves:[m.bestUci], accept:ls.filter(l=>wb0-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, id:gid, rating:1000};
      out.push({...e, id:gid, p:p0, label, n:Math.ceil(m.i/2), played:m.san, phase:m.phase, when:g.when||Date.now(), cls:m.cls});
      const ra=rv.an[m.i]||[];
      if(['minaccia','calcolo'].includes(e.cause)&&ra[0]?.pv?.[0]){ const w0=winOf(ra[0].s);
        out.push({...e, id:'gt'+gid.slice(1), kind:'gthreat', label, n:Math.ceil(m.i/2), played:m.san, phase:m.phase, when:g.when||Date.now(), cls:m.cls,
          p:{fen:rv.fens[m.i], moves:[ra[0].pv[0]], accept:ra.filter(l=>w0-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, id:'gt'+gid.slice(1), rating:1000}}); }""")
rep("""  return errorKind({fen:rv.fens[i-1], played:h.from+h.to+(h.promotion||''), bestPv:b.pv, replyPv:r?.pv||[], bestMate:b.s.mate>0, replyMate:r?.s?.mate>0});
}""","""  const o={fen:rv.fens[i-1], played:h.from+h.to+(h.promotion||''), bestPv:b.pv, replyPv:r?.pv||[], bestMate:b.s.mate>0, replyMate:r?.s?.mate>0,
    phase:m.phase, wb:m.wb, bestMateIn:b.s.mate>0?b.s.mate:null, replyMateIn:r?.s?.mate>0?r.s.mate:null};
  const k=errorKind(o); return {...k, ...errorCause(o,k)};
}""")
rep("""  const tx=rest.join(': '); return `<div class="etype ${e.kind==='strategy'?'strat':''}"><b>${lab}</b>${tx.charAt(0).toUpperCase()+tx.slice(1)}${mt}</div>`;""",
"""  const tx=rest.join(': ');
  return `<div class="etype ${e.kind==='strategy'?'strat':''}"><b>${CAUSE_NAMES[e.cause]||lab} · causa probabile</b>${tx.charAt(0).toUpperCase()+tx.slice(1)}${mt}${e.evidence?.length?` Indizi: ${esc(e.evidence.join('; '))}.`:''}</div>`;""")
open(p,'w').write(s); print('ok')
