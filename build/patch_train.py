p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

rep("import { moveIdeas, evalShift, LESSONS } from './src/review/explain.js';",
    "import { moveIdeas, evalShift, LESSONS } from './src/review/explain.js';\nimport { judge, updateRating, pickPuzzle, solverColor, randomSquare, ENDGAMES, puzzleId } from './src/train/puzzles.js';")

# ---------- CSS ----------
rep(".demo{display:flex;",""".modes{display:grid;grid-template-columns:repeat(3,1fr);gap:4px;padding:6px 10px;background:var(--panel-2);border-bottom:1px solid var(--line)}
.modes button{padding:9px 0;border-radius:6px;font-weight:800;font-size:14px;color:var(--fg-3)}
.modes button[aria-pressed="true"]{background:var(--panel-3);color:#fff}
.tcards{display:flex;flex-direction:column;gap:10px}
.tcard{display:flex;gap:14px;align-items:center;text-align:left;background:var(--panel-2);border-radius:10px;padding:14px;border:2px solid transparent}
.tcard:hover{border-color:var(--line)}
.tcard.main{border-color:var(--accent)}
.tcard .ti{width:44px;height:44px;border-radius:10px;display:grid;place-items:center;flex:none;font-size:22px}
.tcard b{display:block;font-size:16px;color:#fff}.tcard small{color:var(--fg-2);font-size:13px;line-height:1.4}
.tcard:disabled{opacity:.5;cursor:default}
.tstats{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.tstats div{background:var(--panel-2);border-radius:8px;padding:10px;text-align:center}
.tstats b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.tstats span{font-size:12px;color:var(--fg-3);font-weight:700}
.tags{display:flex;gap:6px;flex-wrap:wrap}
.lives{letter-spacing:2px;color:#e0503c}
.bprompt{position:absolute;inset:0;display:grid;place-items:center;font-size:26cqi;font-weight:800;color:rgba(255,255,255,.88);text-shadow:0 4px 22px rgba(0,0,0,.55);pointer-events:none;z-index:4;font-variant-numeric:tabular-nums}
.board.nocoords .co{display:none}
.end-row{display:flex;gap:12px;align-items:center;text-align:left;background:var(--panel-2);border-radius:8px;padding:12px}
.end-row b{display:block;color:#fff}.end-row small{color:var(--fg-3);font-size:12.5px}
.end-row .ok{margin-left:auto;color:var(--accent-h);font-weight:800}
.demo{display:flex;""")

# ---------- barra delle modalità ----------
rep('      <button class="btn-ghost" id="btn-play" type="button">Gioca</button>','      <button class="btn-ghost" id="btn-play" type="button" hidden>Gioca</button>')
rep('    <div class="tabs" role="tablist" id="tabs">','''    <div class="modes" id="modes" role="group" aria-label="Modalità">
      <button type="button" data-mode="review">Revisione</button><button type="button" data-mode="play">Gioca</button><button type="button" data-mode="train">Allenati</button>
    </div>
    <div class="tabs" role="tablist" id="tabs">''')
rep('<div class="board" id="board">','<div class="board" id="board"><div class="bprompt" id="bprompt" hidden></div>')

# ---------- stato e scacchiera ----------
rep("const curFen=()=>view==='play'&&P?P.c.fen():",
    "let T=null; const TRAIN_BOARD=new Set(['puzzle','rush','coords']);\nconst START_FEN='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';\nconst curFen=()=>TRAIN_BOARD.has(view)?(T?.c?T.c.fen():START_FEN):view==='play'&&P?P.c.fen():")
rep("  if(view==='play'&&P){ const h=P.c.history({verbose:true}); mv=h[h.length-1]||null; }",
    "  if(TRAIN_BOARD.has(view)){ if(T?.c){ const h=T.c.history({verbose:true}); mv=h[h.length-1]||null; if(mv&&T.mark&&T.mark.sq===mv.to) cls=T.mark.cls; } }\n  else if(view==='play'&&P){ const h=P.c.history({verbose:true}); mv=h[h.length-1]||null; }")
