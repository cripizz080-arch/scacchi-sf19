import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:100])); sys.exit(1)
    s=s.replace(old,new)

rep("import { numbered as lineNum,", """import { brilliantCheck } from './src/review/brilliant.js';
import { errorKind, ERR_TEXT } from './src/review/errtype.js';
import { logAttempt, weeklyStats, KIND_MOTIF, MOTIF_NAMES } from './src/train/weekly.js';
import { gameProfile } from './src/train/profile.js';
import { CADENCES, tournamentPlan, PHASE_NAMES, PHASE_TEXT, timeBudget, ROUTINE, iso, daysBetween } from './src/train/tournament.js';
import { numbered as lineNum,""")

# CSS
rep(".seg.s5{grid-template-columns:repeat(5,minmax(0,1fr))}", ".seg.s5{grid-template-columns:repeat(3,minmax(0,1fr))}")
rep(".answers{display:grid;", """.etype{margin-top:8px;border-radius:8px;padding:7px 9px;font-size:13.5px;line-height:1.35;color:#312e2b;background:#eef2f7;border-left:4px solid #5c8bb0}.etype.strat{background:#f4efe6;border-left-color:#c9a14a}.etype b{display:block;font-size:12px;text-transform:uppercase;letter-spacing:.04em;color:#5c6b7a}.etype.strat b{color:#8a6d2b}
.why{margin-top:8px;border-radius:8px;padding:7px 9px;font-size:13.5px;line-height:1.4;background:#fbeae7;color:#5a2a22}.why b{color:#a3321f}
.key{margin-top:8px;border-radius:8px;padding:7px 9px;font-size:13.5px;line-height:1.4;background:#e8f2dd;color:#2f4a1a}
.stat3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.stat3>div{background:var(--panel-2,#1f1e1b);border-radius:8px;padding:10px 6px;text-align:center}.stat3 b{display:block;font-size:20px;color:#fff}.stat3 span{font-size:12px;color:var(--fg-3,#8b8987)}
.split{height:10px;border-radius:5px;overflow:hidden;display:flex;background:#3a3835}.split i{display:block;height:100%}
.wrow{display:grid;grid-template-columns:1fr auto auto auto;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid #3a3835;font-size:14px}.wrow small{color:#8b8987;font-size:12px}.wrow .up{color:#ff8a7a}.wrow .down{color:#a3d160}.wrow .same{color:#8b8987}.wrow .rate{font-variant-numeric:tabular-nums;font-weight:700}
.planrow{display:flex;gap:10px;align-items:center;background:#262522;border-radius:10px;padding:10px 12px}.planrow span{flex:1;font-size:14px;color:#c3c2c1}.planrow b{color:#fff;display:block}
.trow{display:flex;gap:10px;align-items:center;background:#262522;border-radius:10px;padding:10px 12px}.trow .chk{width:28px;height:28px;border-radius:50%;border:2px solid #5a5754;background:none;color:#fff;flex:none;font-weight:900;cursor:pointer}.trow .chk.on{background:#81b64c;border-color:#81b64c}.trow span{flex:1;font-size:14px;color:#c3c2c1}.trow span b{color:#fff;display:block}.trow .go{flex:none}
.wk{display:grid;grid-template-columns:repeat(7,1fr);gap:4px}.wk div{background:#262522;border-radius:6px;padding:6px 2px;text-align:center;font-size:11px;color:#8b8987}.wk div b{display:block;color:#fff;font-size:13px}.wk div.today{outline:2px solid #81b64c}.wk .ph-specifica{background:#2c3a4a}.wk .ph-scarico{background:#3a4a22}.wk .ph-gara{background:#4d2622}
.tform{display:flex;flex-direction:column;gap:10px}.tform label{display:flex;flex-direction:column;gap:4px;font-weight:700;font-size:14px}.tform input,.tform select{font:inherit;font-weight:600;padding:10px;border-radius:8px;border:1px solid #4a4744;background:#1f1e1b;color:#fff}
.routine{margin:0;padding-left:20px;display:flex;flex-direction:column;gap:8px;color:#c3c2c1;font-size:14px;line-height:1.45}
.answers{display:grid;""")

