p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b,cnt=1):
    global t
    assert t.count(a)==cnt,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)

# ---------- import dei moduli ----------
rep("import { Chess } from './chess.js';","""import { Chess } from './chess.js';
import { gameStatus } from './src/core/rules.js';
import { Clock, PRESETS, fmt } from './src/core/clock.js';
import { engineSetup, goCommand, thinkTime, pickMove, levelName, SF_MIN, SF_MAX } from './src/engine/strength.js';""")

# ---------- CSS ----------
rep(".demo{display:flex;",""".pclock.low{background:#e25d5d!important;color:#fff!important}
.seg.s3{grid-template-columns:repeat(3,1fr)}.seg.s5{grid-template-columns:repeat(5,minmax(0,1fr))}
@media (max-width:420px){.seg.s5{grid-template-columns:repeat(3,1fr)}}
.elo{background:var(--panel-2);border-radius:8px;padding:12px 14px;display:flex;flex-direction:column;gap:10px}
.elo-v{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.elo-v b{font-size:20px}.elo-v span{color:var(--fg-2);font-weight:700;font-variant-numeric:tabular-nums}
.elo input{width:100%;accent-color:var(--accent)}
.playhead{display:flex;flex-direction:column;gap:2px}.playhead b{font-size:16px}.playhead span{color:var(--fg-3);font-size:13px;font-weight:600}
.pstatus{font-weight:800;font-size:15px;min-height:22px;color:var(--fg-2)}
.pstatus.me{color:var(--accent-h)}
.moves.plain .mv{font-weight:600}
.btn-ghost.danger{background:#b23b2f;color:#fff}
.gameover{position:absolute;inset:0;display:grid;place-items:center;z-index:12;background:rgba(0,0,0,.45);border-radius:3px;animation:fadein .25s ease-out}
.gameover .card{background:var(--panel);border-radius:12px;padding:20px 18px;width:min(86%,320px);display:flex;flex-direction:column;gap:10px;text-align:center;box-shadow:0 12px 40px rgba(0,0,0,.5)}
.gameover .card h2{margin:0;font-size:24px}.gameover .card p{margin:0;color:var(--fg-2);font-size:14px}
.gameover .x{position:absolute;top:8px;right:10px;color:#fff;font-size:20px;padding:4px 8px}
@keyframes fadein{from{opacity:0}to{opacity:1}}
.mat{color:var(--fg-3);font-weight:700;font-size:13px;margin-left:6px}
.demo{display:flex;""")

# ---------- intestazione: pulsante Gioca ----------
rep('<button class="btn-ghost" id="btn-sound" type="button" aria-label="Suoni"></button>',
    '<button class="btn-ghost" id="btn-sound" type="button" aria-label="Suoni"></button>\n      <button class="btn-ghost" id="btn-play" type="button">Gioca</button>')

# ---------- stato ----------
rep("const curFen=()=>X?X.fens[X.fens.length-1]:(R?R.fens[ply]:new Chess().fen());",
    "let P=null, playEngine=null; // P = partita in corso contro Stockfish\nconst curFen=()=>view==='play'&&P?P.c.fen():X?X.fens[X.fens.length-1]:(R?R.fens[ply]:new Chess().fen());")

# ---------- scacchiera: ultima mossa in gioco, arrocco animato, re sotto scacco ----------
rep("  if(X){\n    mv=X.moves[X.moves.length-1]||null;",
    "  if(view==='play'&&P){ const h=P.c.history({verbose:true}); mv=h[h.length-1]||null; }\n  else if(X){\n    mv=X.moves[X.moves.length-1]||null;")
rep("""    if(animate && mv && p.square===mv.to){
      const [fx,fy]=sqXY(mv.from); e.style.transform=`translate(${fx*100}%,${fy*100}%)`;""",
"""    const rk = mv && /[kq]/.test(mv.flags) ? (mv.color==='w'?(mv.flags.includes('k')?['h1','f1']:['a1','d1']):(mv.flags.includes('k')?['h8','f8']:['a8','d8'])) : null;
    const fromSq = mv && p.square===mv.to ? mv.from : rk && p.square===rk[1] ? rk[0] : null;
    if(animate && fromSq){
      const [fx,fy]=sqXY(fromSq); e.style.transform=`translate(${fx*100}%,${fy*100}%)`;""")
