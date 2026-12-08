p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

rep("import { nextTask, schedule, successRate, weakThemes, nextBlindMs, mainTheme, TARGET_RATE } from './src/train/coach.js';",
    "import { nextTask, schedule, successRate, weakThemes, nextBlindMs, mainTheme, TARGET_RATE, drillEvery } from './src/train/coach.js';\nimport { safetyCheck } from './src/train/safety.js';")

# ---------- CSS ----------
rep(".smart{display:flex;",""".warnbox{position:absolute;left:4%;right:4%;bottom:4%;z-index:11;background:var(--panel);border:2px solid #f7c631;border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:10px;box-shadow:0 10px 30px rgba(0,0,0,.5)}
.warnbox b{font-size:16px;color:#f7c631}.warnbox p{margin:0;color:#fff;font-size:14px;line-height:1.4}
.warnbox .row{display:flex;gap:8px}.warnbox .row button{flex:1}
.toggle{display:flex;gap:10px;align-items:flex-start;background:var(--panel-2);border-radius:8px;padding:10px 12px;cursor:pointer}
.toggle input{margin-top:3px;accent-color:var(--accent)}.toggle b{display:block;font-size:14px}.toggle small{color:var(--fg-3);font-size:12.5px;line-height:1.4}
.levels{display:grid;grid-template-columns:repeat(auto-fit,minmax(92px,1fr));gap:6px}
.levels button{background:var(--panel-2);border-radius:8px;padding:10px 4px;font-weight:800;font-size:14px}
.levels button:hover{background:var(--panel-3)}
.enterf{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.enterf input,.enterf select{width:100%;background:var(--panel-2);border:1px solid var(--line);border-radius:6px;color:#fff;padding:9px 10px;font:inherit;font-size:14px}
.enterf label{font-size:12px;font-weight:700;color:var(--fg-3);display:flex;flex-direction:column;gap:4px}
.smart{display:flex;""")

# ---------- stato e scacchiera: inserimento partite ----------
rep("const curFen=()=>TRAIN_BOARD.has(view)?","let E=null; // partita del circolo inserita mossa per mossa\nconst curFen=()=>view==='enter'&&E?E.c.fen():TRAIN_BOARD.has(view)?")
rep("  if(TRAIN_BOARD.has(view)){ if(T?.c){","  if(view==='enter'&&E){ const h=E.c.history({verbose:true}); mv=h[h.length-1]||null; }\n  else if(TRAIN_BOARD.has(view)){ if(T?.c){")
rep("  const noBar = view==='play'||TRAIN_BOARD.has(view);","  const noBar = view==='play'||view==='enter'||TRAIN_BOARD.has(view);")
rep("function renderPlayers(){ const f=TRAIN_BOARD.has(view)?trainBar:",
    "function enterBar(color){ const me=E?.me===color; return `<div class=\"avatar\"><img src=\"${window.PIECES[color+'k']}\" alt=\"\"></div><div class=\"pname\">${me?'Tu':esc(E?.opp||'Avversario')}</div>`; }\nfunction renderPlayers(){ const f=view==='enter'?enterBar:TRAIN_BOARD.has(view)?trainBar:")
rep("  if(view==='train') return renderTrainHub(body);","  if(view==='enter') return renderEnter(body);\n  if(view==='train') return renderTrainHub(body);")
rep("document.body.classList.toggle('m-noboard', m && view!=='play' && !TRAIN_BOARD.has(view)","document.body.classList.toggle('m-noboard', m && view!=='play' && view!=='enter' && !TRAIN_BOARD.has(view)")
rep("  if(view==='puzzle'||view==='rush'){ if(!T?.c||T.state!=='play') return; }","  if(view==='enter'){ if(!E||E.c.isGameOver()) return; }\n  else if(view==='puzzle'||view==='rush'){ if(!T?.c||T.state!=='play') return; }")
rep("  if(view==='puzzle'||view==='rush'){ puzzleMove(from,to,promotion,dragged); return; }",
    "  if(view==='enter'){ let mv; try{ mv=E.c.move({from,to,promotion}); }catch{ return renderBoard(false); } sound(mv); renderBoard(!dragged); renderPanel(); return; }\n  if(view==='puzzle'||view==='rush'){ puzzleMove(from,to,promotion,dragged); return; }")
rep('    <input type="file" id="pgn-file" accept=".pgn,text/plain" hidden>',
    '    <button type="button" class="btn-ghost" data-act="enter-start" style="align-self:flex-start">Partita del circolo: inserisci le mosse sulla scacchiera</button>\n    <input type="file" id="pgn-file" accept=".pgn,text/plain" hidden>')