# 1) brillanti più precisi
rep("    let cls, bookName=null;", "    let cls, bookName=null, sac=null;")
rep("        if((isBest||loss<=1.5) && waC>=50 && isSacrifice(fens[i-1],mv)) cls='brilliant';",
    "        sac = brilliantCheck({fenBefore:fens[i-1], uci, isBest, loss, wb, waC, secondWin: lines[1]?winOf(lines[1].s):null});\n        if(sac) cls='brilliant';")
rep("checkmate: new Chess(mv.after).isCheckmate(), oppGift: loss});", "checkmate: new Chess(mv.after).isCheckmate(), oppGift: loss, sac});")
rep("  else if(m.cls==='brilliant') desc='Un sacrificio corretto: la mossa più forte della posizione.';",
    "  else if(m.cls==='brilliant') desc = m.sac ? `Sacrifica ${({n:'il cavallo',b:'l’alfiere',r:'la torre',q:'la donna'})[m.sac.piece]||'un pezzo'} in ${m.sac.sq}: l’avversario può prenderlo, ma è la mossa più forte e non serviva una mossa più semplice per vincere.` : 'Un sacrificio corretto: la mossa più forte della posizione.';")

# 2) tipo di errore nella revisione
rep("cdesc(desc)+best+thr+causeHTML(", "cdesc(desc)+best+thr+(bad?etypeHTML(ply):'')+causeHTML(")
rep("function coachExplore(){", r"""function moveErrKind(rv, i){ // i = indice della semimossa (1 = prima)
  const m=rv.moves[i-1], h=rv.hist[i-1], b=rv.an[i-1]?.[0], r=rv.an[i]?.[0];
  if(!b?.pv?.length) return null;
  return errorKind({fen:rv.fens[i-1], played:h.from+h.to+(h.promotion||''), bestPv:b.pv, replyPv:r?.pv||[], bestMate:b.s.mate>0, replyMate:r?.s?.mate>0});
}
function etypeHTML(i){
  R.etype ??= {}; const e = R.etype[i] ??= moveErrKind(R, i); if(!e) return '';
  const [lab,...rest]=ERR_TEXT[e.code].split(': '); const mt=e.code==='missedTactic'&&e.motifs.length?` Motivo: ${e.motifs.map(x=>(THEME_NAMES[x]||x).toLowerCase()).join(', ')}.`:'';
  return `<div class="etype ${e.kind==='strategy'?'strat':''}"><b>${lab}</b>${rest.join(': ')}${mt}</div>`;
}
function coachExplore(){""")