rep("  if(X?.hint) setHl(X.hint,'rgba(92,139,176,.8)');",
"""  if(X?.hint) setHl(X.hint,'rgba(92,139,176,.8)');
  if(pos.inCheck()){ const k=pos.board().flat().find(q=>q&&q.type==='k'&&q.color===pos.turn()); if(k) setHl(k.square,'radial-gradient(circle, rgba(255,40,40,.95) 0%, rgba(231,0,0,.55) 40%, rgba(169,0,0,0) 78%)'); }""")
rep("  const bar=$('evalbar'); bar.classList.toggle('flipped',flipped);",
    "  const bar=$('evalbar'); bar.classList.toggle('flipped',flipped);\n  bar.style.visibility = view==='play' ? 'hidden' : ''; if(view==='play') return;")

# ---------- giocatori in partita ----------
rep("function renderPlayers(){ $('ptop').innerHTML=playerHTML(flipped?'w':'b'); $('pbot').innerHTML=playerHTML(flipped?'b':'w'); }",
"""function renderPlayers(){ const f=view==='play'&&P?playBar:playerHTML; $('ptop').innerHTML=f(flipped?'w':'b'); $('pbot').innerHTML=f(flipped?'b':'w'); }
function playBar(color){
  const me=color===P.me, now=performance.now(), r=P.clock.remaining(color,now);
  let mat=0; for(const q of P.c.board().flat()) if(q&&q.type!=='k') mat+=(q.color===color?1:-1)*VAL[q.type];
  const name = me ? 'Tu' : `Stockfish 19 · ${levelName(P.elo)}`;
  const elo = me ? '' : `<span class="prating">(${P.elo>=SF_MAX?'max':P.elo})</span>`;
  const on = !P.over && P.clock.running && P.clock.turn===color;
  return `<div class="avatar"><img src="${window.PIECES[color+'k']}" alt=""></div><div class="pname">${name}${elo}${mat>0?`<span class="mat">+${mat}</span>`:''}</div>
    <div class="pright">${r!=null?`<div class="pclock${on?' on':''}${r<20000?' low':''}" id="clk-${color}">${fmt(r)}</div>`:''}</div>`;
}""")

# ---------- pannello: viste di gioco ----------
rep("  if(view!=='review') renderMobileCoach();\n  if(view==='new') return renderNew(body);",
    "  if(view!=='review') renderMobileCoach();\n  $('btn-play').textContent = (view==='play'||view==='playsetup') ? 'Revisione' : 'Gioca';\n  if(view==='playsetup') return renderPlaySetup(body);\n  if(view==='play') return renderPlay(body);\n  if(view==='new') return renderNew(body);")
rep("  document.body.classList.toggle('m-noboard', m && (view!=='review' || (tab==='sum'&&!X)));",
    "  document.body.classList.toggle('m-noboard', m && view!=='play' && (view!=='review' || (tab==='sum'&&!X)));")
rep("  if(L.over) return `<div class=\"lbl\">Partita finita in questa posizione</div>`;",
    "  if(L.over) return `<div class=\"lbl\">${esc(gameStatus(new Chess(curFen())).reason||'Partita finita')}</div>`;")

# ---------- interazione: mosse in partita ----------
rep("  if(!R||view!=='review'||promoOpen||e.button>0) return;",
    "  if(promoOpen||e.button>0) return;\n  if(view==='play'){ if(!P||P.over||P.c.turn()!==P.me) return; } else if(!R||view!=='review') return;")
rep("function applyMove(from,to,promotion,dragged){\n  SEL=null;",
    "function applyMove(from,to,promotion,dragged){\n  SEL=null;\n  if(view==='play'){ playMove({from,to,promotion},dragged); return; }")