# ---------- Gioca: controllo di sicurezza ----------
rep("function playPrefs(){ return Object.assign({elo:1200,color:'w',tc:'blitz'}, prefs.play||{}); }",
    "function playPrefs(){ return Object.assign({elo:1200,color:'w',tc:'blitz',safety:true}, prefs.play||{}); }")
rep('    <button class="btn-main" type="button" data-act="play-go">Gioca</button>',
    '    <label class="toggle"><input type="checkbox" id="safety-in" ${s.safety!==false?\'checked\':\'\'}><span><b>Controllo di sicurezza</b><small>Prima che la tua mossa parta, ti avviso se lascia un pezzo in presa o un matto, o se c’era una cattura gratis. È l’abitudine che fa guadagnare più punti sotto i 1200.</small></span></label>\n    <button class="btn-main" type="button" data-act="play-go">Gioca</button>')
rep("  inp.onchange=()=>{ prefs.play={...playPrefs(),elo:+inp.value}; store.set('prefs',prefs); };",
    "  inp.onchange=()=>{ prefs.play={...playPrefs(),elo:+inp.value}; store.set('prefs',prefs); };\n  $('safety-in').onchange=e=>{ prefs.play={...playPrefs(),safety:e.target.checked}; store.set('prefs',prefs); };")
rep("  P={c:drill?new Chess(drill.fen):new Chess(), drill:drill||null,","  P={c:drill?new Chess(drill.fen):new Chess(), drill:drill||null, safety:!drill&&s.safety!==false, saved:0,")
rep("  const now=performance.now(); let mv; try{ mv=g.c.move(mo); }catch{ if(view==='play') renderBoard(false); return; }",
"""  if(g.safety && !mo.force && g.c.turn()===g.me){
    const u=mo.from+mo.to+(mo.promotion||''); const iss=safetyCheck(g.c.fen(), u);
    if(g.c.moves({verbose:true}).some(m=>m.from===mo.from&&m.to===mo.to) && iss.length){ showWarn(iss, mo); return; }
  }
  const now=performance.now(); let mv; try{ mv=g.c.move(mo); }catch{ if(view==='play') renderBoard(false); return; }""")
rep("function endGame(st){","""function showWarn(iss, mo){
  document.querySelector('.warnbox')?.remove(); SEL=null; renderBoard(false);
  const i=iss[0], grave=i.type==='allowsMate'||i.type==='hangs';
  const o=document.createElement('div'); o.className='warnbox';
  o.innerHTML=`<b>${grave?'Fermo un attimo':'Guarda meglio'}</b><p>${esc(i.text)}${iss[1]?' '+esc(iss[1].text):''}</p>
    <div class="row"><button class="btn-main" type="button" data-w="back" style="font-size:15px;padding:10px">Ripensaci</button><button class="btn-ghost" type="button" data-w="go">Gioca comunque</button></div>`;
  o.addEventListener('pointerdown',ev=>ev.stopPropagation());
  o.onclick=ev=>{ const b=ev.target.closest('[data-w]'); if(!b) return; o.remove();
    const s=tstats(); s.safety=s.safety||{warn:0,fixed:0}; s.safety.warn++;
    if(b.dataset.w==='back'){ s.safety.fixed++; P&&(P.saved++); if(i.sq&&i.type==='hangs'){ X=null; } }
    saveStats(s);
    if(b.dataset.w==='go') playMove({...mo, force:true}); else renderBoard(false); };
  boardEl.appendChild(o);
}
function endGame(st){""")

# ---------- allenamento: fondamentali ----------
rep("let PUZ=null, tTimer=null;","let PUZ=null, DRILLS=null, tTimer=null;\nasync function loadDrills(){ if(DRILLS) return DRILLS; try{ const r=await fetch('drills.json'); DRILLS=r.ok?await r.json():[]; }catch{ DRILLS=[]; } return DRILLS; }\nconst DRILL_T={mate1:'Matto in 1: trova lo scacco matto',free:'C’è un pezzo da prendere gratis: trovalo',save:'Un tuo pezzo è in pericolo: mettilo al sicuro'};\nconst DRILL_OK={mate1:'Scacco matto! Prima di ogni mossa chiediti: ho uno scacco che dà matto?',free:'Preso! Prima di ogni mossa chiediti: c’è qualcosa da prendere gratis?',save:'Al sicuro. Prima di ogni mossa chiediti: i miei pezzi sono tutti protetti?'};")
rep("const THEME={mate:'Matto',","const THEME={defend:'Difesa dei pezzi',mate:'Matto',")
rep("  const task=nextTask({now:Date.now(), srs:s.srs, puzzles:list, mistakes:mistakePuzzles(),",
    "  const drills=await loadDrills();\n  const task=nextTask({now:Date.now(), srs:s.srs, puzzles:list, drills, mistakes:mistakePuzzles(),")