# 3) errori delle partite, profilo, registro dei motivi
rep("function stopTrain(){", r"""let GE_CACHE={key:null,val:[],games:0};
function gameErrors(){
  const lib=store.get('games')||[], key=lib.map(g=>g.when+':'+(g.label||'')).join('|');
  if(GE_CACHE.key===key) return GE_CACHE;
  const out=[]; let games=0;
  for(const g of lib){
    let rv; try{ rv=buildReview(g.pgn,g.an,{label:''},g.pm); }catch{ continue; }
    const h=rv.headers, me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null; games++;
    for(const m of rv.moves){
      if(!['mistake','blunder','miss'].includes(m.cls)||(me&&m.color!==me)) continue;
      const e=moveErrKind(rv, m.i); if(!e) continue;
      out.push({...e, phase:m.phase, when:g.when||Date.now(), cls:m.cls});
    }
  }
  GE_CACHE={key, val:out, games}; return GE_CACHE;
}
function myProfile(){ const ge=gameErrors(); return gameProfile(ge.val, ge.games); }
const CODE_MOTIF={hangs:'defend', allowsMate:'mate', allowsMateLine:'mate', allowsTactic:'threat', missedMate:'mate', missedMaterial:'hanging'};
function gameMotifLog(){ const out=[]; for(const e of gameErrors().val){ const ms=e.code==='missedTactic'?e.motifs.filter(m=>MOTIF_NAMES[m]):CODE_MOTIF[e.code]?[CODE_MOTIF[e.code]]:[]; for(const m of [...new Set(ms)]) out.push({t:e.when, m, ok:false, src:'game'}); } return out; }
function solverStart(p){ const g=new Chess(p.fen); if(p.setup!==false&&p.moves?.length){ try{ g.move(uciObj(p.moves[0])); }catch{} } return {fen:g.fen(), uci:p.moves?.[p.setup!==false?1:0]}; }
function attemptMotifs(){
  if(T.task==='threat') return ['threat']; if(T.task==='exchange') return ['count']; if(T.task==='hawk') return ['hanging']; if(T.task) return [];
  const p=T.p; if(!p?.moves?.length) return [];
  if(p.kind) return [KIND_MOTIF[p.kind]].filter(Boolean);
  const ms=(p.themes||[]).filter(x=>MOTIF_NAMES[x]); const st=solverStart(p);
  if(st.uci) try{ ms.push(...motifsOf(st.fen, st.uci)); }catch{}
  return ms;
}
function keyIdea(p){
  const st=solverStart(p); if(!st.uci) return '';
  let ideas=[], mot=[]; try{ ideas=moveIdeas(st.fen, st.uci); mot=motifsOf(st.fen, st.uci).filter(x=>THEME_NAMES[x]); }catch{}
  const rest=p.moves.slice(p.setup!==false?2:1);
  return `<div class="key"><b>Perché funziona:</b> ${fig(uciToSan(st.fen,st.uci))} ${ideas.length?ideas.join(' e '):'è la mossa più forte'}${mot.length?` (${mot.map(x=>THEME_NAMES[x].toLowerCase()).join(', ')})`:''}.${rest.length?` Poi: ${fig(pvToSan(fenAfter(st.fen,[st.uci]),rest,8))}.`:''}</div>`;
}
function stopTrain(){""")
rep("function recordResult(ok){\n  const s=tstats();", "function recordResult(ok){\n  const s=tstats();\n  if(!T.lesson){ const ms=attemptMotifs(); if(ms.length) s.mlog=logAttempt(s.mlog, ms, ok&&!(T.task==='threat'&&!T.guessOk), Date.now()); }")

# 4) spiegazione quando sbagli un puzzle
rep("""    renderPanel(); const myT=T;
    setTimeout(()=>{ if(T!==myT||T.state!=='wrong') return; T.c.undo(); T.state='play'; T.mark=null; renderBoard(false); renderPanel(); },800);
    return;""", """    T.why={san:mv.san, text:quickWhy(fen, uci), hint:hintMotif(fen, p.moves[T.idx])}; T.arrowPrev={u:T.arrowU,c:T.arrowC}; renderPanel();
    explainWrong(T, fen, uci);
    return;""")
rep("function showSolution(){\n  if(!T||T.state==='solved') return;", """function quickWhy(fen, uci){
  const sc=safetyCheck(fen, uci).find(x=>x.type==='allowsMate'||x.type==='hangs'); return sc?sc.text:'';
}
function hintMotif(fen, sol){ if(!sol) return ''; let m=[]; try{ m=motifsOf(fen, sol); }catch{} if(m.includes('mate')) return 'qui c’è uno scacco matto'; const k=m.find(x=>THEME_NAMES[x]); return k?`la mossa giusta è ${({fork:'una forchetta',pin:'un’inchiodatura',skewer:'un’infilata',discovered:'un attacco di scoperta',doubleCheck:'uno scacco doppio',backrank:'un matto sulla traversa'})[k]||THEME_NAMES[k].toLowerCase()}`:''; }
async function explainWrong(myT, fen, uci){
  if(!(await ensureEngine())||T!==myT||T.state!=='wrong') return;
  const af=fenAfter(fen,[uci]); if(new Chess(af).isGameOver()) return;
  const r=await engine.search(af,'go depth 11 movetime 1000'); if(T!==myT||T.state!=='wrong'||!r?.length) return;
  const rep=r[0].pv[0], me=new Chess(fen).turn(), sw=scoreWhite(r[0], new Chess(af).turn()), mine=me==='w'?sw:{...sw, cp:sw.cp!=null?-sw.cp:undefined, mate:sw.mate!=null?-sw.mate:undefined};
  let ideas=[]; try{ ideas=moveIdeas(af, rep); }catch{}
  const res = mine.mate!==undefined ? (mine.mate>0?'resti comunque in vantaggio':'subisci un matto forzato') : mine.cp>=300?'resti in vantaggio, ma molto meno di quanto potevi':mine.cp>=80?'il vantaggio quasi sparisce':mine.cp>-80?'la posizione torna pari':'passi in svantaggio';
  T.why.reply={san:uciToSan(af,rep), ideas, res, ev:fmtEval(sw)}; T.arrowU=rep; T.arrowC='var(--arrow-threat)'; renderBoard(false); renderPanel();
}
function retryPuzzle(){
  if(!T||T.state!=='wrong') return; T.c.undo(); T.state='play'; T.mark=null; T.why=null;
  if(T.arrowPrev){ T.arrowU=T.arrowPrev.u; T.arrowC=T.arrowPrev.c; T.arrowPrev=null; }
  renderBoard(false); renderPanel();
}
function showSolution(){
  if(!T||T.state==='solved') return;
  if(T.state==='wrong'&&T.arrowPrev){ T.arrowU=T.arrowPrev.u; T.arrowC=T.arrowPrev.c; T.arrowPrev=null; } T.why=null;""")