rep("  if(X?.hint) setHl(X.hint,'rgba(92,139,176,.8)');",
    "  if(X?.hint) setHl(X.hint,'rgba(92,139,176,.8)');\n  if(TRAIN_BOARD.has(view)&&T?.hintSq) setHl(T.hintSq,'rgba(92,139,176,.8)');\n  if(view==='coords'&&T?.flash) setHl(T.flash.sq, T.flash.ok?'rgba(129,182,76,.85)':'rgba(224,80,60,.8)');\n  { const bp=$('bprompt'); bp.hidden=!(view==='coords'&&T?.started&&!T.over); if(!bp.hidden) bp.textContent=T.target; boardEl.classList.toggle('nocoords', view==='coords'); }")
rep("  bar.style.visibility = view==='play' ? 'hidden' : ''; if(view==='play') return;",
    "  const noBar = view==='play'||TRAIN_BOARD.has(view); bar.style.visibility = noBar ? 'hidden' : ''; if(noBar) return;")
rep("function renderPlayers(){ const f=view==='play'&&P?playBar:playerHTML;",
    "function trainBar(color){ const s=tstats(), me=T?.p?solverColor(T.p):'w';\n  const name = view==='coords' ? (color==='w'?'Coordinate':'') : color===me ? `Tu <span class=\"prating\">(${s.rating})</span>` : (T?.mode==='mistakes'?'Dalla tua partita':'Puzzle');\n  return name?`<div class=\"avatar\"><img src=\"${window.PIECES[color+'k']}\" alt=\"\"></div><div class=\"pname\">${name}</div>`:''; }\nfunction renderPlayers(){ const f=TRAIN_BOARD.has(view)?trainBar:view==='play'&&P?playBar:playerHTML;")

# ---------- pannello ----------
rep("  const playing=(view==='play'||view==='playsetup');",
    "  const playing=(view==='play'||view==='playsetup');\n  const mode = playing ? 'play' : (view==='train'||TRAIN_BOARD.has(view)) ? 'train' : 'review';\n  document.querySelectorAll('#modes [data-mode]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.mode===mode));")
rep("  $('btn-new').hidden = playing;\n  $('ptitle').innerHTML = playing ? 'Gioca' : 'Revisione<span class=\"long\"> partita</span>';",
    "  $('btn-new').hidden = mode!=='review';\n  $('ptitle').innerHTML = mode==='play' ? 'Gioca' : mode==='train' ? 'Allenamento' : 'Revisione<span class=\"long\"> partita</span>';\n  if(view==='train') return renderTrainHub(body);\n  if(TRAIN_BOARD.has(view)) return renderTrain(body);")
rep("""  const show = m && view==='review' && R && (tab==='rev'||X);
  el.hidden=!show; el.innerHTML = show ? coachHTML() : '';
  document.body.classList.toggle('m-noboard', m && view!=='play' && (view!=='review' || (tab==='sum'&&!X)));""",
"""  const showT = m && TRAIN_BOARD.has(view);
  const show = showT || (m && view==='review' && R && (tab==='rev'||X));
  el.hidden=!show; el.innerHTML = showT ? trainCoach() : show ? coachHTML() : '';
  document.body.classList.toggle('m-noboard', m && view!=='play' && !TRAIN_BOARD.has(view) && (view!=='review' || (tab==='sum'&&!X)));""")

# ---------- input sulla scacchiera ----------
rep("  if(view==='play'){ if(!P||P.over||P.c.turn()!==P.me) return; } else if(!R||view!=='review') return;",
    "  if(view==='coords'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq) coordsTap(sq); e.preventDefault(); return; }\n  if(view==='puzzle'||view==='rush'){ if(!T?.c||T.state!=='play') return; }\n  else if(view==='play'){ if(!P||P.over||P.c.turn()!==P.me) return; } else if(!R||view!=='review') return;")
rep("  if(view==='play'){ playMove({from,to,promotion},dragged); return; }",
    "  if(view==='puzzle'||view==='rush'){ puzzleMove(from,to,promotion,dragged); return; }\n  if(view==='play'){ playMove({from,to,promotion},dragged); return; }")

# ---------- finali: partita da posizione con obiettivo ----------
rep("""async function startGame(colorPick){
  const s=playPrefs(); const color=colorPick || (s.color==='r'?(Math.random()<.5?'w':'b'):s.color);
  const preset=PRESETS.find(x=>x.id===s.tc)||PRESETS[1];
  if(P?.eng) P.eng.halt();
  P={c:new Chess(), me:color, elo:s.elo, preset,""","""async function startGame(colorPick, drill){
  const s=playPrefs(); const color = drill ? new Chess(drill.fen).turn() : colorPick || (s.color==='r'?(Math.random()<.5?'w':'b'):s.color);
  const preset = drill ? PRESETS.find(x=>x.id==='none') : PRESETS.find(x=>x.id===s.tc)||PRESETS[1];
  if(P?.eng) P.eng.halt();
  stopTrain();
  P={c:drill?new Chess(drill.fen):new Chess(), drill:drill||null, me:color, elo:drill?SF_MAX:s.elo, preset,""")