rep("  if(a==='train-smart') return startSmart();","""  if(a==='train-smart') return startSmart();
  if(a==='train-drills') return nextDrill();
  if(a.startsWith('train-level:')){ const s=tstats(); s.rating=+a.slice(12); s.levelSet=true; saveStats(s); return renderPanel(); }""")
rep("  if(a==='train-next') return T?.smart ? startSmart() :","  if(a==='train-next') return T?.smart ? startSmart() : T?.drill ? nextDrill() :")
rep("function nextMistake(){","""let drillN=0;
async function nextDrill(){
  const list=await loadDrills(); if(!list.length){ T={mode:'puzzle',empty:true}; return enterTrain('puzzle'); }
  const s=tstats(), want=['mate1','free','save'][drillN++%3];
  const seen=new Set(s.seen); let pool=list.filter(d=>d.kind===want&&!seen.has(puzzleId(d))); if(!pool.length) pool=list.filter(d=>d.kind===want);
  startPuzzle(pool[Math.floor(Math.random()*pool.length)], 'puzzle', {drill:true});
}
function nextMistake(){""")
# testi del coach per i fondamentali
rep("    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · '))+(T.srsInfo?cdesc(T.srsInfo):''), T.mode==='rush'?'':nextB);",
    "    if(T.p.kind) return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>`, cdesc(DRILL_OK[T.p.kind])+cdesc(d)+(T.srsInfo?cdesc(T.srsInfo):''), nextB);\n    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`, cdesc([d, T.p.rating?`Difficoltà ${T.p.rating}`:'', th].filter(Boolean).join(' · '))+(T.srsInfo?cdesc(T.srsInfo):''), T.mode==='rush'?'':nextB);")
rep("  return bubble(`<span class=\"t\">${T.smart==='blind'?'Visualizzazione':'Tocca al '+side+': trova la mossa migliore'}</span>`, cdesc(tag)+intro, helpB);",
    "  if(T.p.kind) return bubble(`<span class=\"t\">${DRILL_T[T.p.kind]}</span>`, cdesc(tag+`Tocca al ${side}.`), helpB);\n  return bubble(`<span class=\"t\">${T.smart==='blind'?'Visualizzazione':'Tocca al '+side+': trova la mossa migliore'}</span>`, cdesc(tag)+intro, helpB);")
# hub: livello di partenza, fondamentali, partita del circolo
rep("  const weak=weakThemes(s.th).map(x=>({fork:'forchette',hanging:'pezzi indifesi',mate:'matti',check:'scacchi',long:'combinazioni lunghe',own:'i tuoi errori'}[x]||x));",
    "  const weak=weakThemes(s.th).map(x=>({fork:'forchette',hanging:'pezzi indifesi',mate:'matti',check:'scacchi',long:'combinazioni lunghe',own:'i tuoi errori',defend:'difesa dei pezzi'}[x]||x));")
rep("    <div class=\"smart\"><h3>Allenati ora</h3><p>Ogni volta scelgo l’esercizio che ti fa crescere di più: ripassi al momento giusto, i tuoi errori, puzzle che risolvi circa 4 volte su 5${weak.length?', più spazio a '+weak.join(' e '):''}. ${why}</p>",
    "    ${!s.levelSet&&!s.played?`<div class=\"lbl\">Che punteggio hai? Così parto dal livello giusto</div><div class=\"levels\">${[['Sotto 800',650],['800–1000',850],['1000–1200',1100],['1200–1500',1350],['Oltre 1500',1650]].map(([n,v])=>`<button type=\"button\" data-act=\"train-level:${v}\">${n}</button>`).join('')}</div>`:''}\n    <div class=\"smart\"><h3>Allenati ora</h3><p>Ogni volta scelgo l’esercizio che ti fa crescere di più: ripassi al momento giusto, i tuoi errori, ${s.rating<1100?'tanti fondamentali (matti in 1, catture gratis, pezzi da salvare), ':''}puzzle che risolvi circa 4 volte su 5${weak.length?', più spazio a '+weak.join(' e '):''}. ${why}</p>")