rep("  if(a==='train-solution') return showSolution();", "  if(a==='train-solution') return showSolution();\n  if(a==='train-retry') return retryPuzzle();")
rep("""  if(T.state==='wrong') return bubble(`${icon('blunder',24)}<span class="t">Non è questa${T.mode==='rush'?' · una vita in meno':'. Riprova'}</span>`, intro);""",
"""  if(T.state==='wrong'){
    if(T.mode==='rush'||!T.why) return bubble(`${icon('blunder',24)}<span class="t">Non è questa${T.mode==='rush'?' · una vita in meno':'. Riprova'}</span>`, intro);
    const w=T.why, rp=w.reply;
    const body=`<div class="why"><b>Perché ${fig(w.san)} non va:</b> ${w.text?esc(w.text)+' ':''}${rp?`L’avversario risponde ${fig(rp.san)}${rp.ideas.length?' ('+rp.ideas.join(' e ')+')':''}: ${rp.res} (${rp.ev}).`:w.text?'':'Stockfish cerca la risposta dell’avversario…'}</div>`+(w.hint?cdesc(`Suggerimento: ${w.hint}.`):'');
    return bubble(`${icon('mistake',24)}<span class="t">Non è questa</span>`, intro+body, '<button type="button" class="cbtn g" data-act="train-retry">Riprova</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
  }""")
rep("""    if(T.p.kind) return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>`, cdesc(DRILL_OK[T.p.kind])+cdesc(d)+(T.srsInfo?cdesc(T.srsInfo):''), nextB);
    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · '))+(T.srsInfo?cdesc(T.srsInfo):''), T.mode==='rush'?'':nextB);""",
"""    const kI = T.mode==='rush' ? '' : (T.keyI ??= keyIdea(T.p));
    if(T.p.kind) return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>`, kI+cdesc(DRILL_OK[T.p.kind])+cdesc(d)+(T.srsInfo?cdesc(T.srsInfo):''), nextB);
    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, kI+cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · '))+(T.srsInfo?cdesc(T.srsInfo):''), T.mode==='rush'?'':nextB);""")

# 5) allenamento personalizzato
rep("  const focus=items.filter(p=>belt.themes.includes(kindTheme(p)));", "  const prof=myProfile(), pk=prof.kinds.slice(0,2);\n  const focus=items.filter(p=>belt.themes.includes(kindTheme(p))||pk.includes(p.kind));")
rep("    const tc=topCause(s.causes); const sk=skillPlan(tc?[tc.skill,...BELT_SKILLS[belt.id]]:BELT_SKILLS[belt.id], cnt);",
    "    const tc=topCause(s.causes); const sk=skillPlan([...(tc?[tc.skill]:[]), ...prof.skills.slice(0,1), ...BELT_SKILLS[belt.id]], cnt);")