rep("  eng.setHeader('Event','Partita contro Stockfish 19');","  eng.setHeader('Event', drill ? 'Finale: '+drill.n : 'Partita contro Stockfish 19');")
rep("  o.innerHTML=`<div class=\"card\"><h2>${st.result==='1/2-1/2'?'Patta':won?'Hai vinto!':'Hai perso'}</h2><p>${esc(st.reason)}</p>",
    """  const ok = g.drill && ((g.drill.goal==='win'&&won)||(g.drill.goal==='draw'&&st.result==='1/2-1/2'));
  if(ok){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }
  if(g.drill){ o.innerHTML=`<div class="card"><h2>${ok?'Esercizio riuscito!':'Non ci sei riuscito'}</h2><p>${esc(st.reason)}${ok?'':' · '+esc(g.drill.tip)}</p>
    <button class="btn-main" type="button" data-go="play-drill-retry">${ok?'Rifallo':'Riprova'}</button><button class="btn-ghost" type="button" data-go="train-ends">Altri finali</button></div><button class="x" type="button" aria-label="Chiudi">✕</button>`; }
  else o.innerHTML=`<div class="card"><h2>${st.result==='1/2-1/2'?'Patta':won?'Hai vinto!':'Hai perso'}</h2><p>${esc(st.reason)}</p>""")
rep("""    <div class="playhead"><b>Contro Stockfish 19 · ${levelName(P.elo)}</b><span>${P.elo>=SF_MAX?'Forza massima':P.elo+' Elo'} · ${P.preset.n} ${P.preset.s}</span></div>""",
"""    ${P.drill?`<div class="playhead"><b>${esc(P.drill.n)}</b><span>Obiettivo: ${P.drill.goal==='win'?'vinci':'pareggia'} contro Stockfish 19 alla massima forza</span></div><div class="hint">${esc(P.drill.tip)}</div>`
      :`<div class="playhead"><b>Contro Stockfish 19 · ${levelName(P.elo)}</b><span>${P.elo>=SF_MAX?'Forza massima':P.elo+' Elo'} · ${P.preset.n} ${P.preset.s}</span></div>`}""")
rep("  if(a==='play-go') return startGame();","  if(a==='play-go') return startGame();\n  if(a==='play-drill-retry') return startGame(undefined, g?.drill);")
rep("      : `<div class=\"toolrow\"><button class=\"btn-ghost\" type=\"button\" data-act=\"play-draw\">Proponi patta</button>",
    "      : P.drill ? `<div class=\"toolrow\"><button class=\"btn-ghost\" type=\"button\" data-act=\"play-drill-retry\">Ricomincia</button><button class=\"btn-ghost\" type=\"button\" data-act=\"train-ends\">Altri finali</button></div>`\n      : `<div class=\"toolrow\"><button class=\"btn-ghost\" type=\"button\" data-act=\"play-draw\">Proponi patta</button>")
rep("      ? `<button class=\"btn-main\" type=\"button\" data-act=\"play-analyze\">Analizza la partita</button>",
    "      ? P.drill ? `<button class=\"btn-main\" type=\"button\" data-act=\"play-drill-retry\">Riprova</button><div class=\"toolrow\"><button class=\"btn-ghost\" type=\"button\" data-act=\"train-ends\">Altri finali</button></div>`\n      : `<button class=\"btn-main\" type=\"button\" data-act=\"play-analyze\">Analizza la partita</button>")

# ---------- azioni ----------
rep("function act(a){\n  if(a.startsWith('play-')) return playAct(a);","function act(a){\n  if(a.startsWith('play-')) return playAct(a);\n  if(a.startsWith('train-')) return trainAct(a);")