# ---------- logica di gioco ----------
rep("/* ---- suoni ---- */","""/* ---- gioca contro Stockfish ---- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clkStr=ms=>{ const s=ms/1000, h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return `${h}:${String(m).padStart(2,'0')}:${x.toFixed(1).padStart(4,'0')}`; };
function playPrefs(){ return Object.assign({elo:1200,color:'w',tc:'blitz'}, prefs.play||{}); }
function renderPlaySetup(body){
  const s=playPrefs();
  const eloLbl=e=>e>=SF_MAX?'Forza massima':`${e} Elo`;
  const hint=e=>e<SF_MIN?'Sotto 1320 Elo la forza è simulata: Stockfish sceglie mosse più deboli e ogni tanto sbaglia, come un giocatore di quel livello.':e>=SF_MAX?'Stockfish 19 senza limiti. Buona fortuna.':'Forza regolata da Stockfish stesso, tarata sull’Elo.';
  body.innerHTML=`<div class="section form">
    <div class="h" style="font-weight:700;font-size:14px">Avversario</div>
    <div class="elo"><div class="elo-v"><b id="elo-n">${levelName(s.elo)}</b><span id="elo-v">${eloLbl(s.elo)}</span></div>
      <input type="range" id="elo-in" min="400" max="3200" step="100" value="${s.elo}" aria-label="Forza di Stockfish in Elo">
      <div class="hint" id="elo-h">${hint(s.elo)}</div></div>
    <div class="h" style="font-weight:700;font-size:14px">Giochi con</div>
    <div class="seg s3">${[['w','Bianco'],['r','Casuale'],['b','Nero']].map(([v,n])=>`<label><input type="radio" name="pcol" value="${v}" ${s.color===v?'checked':''}>${n}</label>`).join('')}</div>
    <div class="h" style="font-weight:700;font-size:14px">Tempo</div>
    <div class="seg s5">${PRESETS.map(p=>`<label><input type="radio" name="ptc" value="${p.id}" ${s.tc===p.id?'checked':''}>${p.n}<small>${p.s}</small></label>`).join('')}</div>
    <button class="btn-main" type="button" data-act="play-go">Gioca</button>
    ${P&&!P.over?'<button class="btn-ghost" type="button" data-act="play-resume" style="align-self:center">Torna alla partita in corso</button>':''}
  </div>`;
  const inp=$('elo-in');
  inp.oninput=()=>{ const e=+inp.value; $('elo-n').textContent=levelName(e); $('elo-v').textContent=eloLbl(e); $('elo-h').textContent=hint(e); };
  inp.onchange=()=>{ prefs.play={...playPrefs(),elo:+inp.value}; store.set('prefs',prefs); };
  body.querySelectorAll('input[name=pcol]').forEach(i=>i.onchange=()=>{ prefs.play={...playPrefs(),color:i.value}; store.set('prefs',prefs); });
  body.querySelectorAll('input[name=ptc]').forEach(i=>i.onchange=()=>{ prefs.play={...playPrefs(),tc:i.value}; store.set('prefs',prefs); });
}
function playStatus(){
  if(!P) return '';
  if(P.over) return P.over.result==='1/2-1/2'?'Patta':(P.over.winner===P.me?'Hai vinto':'Hai perso');
  if(P.msg) return P.msg;
  if(P.loading) return 'Avvio Stockfish 19…';
  if(P.c.turn()!==P.me) return 'Stockfish sta pensando…';
  return P.c.inCheck()?'Sei sotto scacco':'Tocca a te';
}
function renderPlay(body){
  if(!P) return;
  const h=P.c.history();
  let rows=''; for(let i=0;i<h.length;i+=2) rows+=`<div class="n">${i/2+1}.</div><div class="mv">${fig(h[i])}</div><div class="mv">${h[i+1]?fig(h[i+1]):''}</div>`;
  const yourTurn=!P.over&&P.c.turn()===P.me&&!P.msg;
  body.innerHTML=`<div class="section">
    <div class="playhead"><b>Contro Stockfish 19 · ${levelName(P.elo)}</b><span>${P.elo>=SF_MAX?'Forza massima':P.elo+' Elo'} · ${P.preset.n} ${P.preset.s}</span></div>
    <div class="pstatus${yourTurn?' me':''}">${esc(playStatus())}${P.over?` · ${esc(P.over.reason)}`:''}</div>
    ${h.length?`<div class="moves plain" id="pmoves" style="max-height:260px;overflow-y:auto">${rows}</div>`:''}
    ${P.over
      ? `<button class="btn-main" type="button" data-act="play-analyze">Analizza la partita</button><div class="toolrow"><button class="btn-ghost" type="button" data-act="play-rematch">Rivincita</button><button class="btn-ghost" type="button" data-act="play-new">Nuova sfida</button></div>`
      : `<div class="toolrow"><button class="btn-ghost" type="button" data-act="play-draw">Proponi patta</button><button class="btn-ghost${P.resignArm?' danger':''}" type="button" data-act="play-resign">${P.resignArm?'Conferma abbandono':'Abbandona'}</button>${P.clock.unlimited?'<button class="btn-ghost" type="button" data-act="play-undo">Annulla mossa</button>':''}</div>`}
  </div>`;
  const ml=$('pmoves'); if(ml) ml.scrollTop=ml.scrollHeight;
}
let ticker=null;
function startTicker(){ clearInterval(ticker); ticker=setInterval(()=>{
  if(!P||P.over){ clearInterval(ticker); return; }
  const now=performance.now();
  for(const c of ['w','b']){ const el=$('clk-'+c); if(!el||view!=='play') continue; const r=P.clock.remaining(c,now); el.textContent=fmt(r);
    el.classList.toggle('on',P.clock.running&&P.clock.turn===c); el.classList.toggle('low',r<20000); }
  const f=P.clock.flagged(now); if(f) endGame(gameStatus(P.c,{flag:f}));
},100); }
function refreshPlay(anim){ if(view!=='play') return; renderBoard(anim); renderPlayers(); renderPlay($('pbody')); }
async function startGame(colorPick){
  const s=playPrefs(); const color=colorPick || (s.color==='r'?(Math.random()<.5?'w':'b'):s.color);
  const preset=PRESETS.find(x=>x.id===s.tc)||PRESETS[1];
  if(P?.eng) P.eng.halt();
  P={c:new Chess(), me:color, elo:s.elo, preset, clock:new Clock(preset.base==null?null:preset.base*1000, preset.inc*1000), over:null, loading:true, msg:'', resignArm:false, tok:0};
  const g=P, eng=g.c;
  eng.setHeader('Event','Partita contro Stockfish 19'); eng.setHeader('Date',new Date().toISOString().slice(0,10).replace(/-/g,'.'));
  eng.setHeader('White', color==='w'?'Tu':`Stockfish 19 (${levelName(s.elo)})`); eng.setHeader('Black', color==='b'?'Tu':`Stockfish 19 (${levelName(s.elo)})`);
  eng.setHeader(color==='w'?'BlackElo':'WhiteElo', String(s.elo)); eng.setHeader('TimeControl', preset.base==null?'-':`${preset.base}+${preset.inc}`);
  X=null; SEL=null; engine.halt(); flipped = color==='b'; view='play';
  buildSquares(); renderBoard(false); renderPlayers(); renderPanel(); try{ scrollTo(0,0); }catch{}
  try{
    playEngine ??= new Engine(); await playEngine.load('lite', null, 32);
    for(const cmd of engineSetup(g.elo)) playEngine.send(cmd);
    playEngine.send('ucinewgame'); await playEngine.ready();
  }catch(e){ if(P!==g) return; g.msg='Il motore non si avvia su questo dispositivo.'; return refreshPlay(false); }
  if(P!==g) return;
  g.eng=playEngine; g.loading=false; soundTone([523,659,784]); startTicker(); refreshPlay(false);
  if(g.c.turn()!==g.me) engineMove();
}
function playMove(mo, dragged){
  const g=P; if(!g||g.over) return;
  const now=performance.now(); let mv; try{ mv=g.c.move(mo); }catch{ if(view==='play') renderBoard(false); return; }
  if(!g.clock.unlimited){ if(!g.clock.running) g.clock.start(g.c.turn(),now); else g.clock.press(now); g.c.setComment(`[%clk ${clkStr(g.clock.remaining(mv.color,now))}]`); }
  g.msg=''; g.resignArm=false; SEL=null; sound(mv);
  const st=gameStatus(g.c);
  if(st.over) return endGame(st);
  refreshPlay(!dragged);
  if(g.c.turn()!==g.me) engineMove();
}
async function engineMove(){
  const g=P, tok=++g.tok, ply=g.c.history().length; if(!g.eng) return;
  const legal=g.c.moves({verbose:true});
  const think=thinkTime({remainingMs:g.clock.remaining(g.c.turn(),performance.now()), incMs:g.preset.inc*1000, legal:legal.length, ply});
  const t0=performance.now();
  const lines=await g.eng.search(g.c.fen(), goCommand(g.elo, think));
  if(P!==g||g.over||g.tok!==tok||g.c.history().length!==ply) return;
  if(lines?.[0]) g.lastEval=lines[0].s;
  const uci=pickMove(lines||[], g.elo, Math.random, legal.map(m=>m.from+m.to+(m.promotion||'')));
  const wait=think-(performance.now()-t0); if(wait>0) await sleep(wait);
  if(P!==g||g.over||g.tok!==tok||g.c.history().length!==ply||!uci) return;
  playMove({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});
}
function endGame(st){
  const g=P; if(!g||g.over) return;
  g.over=st; g.clock.stop(performance.now()); g.c.setHeader('Result',st.result); g.tok++; g.eng?.halt(); clearInterval(ticker);
  const won=st.winner===g.me; soundTone(st.result==='1/2-1/2'?[523,523]:won?[523,659,784,1047]:[392,330,262]);
  if(view!=='play') return;
  refreshPlay(false);
  const o=document.createElement('div'); o.className='gameover';
  o.innerHTML=`<div class="card"><h2>${st.result==='1/2-1/2'?'Patta':won?'Hai vinto!':'Hai perso'}</h2><p>${esc(st.reason)}</p>
    <button class="btn-main" type="button" data-go="play-analyze">Analizza la partita</button>
    <button class="btn-ghost" type="button" data-go="play-rematch">Rivincita</button></div><button class="x" type="button" aria-label="Chiudi">✕</button>`;
  o.addEventListener('pointerdown',ev=>ev.stopPropagation());
  o.onclick=ev=>{ const b=ev.target.closest('[data-go]'); o.remove(); if(b) act(b.dataset.go); };
  boardEl.appendChild(o);
}
function playAct(a){
  const g=P;
  if(a==='play-go') return startGame();
  if(a==='play-resume'){ view='play'; flipped=g.me==='b'; buildSquares(); renderAll(); return; }
  if(a==='play-new'){ view='playsetup'; return renderPanel(); }
  if(a==='play-rematch') return startGame(playPrefs().color==='r'?undefined:(g.me==='w'?'b':'w'));
  if(!g) return;
  if(a==='play-resign'){ if(g.over) return; if(!g.resignArm){ g.resignArm=true; renderPlay($('pbody')); setTimeout(()=>{ if(P===g&&g.resignArm){ g.resignArm=false; refreshPlay(false); } },4000); return; } return endGame(gameStatus(g.c,{resign:g.me})); }
  if(a==='play-draw'){ if(g.over) return; const ev=g.lastEval, n=g.c.history().length;
    const cp = ev ? (ev.mate!==undefined ? (ev.mate>0?9999:-9999) : ev.cp) : 0;   // dal punto di vista di Stockfish
    if((n>=40 && cp<=25) || cp<=-150) return endGame(gameStatus(g.c,{agreed:true}));
    g.msg='Stockfish rifiuta la patta.'; refreshPlay(false); setTimeout(()=>{ if(P===g&&g.msg){ g.msg=''; refreshPlay(false); } },2500); return; }
  if(a==='play-undo'){ if(g.over||!g.clock.unlimited) return; g.tok++; g.eng?.halt();
    g.c.undo(); if(g.c.turn()!==g.me && g.c.history().length) g.c.undo(); refreshPlay(false); if(g.c.turn()!==g.me) engineMove(); return; }
  if(a==='play-analyze'){ document.querySelector('.gameover')?.remove(); const pgn=g.c.pgn(); view='new'; renderPanel(); startAnalysis(pgn); return; }
}
function soundTone(freqs){ if(!soundOn) return; try{ AC ??= new (window.AudioContext||window.webkitAudioContext)(); const t=AC.currentTime;
  freqs.forEach((f,i)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.0001,t+i*.11); g.gain.exponentialRampToValueAtTime(.16,t+i*.11+.02); g.gain.exponentialRampToValueAtTime(.0001,t+i*.11+.32); o.connect(g).connect(AC.destination); o.start(t+i*.11); o.stop(t+i*.11+.34); }); }catch{} }
$('btn-play').onclick=()=>{
  if(view==='play'||view==='playsetup'){ view='review'; flipped=false; document.querySelector('.gameover')?.remove(); buildSquares(); renderAll(); return; }
  if(view==='progress') return;
  if(P&&!P.over){ view='play'; flipped=P.me==='b'; buildSquares(); renderAll(); return; }
  X=null; engine.halt(); view='playsetup'; renderPanel(); try{ scrollTo(0,0); }catch{}
};

/* ---- suoni ---- */""")
rep("  else if(a==='key'){ nextKey(); }","  else if(a==='key'){ nextKey(); }\n  else if(a.startsWith('play-')){ playAct(a); }")
rep("function act(a){\n  if(!R) return;","function act(a){\n  if(a.startsWith('play-')) return playAct(a);\n  if(!R) return;")
open(p,'w').write(t); print('ok')