rep("    ${card('train-rush',","    ${card('train-drills',icon('excellent',28),'#3a4a22','Fondamentali','Matto in 1, cattura il pezzo gratis, salva il tuo pezzo: le tre domande da farsi prima di ogni mossa.')}\n    ${card('enter-start',icon('book',28),'#3d3326','Partita del circolo','Inserisci le mosse dal formulario muovendo i pezzi, poi analizzala.')}\n    ${card('train-rush',")

# ---------- inserimento partita del circolo ----------
rep("function nextMistake(){","""function renderEnter(body){
  const h=E.c.history(); let rows=''; for(let i=0;i<h.length;i+=2) rows+=`<div class="n">${i/2+1}.</div><div class="mv"><span>${fig(h[i])}</span></div><div class="mv"><span>${h[i+1]?fig(h[i+1]):''}</span></div>`;
  body.innerHTML=`<div class="section">
    <div class="playhead"><b>Partita del circolo</b><span>Muovi i pezzi per entrambi i colori, seguendo il formulario.</span></div>
    <div class="enterf"><label>Hai giocato con<select id="en-me"><option value="w" ${E.me==='w'?'selected':''}>Bianco</option><option value="b" ${E.me==='b'?'selected':''}>Nero</option></select></label>
      <label>Avversario<input id="en-opp" type="text" value="${esc(E.opp||'')}" placeholder="Nome"></label>
      <label>Risultato<select id="en-res">${['*','1-0','0-1','1/2-1/2'].map(r=>`<option ${E.res===r?'selected':''} value="${r}">${r==='*'?'—':r}</option>`).join('')}</select></label>
      <label>Mosse<input type="text" value="${h.length?Math.ceil(h.length/2):0}" disabled></label></div>
    ${h.length?`<div class="moves plain" id="pmoves" style="max-height:220px;overflow-y:auto">${rows}</div>`:'<div class="hint">Comincia con la prima mossa del Bianco.</div>'}
    <div class="toolrow"><button class="btn-ghost" type="button" data-act="enter-undo">Annulla ultima</button><button class="btn-ghost" type="button" data-act="enter-flip">Gira</button></div>
    <button class="btn-main" type="button" data-act="enter-go" ${h.length<2?'disabled':''}>Analizza la partita</button>
  </div>`;
  const ml=$('pmoves'); if(ml) ml.scrollTop=ml.scrollHeight;
  $('en-me').onchange=e=>{ E.me=e.target.value; flipped=E.me==='b'; buildSquares(); renderBoard(false); renderPlayers(); };
  $('en-opp').oninput=e=>{ E.opp=e.target.value; renderPlayers(); };
  $('en-res').onchange=e=>{ E.res=e.target.value; };
}
function enterAct(a){
  if(a==='enter-start'){ if(job) job.cancel=true; X=null; SEL=null; T=null; stopTrain(); E=E&&!E.done?E:{c:new Chess(), me:'w', opp:'', res:'*'}; view='enter'; flipped=E.me==='b'; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{} return; }
  if(!E) return;
  if(a==='enter-undo'){ E.c.undo(); renderBoard(false); renderPanel(); return; }
  if(a==='enter-flip'){ flipped=!flipped; buildSquares(); renderBoard(false); renderPlayers(); return; }
  if(a==='enter-go'){
    const c=E.c, opp=(E.opp||'Avversario').trim();
    c.setHeader('Event','Partita al circolo'); c.setHeader('Date',new Date().toISOString().slice(0,10).replace(/-/g,'.'));
    c.setHeader('White',E.me==='w'?'Tu':opp); c.setHeader('Black',E.me==='b'?'Tu':opp); c.setHeader('Result',E.res||'*');
    const pgn=c.pgn(); E.done=true; view='new'; renderPanel(); startAnalysis(pgn);
  }
}
function nextMistake(){""")
rep("function act(a){\n  if(a.startsWith('play-')) return playAct(a);","function act(a){\n  if(a.startsWith('enter-')) return enterAct(a);\n  if(a.startsWith('play-')) return playAct(a);")
rep("window.__back=()=>{","window.__back=()=>{\n  if(view==='enter'){ view='new'; flipped=false; buildSquares(); renderAll(); return true; }\n  if(document.querySelector('.warnbox')){ document.querySelector('.warnbox').remove(); return true; }")
open(p,'w').write(t); print('ok')