# ---------- logica dell'allenamento ----------
rep("/* ---- suoni ---- */","""/* ---- allenamento ---- */
let PUZ=null, tTimer=null;
function tstats(){ return Object.assign({rating:1200,played:0,solved:0,streak:0,best:0,rushBest:0,coordsBest:0,seen:[],ends:{}}, store.get('train')||{}); }
function saveStats(s){ s.seen=(s.seen||[]).slice(-900); store.set('train',s); }
async function loadPuzzles(){ if(PUZ) return PUZ; try{ const r=await fetch('puzzles.json'); PUZ=r.ok?await r.json():[]; }catch{ PUZ=[]; } return PUZ; }
const uciObj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
const THEME={mate:'Matto',fork:'Forchetta',hanging:'Pezzo indifeso',check:'Scacco',long:'Combinazione lunga'};
function mistakePuzzles(){
  const out=[];
  for(const g of (store.get('games')||[])){
    let rv; try{ rv=buildReview(g.pgn,g.an,{label:''},g.pm); }catch{ continue; }
    const h=rv.headers, me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null;
    for(const m of rv.moves){
      if(!['mistake','blunder','miss'].includes(m.cls)||!m.bestUci||(me&&m.color!==me)) continue;
      const ls=rv.an[m.i-1]||[]; if(!ls.length) continue; const wb=winOf(ls[0].s);
      out.push({fen:rv.fens[m.i-1], moves:[m.bestUci], accept:ls.filter(l=>wb-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, rating:0,
        played:m.san, cls:m.cls, n:Math.ceil(m.i/2), game:`${h.White&&h.White!=='?'?h.White:'Bianco'} – ${h.Black&&h.Black!=='?'?h.Black:'Nero'}`});
    }
  }
  return out;
}
function stopTrain(){ clearInterval(tTimer); tTimer=null; }
function enterTrain(v){ X=null; SEL=null; engine.halt(); document.querySelector('.gameover')?.remove(); view=v; buildSquares(); renderBoard(false); renderPlayers(); renderPanel(); try{ scrollTo(0,0); }catch{} }
function startPuzzle(p, mode){
  const keep = mode==='rush' ? {rush:T?.rush, rushSeen:T?.rushSeen} : mode==='mistakes' ? {list:T?.list, mi:T?.mi} : {};
  T={...keep, mode, p, c:new Chess(p.fen), idx:0, state:'play', failed:false, usedHelp:false, mark:null, hintSq:null};
  flipped = solverColor(p)==='b';
  enterTrain(mode==='rush'?'rush':'puzzle');
  if(p.setup!==false){ T.state='wait'; renderPanel(); const myT=T;
    setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(p.moves[0])); T.idx=1; T.state='play'; sound(mv); renderBoard(true); renderPanel(); },650); }
}
function recordResult(ok){
  const s=tstats();
  if(T.mode==='puzzle'){ const before=s.rating; s.rating=updateRating(s.rating,T.p.rating,ok,s.played); T.delta=s.rating-before; s.played++;
    if(ok){ s.solved++; s.streak++; s.best=Math.max(s.best,s.streak); } else s.streak=0; s.seen.push(puzzleId(T.p)); }
  if(T.mode==='rush' && ok) T.rush.score++;
  saveStats(s);
}
function puzzleMove(from,to,promotion,dragged){
  if(!T||T.state!=='play') return renderBoard(false);
  const p=T.p, fen=T.c.fen(), uci=from+to+(promotion||'');
  const first = T.idx===(p.setup===false?0:1);
  if(judge(fen, p.moves[T.idx], uci, first?(p.accept||[]):[])==='wrong'){
    let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
    sound(mv); T.state='wrong'; T.mark={sq:to,cls:'blunder'}; renderBoard(!dragged);
    if(!T.failed){ T.failed=true; recordResult(false); }
    if(T.mode==='rush'){ T.rush.lives--; renderPanel(); const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },750); return; }
    renderPanel(); const myT=T;
    setTimeout(()=>{ if(T!==myT||T.state!=='wrong') return; T.c.undo(); T.state='play'; T.mark=null; renderBoard(false); renderPanel(); },800);
    return;
  }
  const mv=T.c.move({from,to,promotion}); sound(mv); T.idx++; T.mark={sq:to,cls:'best'}; T.hintSq=null;
  if(T.idx>=p.moves.length || T.c.isGameOver()){
    T.state='solved'; if(!T.failed) recordResult(!T.usedHelp); renderBoard(!dragged); renderPanel(); renderPlayers();
    if(T.mode==='rush'){ const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },500); }
    return;
  }
  T.state='wait'; renderBoard(!dragged); renderPanel(); const myT=T;
  setTimeout(()=>{ if(T!==myT) return; const r=T.c.move(uciObj(p.moves[T.idx])); T.idx++; T.mark=null; T.state='play'; sound(r); renderBoard(true); renderPanel(); },500);
}
function showSolution(){
  if(!T||T.state==='solved') return;
  if(!T.failed){ T.failed=true; recordResult(false); }
  T.usedHelp=true; T.state='shown'; T.hintSq=null; const myT=T;
  if(T.c.history().length>=T.idx+1 && T.mark?.cls==='blunder') T.c.undo();
  const step=()=>{ if(T!==myT||T.idx>=T.p.moves.length){ if(T===myT){ T.state='solved'; T.mark=null; renderPanel(); renderPlayers(); } return; }
    const mv=T.c.move(uciObj(T.p.moves[T.idx])); T.idx++; T.mark={sq:mv.to,cls:'best'}; sound(mv); renderBoard(true); setTimeout(step,650); };
  step();
}
async function nextPuzzle(){
  const list=await loadPuzzles(); if(!list.length){ T={mode:'puzzle',empty:true}; return enterTrain('puzzle'); }
  const s=tstats(); startPuzzle(pickPuzzle(list, s.rating, new Set(s.seen)), 'puzzle');
}
async function startRush(){
  const list=await loadPuzzles(); if(!list.length) return;
  stopTrain(); T={rush:{score:0,lives:3,end:performance.now()+180000,level:650},rushSeen:[]};
  nextRush();
  tTimer=setInterval(()=>{ if(!T?.rush) return stopTrain(); const left=T.rush.end-performance.now(); const el=$('t-time'); if(el) el.textContent=fmt(Math.max(0,left));
    if(left<=0&&!T.rush.over) endRush(); },200);
}
function nextRush(){
  const r=T?.rush; if(!r||r.over) return;
  if(r.lives<=0||performance.now()>=r.end) return endRush();
  const p=pickPuzzle(PUZ, r.level, new Set(T.rushSeen)); T.rushSeen.push(puzzleId(p)); r.level+=60;
  startPuzzle(p,'rush');
}
function endRush(){ const r=T.rush; r.over=true; T.state='over'; stopTrain(); const s=tstats(); r.record=r.score>s.rushBest; s.rushBest=Math.max(s.rushBest,r.score); saveStats(s); soundTone(r.record?[523,659,784,1047]:[523,523]); renderPanel(); }
function startCoords(){ stopTrain(); T={mode:'coords',score:0,started:false,over:false,target:randomSquare(),flash:null}; flipped=false; enterTrain('coords'); }
function coordsGo(){ T.started=true; T.over=false; T.score=0; T.end=performance.now()+30000; T.target=randomSquare(); renderBoard(false); renderPanel();
  tTimer=setInterval(()=>{ if(view!=='coords'||!T||T.mode!=='coords') return stopTrain(); const left=T.end-performance.now(); const el=$('t-time'); if(el) el.textContent=fmt(Math.max(0,left));
    if(left<=0){ stopTrain(); T.over=true; T.started=false; const s=tstats(); T.record=T.score>s.coordsBest; s.coordsBest=Math.max(s.coordsBest,T.score); saveStats(s); renderBoard(false); renderPanel(); } },100); }
function coordsTap(sq){
  if(!T||!T.started||T.over) return;
  const ok=sq===T.target; if(ok){ T.score++; T.target=randomSquare(Math.random,T.target); }
  T.flash={sq,ok}; renderBoard(false); const sc=$('t-score'); if(sc) sc.textContent=T.score; renderMobileCoach();
  const f=T.flash; setTimeout(()=>{ if(T?.flash===f){ T.flash=null; renderBoard(false); } },220);
}
function trainAct(a){
  if(a==='train-hub'){ stopTrain(); T=null; flipped=false; return enterTrain('train'); }
  if(a==='train-ends'){ stopTrain(); T={sub:'ends'}; if(P&&P.drill){ P=null; } flipped=false; return enterTrain('train'); }
  if(a==='train-puzzle') return nextPuzzle();
  if(a==='train-next') return T?.mode==='mistakes' ? nextMistake() : nextPuzzle();
  if(a==='train-rush') return startRush();
  if(a==='train-coords') return startCoords();
  if(a==='train-coords-go') return coordsGo();
  if(a==='train-mistakes'){ const list=mistakePuzzles(); if(!list.length) return; T={list, mi:-1}; return nextMistake(); }
  if(a==='train-hint'){ if(T?.state!=='play') return; T.hintSq=T.p.moves[T.idx].slice(0,2); if(!T.failed){ T.failed=true; T.usedHelp=true; recordResult(false); } renderBoard(false); renderPanel(); return; }
  if(a==='train-solution') return showSolution();
  if(a.startsWith('train-end:')){ const d=ENDGAMES.find(e=>e.id===a.slice(10)); if(d) startGame(undefined,d); return; }
}
function nextMistake(){ const list=T.list; T.mi=(T.mi+1)%list.length; startPuzzle(list[T.mi],'mistakes'); }
function trainCoach(){
  if(!T) return '';
  if(view==='coords'){
    if(T.over) return bubble(`${icon(T.record?'brilliant':'best',24)}<span class="t">${T.score} case in 30 secondi${T.record?' · nuovo record!':''}</span>`, cdesc('Più sei veloce a trovare le case, più velocemente leggi le varianti.'), '<button type="button" class="cbtn g" data-act="train-coords-go">Ancora</button>');
    if(!T.started) return bubble('<span class="t">Tocca la casa indicata, più veloce che puoi</span>', cdesc('Hai 30 secondi. Le coordinate sul bordo sono nascoste.'), '<button type="button" class="cbtn g" data-act="train-coords-go">Via!</button>');
    return bubble(`<span class="t">Tocca <b>${T.target}</b></span>`, cdesc(`Punti: <b id="t-score">${T.score}</b> · tempo <b id="t-time">${fmt(Math.max(0,T.end-performance.now()))}</b>`));
  }
  if(T.empty) return bubble('<span class="t">Nessun puzzle disponibile</span>', cdesc('Il file dei puzzle non si è caricato. Riprova più tardi.'));
  if(T.rush?.over){ const r=T.rush; return bubble(`${icon(r.record?'brilliant':'best',24)}<span class="t">Hai risolto ${r.score} puzzle${r.record?' · nuovo record!':''}</span>`, cdesc(`Record: ${tstats().rushBest}`), '<button type="button" class="cbtn g" data-act="train-rush">Ancora</button><button type="button" class="cbtn" data-act="train-hub">Allenamento</button>'); }
  const side = solverColor(T.p)==='w'?'Bianco':'Nero';
  const helpB = T.mode!=='rush' ? '<button type="button" class="cbtn" data-act="train-hint">Suggerimento</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>' : '';
  const nextB = `<button type="button" class="cbtn g" data-act="train-next">${T.mode==='mistakes'?'Prossimo errore':'Prossimo puzzle'}</button>`;
  const intro = T.mode==='mistakes' ? cdesc(`${esc(T.p.game)}, mossa ${T.p.n}: in partita è stato giocato ${fig(T.p.played)} (${CL[T.p.cls].n.toLowerCase()}).`) : '';
  if(T.state==='wait') return bubble(`<span class="t">${T.idx===0?'Guarda la mossa dell’avversario…':'Risposta dell’avversario…'}</span>`, intro);
  if(T.state==='wrong') return bubble(`${icon('blunder',24)}<span class="t">Non è questa${T.mode==='rush'?' · una vita in meno':'. Riprova'}</span>`, intro);
  if(T.state==='solved'){
    const d = T.mode==='puzzle' && T.delta!=null ? `Punteggio ${tstats().rating} (${T.delta>=0?'+':''}${T.delta})` : '';
    const th = (T.p.themes||[]).filter(x=>THEME[x]).map(x=>THEME[x]+(x==='mate'&&T.p.themes.find(y=>/^mateIn/.test(y))?' in '+T.p.themes.find(y=>/^mateIn/.test(y)).slice(6):'')).join(' · ');
    return bubble(`${icon(T.failed?'good':'best',24)}<span class="t">${T.failed?'Soluzione mostrata':'Risolto!'}</span>`, cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · ')), T.mode==='rush'?'':nextB);
  }
  if(T.state==='shown') return bubble('<span class="t">Ecco la soluzione…</span>', '');
  return bubble(`<span class="t">Tocca al ${side}: trova la mossa migliore</span>`, intro, helpB);
}
function renderTrain(body){
  const s=tstats();
  let extra='';
  if(T?.rush){ const r=T.rush; extra=`<div class="tstats"><div><b id="t-score">${r.score}</b><span>Risolti</span></div><div><b class="lives">${'♥'.repeat(Math.max(0,r.lives))}${'♡'.repeat(Math.max(0,3-r.lives))}</b><span>Vite</span></div><div><b id="t-time">${fmt(Math.max(0,r.end-performance.now()))}</b><span>Tempo</span></div></div>`; }
  else if(view==='coords') extra=`<div class="tstats"><div><b>${T?.score??0}</b><span>Punti</span></div><div><b>${s.coordsBest}</b><span>Record</span></div><div><b>30 s</b><span>Durata</span></div></div>`;
  else if(T?.mode==='puzzle') extra=`<div class="tstats"><div><b>${s.rating}</b><span>Punteggio</span></div><div><b>${s.streak}</b><span>Di fila</span></div><div><b>${s.solved}</b><span>Risolti</span></div></div>`;
  else if(T?.mode==='mistakes') extra=`<div class="hint">Errore ${T.mi+1} di ${T.list.length} dalle tue partite analizzate.</div>`;
  body.innerHTML=`<div class="section">${isMobile()?'':trainCoach()}${extra}<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
}
function renderTrainHub(body){
  const s=tstats();
  if(T?.sub==='ends'){
    body.innerHTML=`<div class="section"><div class="hint">Giochi contro Stockfish 19 alla massima forza: non regala niente.</div>
      ${ENDGAMES.map(e=>`<button type="button" class="end-row" data-act="train-end:${e.id}"><span><b>${esc(e.n)}</b><small>Obiettivo: ${e.goal==='win'?'vinci':'pareggia'}</small></span>${s.ends[e.id]?'<span class="ok">✓</span>':''}</button>`).join('')}
      <button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  const nm = mistakePuzzles().length, done=ENDGAMES.filter(e=>s.ends[e.id]).length;
  const card=(act,ic,bg,title,sub,cls='',dis=false)=>`<button type="button" class="tcard ${cls}" data-act="${act}" ${dis?'disabled':''}><span class="ti" style="background:${bg}">${ic}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
  body.innerHTML=`<div class="section"><div class="tcards">
    ${card('train-puzzle',icon('brilliant',28),'#1d4f4c','Puzzle',`Tattiche create con Stockfish 19. Il tuo punteggio: <b>${s.rating}</b> · risolti ${s.solved}`,'main')}
    ${card('train-rush',icon('great',28),'#24394d','Sfida a tempo',`3 minuti, 3 vite, sempre più difficili. Record: <b>${s.rushBest}</b>`)}
    ${card('train-mistakes',icon('blunder',28),'#4d2622','I tuoi errori', nm?`${nm} posizioni dalle partite che hai analizzato: trova la mossa giusta.`:'Analizza una partita: qui ritroverai i tuoi errori da correggere.','',!nm)}
    ${card('train-ends',icon('book',28),'#4a3b28','Finali',`Matti base, re e pedone, Lucena contro Stockfish al massimo. Completati: <b>${done}/${ENDGAMES.length}</b>`)}
    ${card('train-coords',icon('best',28),'#2e4420','Coordinate',`Trova le case a colpo d’occhio. Record: <b>${s.coordsBest}</b> in 30 secondi`)}
  </div></div>`;
}
$('modes').onclick=e=>{
  const b=e.target.closest('[data-mode]'); if(!b||view==='progress') return; const m=b.dataset.mode;
  stopTrain(); document.querySelector('.gameover')?.remove();
  if(m==='train'){ T=null; flipped=false; return enterTrain('train'); }
  if(m==='review'){ T=null; X=null; view='review'; flipped=false; buildSquares(); renderAll(); return; }
  if(m==='play'){ T=null; if(P&&!P.over&&!P.drill){ view='play'; flipped=P.me==='b'; buildSquares(); renderAll(); return; }
    X=null; engine.halt(); view='playsetup'; flipped=false; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{} }
};

/* ---- suoni ---- */""")

# ---------- tasto Indietro di Android ----------
rep("window.__back=()=>{\n  if(promoOpen) return true;","window.__back=()=>{\n  if(promoOpen) return true;\n  if(TRAIN_BOARD.has(view)||(view==='train'&&T?.sub)){ trainAct('train-hub'); return true; }\n  if(view==='train'){ view='review'; flipped=false; buildSquares(); renderAll(); return true; }")
open(p,'w').write(t); print('ok')