# act routing
rep("  if(a.startsWith('train-')) return trainAct(a);", "  if(a.startsWith('train-')) return trainAct(a);\n  if(a.startsWith('tour-')) return tourAct(a);")
rep("  if(a==='train-causes'){", """  if(a==='train-profile'){ stopTrain(); T={sub:'profile'}; return enterTrain('train'); }
  if(a==='train-weekly'){ stopTrain(); T={sub:'weekly'}; return enterTrain('train'); }
  if(a==='train-tourney'){ stopTrain(); T={sub:'tourney'}; return enterTrain('train'); }
  if(a.startsWith('train-motif:')) return startMotif(a.slice(12));
  if(a==='train-next' && T?.motifLoop) return startMotif(T.motifLoop);
  if(a==='train-causes'){""")
rep("function trainAct(a){", r"""async function startMotif(kind){
  const s=tstats(), items=(await allItems()).filter(x=>x.kind===kind); if(!items.length) return nextPuzzle();
  let pool=items.filter(x=>!s.seen.includes(puzzleId(x))); if(!pool.length) pool=items;
  startPuzzle(pool[Math.floor(Math.random()*pool.length)], 'puzzle', {motifLoop:kind});
}
function tourAct(a){
  const s=tstats();
  if(a==='tour-save'){ const d=$('tour-date')?.value, c=$('tour-cad')?.value, m=+($('tour-min')?.value||45);
    if(!d||daysBetween(iso(Date.now()),d)<0) return toast('Scegli una data futura');
    s.tourney={date:d, cadence:c, minutes:m, done:{}}; saveStats(s); return renderPanel(); }
  if(a==='tour-reset'){ delete s.tourney; saveStats(s); return renderPanel(); }
  if(a.startsWith('tour-done:')){ const k=a.slice(10); s.tourney.done={...(s.tourney.done||{})}; if(s.tourney.done[k]) delete s.tourney.done[k]; else s.tourney.done[k]=1; saveStats(s); return renderPanel(); }
  if(a==='tour-routine'){ stopTrain(); T={sub:'routine'}; return enterTrain('train'); }
  if(a==='tour-slow') return startGame(undefined, null, {tc:'long', elo:Math.max(800,Math.min(2400,Math.round(((s.rating||900)+100)/100)*100))});
  if(a.startsWith('tour-go:')){ const x=a.slice(8);
    if(x==='review'){ T=null; X=null; view='review'; flipped=false; buildSquares(); renderAll(); return; }
    if(x==='train-gm:replay'&&!mistakePuzzles().length) return toast('Prima analizza una tua partita');
    if(x==='train-mistakes'&&!mistakePuzzles().length) return toast('Prima analizza una tua partita');
    return act(x); }
}
function trainAct(a){""")

# hub: sottoviste
rep("  if(T?.sub==='causes'){", r"""  if(T?.sub==='profile'){
    const pr=myProfile(), back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>';
    if(!pr.games){ body.innerHTML=`<div class="section"><div class="playhead"><b>Il tuo piano dalle partite</b><span>Qui l’app studia le tue partite vere e costruisce l’allenamento su quello che sbagli tu.</span></div><div class="hint">Analizza almeno una tua partita: da <b>Revisione</b> (incolla il PGN) o da <b>Partita del circolo</b> (inserisci le mosse). Metti “Tu” come nome del tuo colore, così l’app sa quali errori sono tuoi.</div><button class="btn-main" type="button" data-act="enter-start">Inserisci una partita del circolo</button>${back}</div>`; return; }
    const pc=pr.n?Math.round(pr.calc/pr.n*100):0, PH={open:'Apertura',mid:'Mediogioco',end:'Finale'};
    const SKN={threat:'Cosa minaccia?',hawk:'Occhio di falco',line:'Calcola fino in fondo',eval:'Valuta la posizione',cands:'Mosse candidate',convert:'Converti il vantaggio'};
    const KN={fork:'forchette',pin:'inchiodature',skewer:'infilate',discovered:'attacchi di scoperta',backrank:'matti sulla traversa',mate1:'matti'};
    body.innerHTML=`<div class="section"><div class="playhead"><b>Il tuo piano dalle partite</b><span>${pr.games} ${pr.games===1?'partita analizzata':'partite analizzate'} · ${pr.n} errori gravi (${String(pr.perGame.toFixed(1)).replace('.',',')} a partita). Allenati ora usa già questi dati.</span></div>
      ${pr.n?`<div class="lbl">Che tipo di errori fai</div><div class="split"><i style="width:${pc}%;background:#5c8bb0"></i><i style="width:${100-pc}%;background:#c9a14a"></i></div>
      <div class="hint"><b style="color:#8fb4d4">${pr.calc} di calcolo</b> (tattiche, pezzi in presa, matti) e <b style="color:#d9b866">${pr.strategy} di strategia</b> (nessuna tattica: posizione, piano, struttura). ${pc>=60?'Prima di tutto devi calcolare meglio: è lì che perdi i punti.':pc<=40?'La tattica regge: ora serve il giudizio sulla posizione.':'Metà e metà: alterna calcolo e valutazione.'}</div>
      <div class="stat3">${['open','mid','end'].map(k=>`<div><b>${pr.phases[k]}</b><span>${PH[k]}</span></div>`).join('')}</div>`:'<div class="hint">Nessun errore grave nelle tue partite analizzate. Ottimo: analizzane altre per avere un quadro più preciso.</div>'}
      ${pr.motifs.length?`<div class="hint">Tattiche che non hai visto: ${pr.motifs.slice(0,4).map(x=>`<b>${(THEME_NAMES[x.m]||x.m).toLowerCase()}</b> ×${x.n}`).join(', ')}.</div>`:''}
      ${pr.plan.length?`<div class="lbl">Il tuo piano</div>${pr.plan.map(x=>`<div class="planrow"><span><b>${SKN[x.skill]}</b>${esc(x.why)}</span><button type="button" class="cbtn g" data-act="train-skill:${x.skill}">Allena</button></div>`).join('')}`:''}
      ${pr.kinds.slice(0,2).map(k=>`<div class="planrow"><span><b>Esercizi sulle ${KN[k]}</b>Il motivo che ti è sfuggito nelle tue partite.</span><button type="button" class="cbtn g" data-act="train-motif:${k}">Allena</button></div>`).join('')}
      ${back}</div>`;
    return;
  }
  if(T?.sub==='weekly'){
    const log=[...(s.mlog||[]), ...gameMotifLog()], ws=weeklyStats(log, Date.now()), back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>';
    const cur=ws.weeks[ws.weeks.length-1], mx=Math.max(1,...ws.weeks.map(w=>w.err));
    const bars=`<svg viewBox="0 0 300 76" aria-label="Errori per settimana" style="width:100%;height:auto">${ws.weeks.map((w,i)=>{ const h=Math.round(w.err/mx*50), x=i*50+8; const d=new Date(w.start); return `<rect x="${x}" y="${58-h}" width="34" height="${Math.max(h,1)}" rx="4" fill="${i===ws.weeks.length-1?'#81b64c':'#5a5754'}"/><text x="${x+17}" y="${54-h}" text-anchor="middle" font-size="11" font-weight="800" fill="#c3c2c1">${w.err||''}</text><text x="${x+17}" y="72" text-anchor="middle" font-size="10" fill="#8b8987">${d.getDate()}/${d.getMonth()+1}</text>`; }).join('')}</svg>`;
    const TK={fork:'fork',pin:'pin',skewer:'skewer',discovered:'discovered',doubleCheck:'discovered',backrank:'backrank',mate:'mate1',hanging:'free',defend:'save'};
    const SK={threat:'train-skill:threat',count:'train-skill:exchange',long:'train-skill:line'};
    const trainOf=m=>TK[m]?`train-motif:${TK[m]}`:SK[m]||null;
    body.innerHTML=`<div class="section"><div class="playhead"><b>Statistiche settimanali</b><span>Motivi tattici sbagliati negli esercizi e nelle tue partite analizzate, settimana per settimana (da lunedì).</span></div>
      <div class="stat3"><div><b>${cur.err}</b><span>Errori questa settimana</span></div><div><b>${cur.n}</b><span>Esercizi con un motivo</span></div><div><b>${cur.n?Math.round((cur.n-(cur.err-ws.rows.reduce((a,r)=>a+r.games,0)))/cur.n*100)+'%':'–'}</b><span>Riuscita</span></div></div>
      <div class="growth">${bars}</div>
      ${ws.stubborn.length?`<div class="hint" style="border-left:3px solid #ff8a7a;padding-left:10px">Continui a sbagliare: <b>${ws.stubborn.map(m=>MOTIF_NAMES[m].toLowerCase()).join(', ')}</b> (in almeno 3 delle ultime 4 settimane). Mettili al primo posto.</div>`:''}
      ${ws.rows.length?`<div>${ws.rows.map(r=>`<div class="wrow"><span><b>${r.name}</b><br><small>${r.n?`${r.err-r.games}/${r.n} sbagliati negli esercizi`:'nessun esercizio'}${r.games?` · ${r.games} in partita`:''}</small></span><span class="rate">${r.rate==null?'–':Math.round(r.rate*100)+'%'}</span><span class="${r.trend}" title="Settimana scorsa: ${r.prevErr}">${r.trend==='up'?'▲':r.trend==='down'?'▼':'='} ${r.prevErr}</span>${trainOf(r.m)?`<button type="button" class="cbtn" data-act="${trainOf(r.m)}">Allena</button>`:'<span></span>'}</div>`).join('')}</div><div class="hint">Percentuale = esercizi risolti di quel motivo questa settimana. ▲/▼ = errori rispetto alla settimana scorsa.</div>`
        :'<div class="hint">Ancora nessun dato: fai qualche esercizio (Allenati ora, Fondamentali, Puzzle) e analizza le tue partite.</div>'}
      ${back}</div>`;
    return;
  }
  if(T?.sub==='routine'){
    const c=CADENCES.find(x=>x.id===s.tourney?.cadence)||CADENCES[0], tb=timeBudget(c);
    body.innerHTML=`<div class="section"><div class="playhead"><b>Routine per la partita lenta</b><span>Da rileggere prima di ogni turno. Cadenza: ${esc(c.n)}.</span></div>
      <div class="lbl">A ogni mossa</div><ol class="routine">${ROUTINE.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
      <div class="lbl">Il tempo</div><ul class="routine">${tb.text.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <div class="lbl">Tra un turno e l’altro</div><ul class="routine"><li>Mangia qualcosa e cammina un po’: niente partite blitz.</li><li>Inserisci la partita e guarda solo i 2 errori più grossi, senza rimuginare.</li><li>Se hai perso: la prossima partita è nuova. Scegli un’apertura che conosci bene.</li></ul>
      <button class="btn-ghost" type="button" data-act="train-tourney" style="align-self:flex-start">‹ Programma del torneo</button></div>`;
    return;
  }
  if(T?.sub==='tourney'){
    const back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>', today=iso(Date.now());
    const tn=s.tourney;
    if(!tn){
      const def=iso(Date.now()+35*864e5);
      body.innerHTML=`<div class="section"><div class="playhead"><b>Preparazione al torneo</b><span>Un programma giorno per giorno fino al primo turno: fase base, preparazione specifica con partite lente, scarico negli ultimi 3 giorni, routine per il giorno di gara.</span></div>
        <div class="tform"><label>Data del primo turno<input type="date" id="tour-date" min="${today}" value="${def}"></label>
        <label>Cadenza<select id="tour-cad">${CADENCES.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select></label>
        <label>Tempo al giorno<select id="tour-min">${[30,45,60,90].map(m=>`<option value="${m}" ${m===45?'selected':''}>${m} minuti</option>`).join('')}</select></label></div>
        <button class="btn-main" type="button" data-act="tour-save">Crea il programma</button>${back}</div>`;
      return;
    }
    const plan=tournamentPlan(today, tn.date, tn.minutes), c=CADENCES.find(x=>x.id===tn.cadence)||CADENCES[0];
    if(!plan.length){ body.innerHTML=`<div class="section"><div class="hint">Il torneo del ${esc(tn.date)} è passato. Com’è andata? Inserisci le partite e analizzale: diventano il tuo prossimo allenamento.</div><button class="btn-main" type="button" data-act="tour-reset">Nuovo torneo</button><button class="btn-main" type="button" data-act="enter-start">Inserisci una partita</button>${back}</div>`; return; }
    const d0=plan[0], done=tn.done||{}, nd=d0.tasks.filter(t=>t.act&&done[d0.date+':'+t.id]).length, nt=d0.tasks.filter(t=>t.act).length;
    const DOW=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
    const dl=new Date(tn.date+'T12:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});
    body.innerHTML=`<div class="section"><div class="playhead"><b>${d0.left===0?'Oggi si gioca!':`Torneo tra ${d0.left} ${d0.left===1?'giorno':'giorni'}`}</b><span>${esc(dl)} · ${esc(c.n)} · ${tn.minutes} minuti al giorno</span></div>
      <div class="hint"><b>Fase: ${PHASE_NAMES[d0.phase]}.</b> ${PHASE_TEXT[d0.phase]}</div>
      <div class="lbl">Oggi${nt?` · ${nd}/${nt} fatti`:''}</div>
      ${d0.tasks.map(t=>{ const k=d0.date+':'+t.id, on=!!done[k]; return `<div class="trow">${t.act?`<button type="button" class="chk ${on?'on':''}" data-act="tour-done:${k}" aria-label="Fatto">${on?'✓':''}</button>`:''}<span><b>${esc(t.label)}</b>${t.min?`${t.min} minuti`:''}</span>${t.act?`<button type="button" class="cbtn g go" data-act="tour-go:${t.act}">Vai</button>`:''}</div>`; }).join('')}
      <div class="lbl">Prossimi giorni</div>
      <div class="wk">${plan.slice(0,7).map((d,i)=>`<div class="ph-${d.phase} ${i===0?'today':''}" title="${esc(d.tasks.map(t=>t.label).join(' · '))}">${DOW[d.dow]}<b>${+d.date.slice(8)}</b>${d.tasks.some(t=>t.act==='tour-slow')?'♞':d.tasks.some(t=>!t.act&&t.id==='rest')?'riposo':d.phase==='gara'?'gara':'•'}</div>`).join('')}</div>
      <div class="hint">♞ = partita lenta contro Stockfish (45+15): è l’allenamento più vicino al torneo. Analizzala sempre il giorno dopo.</div>
      <button class="btn-main" type="button" data-act="tour-routine">Routine di pensiero e piano del tempo</button>
      <div class="toolrow"><button class="btn-ghost" type="button" data-act="tour-reset">Cambia torneo</button></div>
      ${back}</div>`;
    return;
  }
  if(T?.sub==='causes'){""")

# hub: carte
rep("""    </div><div class="subh">Metodi dei grandi maestri</div><div class="tcards">""",
"""    </div><div class="subh">Su misura per te</div><div class="tcards">
    ${card('train-profile',icon('great',28),'#24394d','Il tuo piano dalle partite',(()=>{ const pr=myProfile(); return pr.games?`${pr.games} ${pr.games===1?'partita':'partite'}: ${pr.calc} errori di calcolo, ${pr.strategy} di strategia. Ecco cosa allenare.`:'Analizza le tue partite: l’allenamento si costruisce sui tuoi errori veri.'; })())}
    ${card('train-weekly',icon('inaccuracy',28),'#4a4020','Statistiche settimanali',(()=>{ const ws=weeklyStats([...(s.mlog||[]),...gameMotifLog()],Date.now()); return ws.stubborn.length?`Continui a sbagliare: <b>${ws.stubborn.map(m=>MOTIF_NAMES[m].toLowerCase()).join(', ')}</b>`:'I motivi tattici che sbagli, settimana per settimana.'; })())}
    ${card('train-tourney',icon('book',28),'#3d3326','Preparazione al torneo',s.tourney&&daysBetween(iso(Date.now()),s.tourney.date)>=0?`Torneo tra <b>${daysBetween(iso(Date.now()),s.tourney.date)} giorni</b>: apri il programma di oggi.`:'Programma per un torneo a cadenza classica, giorno per giorno.')}
    </div><div class="subh">Metodi dei grandi maestri</div><div class="tcards">""")
open(p,'w').write(s); print('ok')
