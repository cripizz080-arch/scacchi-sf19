p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',a[:90]); t=t.replace(a,b)

# ---------------- CSS ----------------
rep("@media (max-width:480px){.long{display:none}}","""@media (max-width:480px){.long{display:none}}
.xp{margin-top:12px;border-top:1px solid #e4e2df;padding-top:10px;display:flex;flex-direction:column;gap:8px}
.xp-t{font-size:14px;line-height:1.5;color:#312e2b;white-space:pre-wrap}
.xp-t.wait{color:#8b8987;font-style:italic}
.xp-h{display:flex;align-items:center;gap:6px;font-size:12px;font-weight:800;letter-spacing:.05em;text-transform:uppercase;color:#5c8bb0}
.ask{display:flex;gap:6px}
.ask input{flex:1;min-width:0;border:1px solid #d4d2cf;border-radius:6px;padding:8px 10px;font:inherit;font-size:14px;color:#312e2b;background:#fff}
.ask .cbtn{flex:none}
.btn-link{align-self:flex-start;font-size:13px;font-weight:700;color:#5c8bb0;display:flex;gap:6px;align-items:center;padding:2px 0}
.qa{font-size:13px;color:#55524f;font-weight:700}
.toolrow{display:flex;gap:8px;flex-wrap:wrap}
.toolrow .btn-ghost{flex:1}
.toast{position:fixed;left:50%;bottom:calc(96px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);background:#fff;color:#312e2b;font-weight:800;padding:10px 16px;border-radius:8px;box-shadow:0 6px 20px rgba(0,0,0,.35);z-index:50}
.lib{display:flex;flex-direction:column;gap:6px}
.libi{display:flex;align-items:center;gap:8px;background:var(--panel-2);border-radius:6px;padding:8px 10px}
.libi button.open{flex:1;min-width:0;text-align:left;display:flex;flex-direction:column;gap:2px}
.libi b{font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.libi small{color:var(--fg-3);font-size:12px;font-variant-numeric:tabular-nums}
.libi .del{color:var(--fg-3);padding:6px 8px;border-radius:4px}.libi .del:hover{color:#fff;background:var(--panel-3)}
.gtip{position:absolute;top:4px;padding:3px 7px;border-radius:4px;background:#1f1e1b;color:#fff;font-size:12px;font-weight:700;pointer-events:none;white-space:nowrap;font-variant-numeric:tabular-nums}
.pastebox{width:100%;min-height:120px;background:var(--panel-2);color:#fff;border:1px solid var(--line);border-radius:6px;font:12px/1.4 ui-monospace,monospace;padding:8px}""")

# ---------------- pulsante tema ----------------
rep('<button type="button" id="c-flip" aria-label="Gira scacchiera">','<button type="button" id="c-theme" aria-label="Cambia colori scacchiera"><svg width="20" height="20" viewBox="0 0 20 20"><path fill="currentColor" d="M3 3h7v7H3zM10 10h7v7h-7z"/><path fill="none" stroke="currentColor" stroke-width="1.6" d="M10 3h7v7h-7zM3 10h7v7H3z"/></svg></button>\n      <button type="button" id="c-flip" aria-label="Gira scacchiera">')

# ---------------- motivi tattici (senza IA) ----------------
rep("const grade=a=>","""const PNOME={p:'un pedone',n:'un cavallo',b:'un alfiere',r:'una torre',q:'la donna'};
const PDEF={p:'il pedone',n:'il cavallo',b:'l’alfiere',r:'la torre',q:'la donna'};
function counts(fen){ const c={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}}; for(const ch of fen.split(' ')[0]){ const l=ch.toLowerCase(); if(c.w[l]!==undefined) c[ch===l?'b':'w'][l]++; } return c; }
const matOf=(c,col)=>Object.entries(c[col]).reduce((s,[k,v])=>s+VAL[k]*v,0);
function lineMaterial(fen, pv, color){
  // gioca la linea finché gli scambi si chiudono e misura il materiale guadagnato/perso da 'color'
  const g=new Chess(fen); const c0=counts(fen); let L=Math.min(pv.length,6), i=0, firstSan=null, firstMove=null;
  for(;i<pv.length;i++){
    let m; try{ m=g.move({from:pv[i].slice(0,2),to:pv[i].slice(2,4),promotion:pv[i][4]}); }catch{ break; }
    if(i===0){ firstSan=m.san; firstMove=m; }
    if(i+1>=L && !m.captured) break; if(i>=9) break;
  }
  const c1=counts(g.fen()), opp=color==='w'?'b':'w';
  const swing=(matOf(c1,color)-matOf(c1,opp))-(matOf(c0,color)-matOf(c0,opp));
  const lostT=['q','r','b','n','p'].find(k=>c1[color][k]<c0[color][k]);
  const wonT=['q','r','b','n','p'].find(k=>c1[opp][k]<c0[opp][k]);
  return {swing,lostT,wonT,firstSan,firstMove,fenAfterFirst:null};
}
function pieceName(t,other){ if(t==='r'&&(other==='n'||other==='b')) return 'la qualità'; return PNOME[t]||'materiale'; }
function forkBy(fenAfter, mv){
  // il pezzo appena mosso attacca due o più pezzi di valore (o re + pezzo)?
  const g=new Chess(fenAfter); const victim=mv.color==='w'?'b':'w'; let hit=[];
  for(const row of g.board()) for(const p of row){ if(!p||p.color!==victim||p.type==='p') continue;
    if(g.attackers(p.square,mv.color).includes(mv.to) && (p.type==='k'||VAL[p.type]>VAL[mv.piece]||!g.attackers(p.square,victim).length)) hit.push(p.type); }
  return hit.length>=2;
}
function motifText(p){
  const m=R.moves[p-1]; if(!m) return '';
  const out=[];
  const ref=R.an[p]?.[0]?.pv;
  if(ref && ['inaccuracy','mistake','miss','blunder'].includes(m.cls)){
    const r=lineMaterial(R.fens[p], ref, m.color);
    if(r.firstMove && forkBy(r.firstMove.after, r.firstMove)) out.push(`Permette ${fig(r.firstSan)}, una forchetta.`);
    else if(r.swing<=-2 && r.lostT) out.push(`Dopo ${fig(r.firstSan)} l’avversario vince ${pieceName(r.lostT,r.wonT)}.`);
    else { const hb=hangingSet(new Chess(R.fens[p-1]),m.color), ha=hangingSet(new Chess(R.fens[p]),m.color);
      const sq=Object.keys(ha).find(s=>!(s in hb)||s===m.to); if(sq){ const t=new Chess(R.fens[p]).get(sq)?.type; if(t) out.push(`Lascia in presa ${PDEF[t]} in ${sq}.`); } }
  }
  const best=R.an[p-1]?.[0]?.pv;
  if(best && m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)){
    const b=lineMaterial(R.fens[p-1], best, m.color);
    if(b.swing>=2 && b.wonT) out.push(`Con ${fig(b.firstSan)} si vinceva ${pieceName(b.wonT,b.lostT)}.`);
  }
  return out.join(' ');
}
const grade=a=>""")
rep("  else if(m.cls==='forced') desc='Era l’unica mossa legale.';","  else if(m.cls==='forced') desc='Era l’unica mossa legale.';\n  if(!desc) desc=motifText(ply);")
rep("  const btns = (showBest?`<button type=\"button\" class=\"cbtn\" data-act=\"best\">${icon('best',16)} Migliore</button>`:'')+(bad?`<button type=\"button\" class=\"cbtn g\" data-act=\"retry\">↻ Riprova</button>`:'');",
    "  const btns = (showBest?`<button type=\"button\" class=\"cbtn\" data-act=\"best\">${icon('best',16)} Migliore</button>`:'')+(bad?`<button type=\"button\" class=\"cbtn g\" data-act=\"retry\">↻ Riprova</button>`:'')+(SAMPLE&&!R.exp?.[ply]?`<button type=\"button\" class=\"cbtn\" data-act=\"explain\">${SPARK} Spiegami</button>`:'');")
rep("cdesc(desc)+best, btns, `<span class=\"ceval ${whiteEv?'w':'b'}\">${evTxt}</span>`);","cdesc(desc)+best+explainHTML(), btns, `<span class=\"ceval ${whiteEv?'w':'b'}\">${evTxt}</span>`);")

# ---------------- coach IA (capability sample) + voce + download ----------------
rep("/* ---- suoni ---- */","""/* ---- coach IA ---- */
let SAMPLE=null, TTS=null, DL=null;
const SPARK='<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.5l2 5.6 5.6 2-5.6 2L10 16.7l-2-5.6-5.6-2 5.6-2zM16 13l.9 2.1L19 16l-2.1.9L16 19l-.9-2.1L13 16l2.1-.9z"/></svg>';
(async()=>{ try{ const c=window.claude; if(!c?.use) return;
  const [s,t,d]=await Promise.all([c.use('sample'),c.use('tts'),c.use('downloads')]); SAMPLE=s; TTS=t; DL=d;
  if(view==='review') renderPanel(); }catch{} })();
function explainHTML(){
  if(!SAMPLE||!R||ply<1) return '';
  const e=R.exp?.[ply];
  const body = e ? `${e.q?`<div class="qa">Domanda: ${esc(e.q)}</div>`:''}<div class="xp-t${e.text?'':' wait'}" id="xp-text">${esc(e.text||'Il coach sta analizzando la posizione…')}</div>${e.err?`<div class="err">${esc(e.err)}</div>`:''}` : '';
  return `<div class="xp">${e?`<div class="xp-h">${SPARK} Coach</div>`:''}${body}
    <div class="ask"><input id="ask-in" type="text" placeholder="Fai una domanda su questa mossa…" autocomplete="off" enterkeyhint="send"><button type="button" class="cbtn g" data-act="ask">Chiedi</button></div>
    ${e&&e.done&&TTS?`<button type="button" class="btn-link" data-act="speak"><svg width="16" height="16" viewBox="0 0 20 20"><path fill="currentColor" d="M3 7.5h3.2L11 3.6v12.8l-4.8-3.9H3z"/><path d="M13.5 7a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>Ascolta</button>`:''}</div>`;
}
function coachPrompt(p,q){
  const m=R.moves[p-1], i=p-1, before=R.fens[i], after=R.fens[p], opp=m.color==='w'?'b':'w';
  const L=R.an[i]||[], A=R.an[p]||[];
  const evW=e=>e.mate===0?'matto':fmtEval(e);
  const played=R.hist.slice(0,p).map((h,k)=>(k%2===0?(Math.floor(k/2)+1)+'. ':'')+h.san).join(' ');
  const motif=motifText(p).replace(/<[^>]+>/g,'');
  return `Sei un allenatore di scacchi esperto, chiaro e incoraggiante. Rispondi in italiano.
Regole: usa SOLO i fatti del motore Stockfish 19 riportati qui sotto o quelli che ottieni con lo strumento "stockfish". Non inventare varianti, valutazioni o minacce: se vuoi citare una variante diversa, verificala prima con lo strumento. Cita le mosse in notazione algebrica standard (es. Nf3, Bxe5). Testo semplice, niente markdown, niente elenchi. ${q?'Rispondi alla domanda in massimo 6 frasi.':'Spiega in 3-4 frasi perché la mossa merita quel giudizio e qual era l’idea migliore, con il piano concreto.'}
Valutazioni: dal punto di vista del Bianco (+ = vantaggio Bianco, M = matto).

Partita fino a questa mossa: ${played}
Apertura: ${R.opening?R.opening[1]:'n.d.'}
Posizione PRIMA della mossa (FEN): ${before}
${new Chess(before).ascii()}
Mossa giocata: ${m.san} dal ${m.color==='w'?'Bianco':'Nero'} (mossa ${Math.ceil(p/2)})
Giudizio: ${CL[m.cls].n}. Probabilità di vittoria per chi muove: da ${m.wb.toFixed(0)}% a ${m.wa.toFixed(0)}%.
Valutazione prima: ${evW(R.evals[i])}, dopo: ${evW(R.evals[p])}
Migliori mosse secondo Stockfish nella posizione prima:
${L.map((l,k)=>`  ${k+1}) ${fmtEval(scoreWhite(l,m.color))}  ${pvToSan(before,l.pv,10)}`).join('\n')||'  (nessuna)'}
Risposta migliore dell’avversario dopo ${m.san}: ${A[0]?`${fmtEval(scoreWhite(A[0],opp))}  ${pvToSan(after,A[0].pv,10)}`:'partita finita'}
${motif?'Motivo tattico rilevato: '+motif:''}
${q?`\nDomanda del giocatore: ${q}`:''}`;
}
function stockfishTool(p){
  return {name:'stockfish',
    description:'Calcola con Stockfish 19 una posizione: parte dalla posizione PRIMA della mossa in esame, gioca le mosse indicate e restituisce valutazione (punto di vista del Bianco) e linea migliore.',
    inputSchema:{type:'object',properties:{mosse:{type:'string',description:'Mosse in notazione algebrica separate da spazi, a partire dalla posizione prima della mossa (es. "Nxe5 Qg5"). Vuoto per la posizione stessa.'}},required:['mosse']},
    async execute(input){
      const g=new Chess(R.fens[p-1]);
      for(const s of String(input.mosse||'').trim().split(/\\s+/).filter(Boolean)){ try{ g.move(s.replace(/^\\d+\\.+/,'')); }catch{ throw new Error('Mossa illegale: '+s); } }
      if(g.isCheckmate()) return {risultato:'scacco matto'}; if(g.isGameOver()) return {risultato:'patta'};
      if(!(await ensureEngine())) throw new Error('motore non disponibile');
      const r=await engine.search(g.fen(),'go depth 16 movetime 3000');
      if(!r||!r.length) throw new Error('analisi interrotta');
      return {valutazione:fmtEval(scoreWhite(r[0],g.turn())), linea:pvToSan(g.fen(),r[0].pv,8), tocca_a:g.turn()==='w'?'Bianco':'Nero'};
    }};
}
async function askCoach(q){
  if(!SAMPLE||!R||ply<1) return;
  const p=ply, RR=R; R.exp ??= {}; const e=R.exp[p]={text:'',q:q||'',busy:true}; renderPanel();
  try{
    const res=await SAMPLE(coachPrompt(p,q),{modelTier:'default', cache:!q, tools:[stockfishTool(p)],
      onText:({text})=>{ e.text=text; if(R===RR&&ply===p&&!X){ const el=$('xp-text'); if(el){ el.textContent=text; el.classList.remove('wait'); } } }});
    e.text=res.text; e.done=true;
  }catch(err){
    e.err = err?.code==='rate_limited'?'Troppe richieste in poco tempo: riprova tra un minuto.' : err?.code==='not_granted'?'Il coach non è stato autorizzato su questa pagina.' : 'Il coach non ha risposto. Riprova.';
    if(err?.text) e.text=err.text; if(err?.code==='not_granted') SAMPLE=null;
  }
  e.busy=false; if(R===RR&&ply===p&&!X) renderPanel();
}
function toast(msg){ const d=document.createElement('div'); d.className='toast'; d.textContent=msg; document.body.appendChild(d); setTimeout(()=>d.remove(),1800); }

/* ---- PGN annotato ---- */
function annotatedPgn(){
  const NAG={brilliant:' $3',great:' $1',inaccuracy:' $6',mistake:' $2',miss:' $2',blunder:' $4'};
  const h=Object.assign({}, R.headers, {Annotator:'Stockfish 19'});
  let out=Object.entries(h).filter(([k,v])=>v!=null&&v!=='').map(([k,v])=>`[${k} "${String(v).replace(/"/g,"'")}"]`).join('\\n')+'\\n\\n';
  const parts=[];
  R.moves.forEach((m,k)=>{
    const ev=R.evals[m.i]; const e = ev.mate!==undefined ? (ev.mate===0?'':`#${ev.mate}`) : (ev.cp/100).toFixed(2);
    let c=`[%eval ${e||'0'}] ${CL[m.cls].n}.`; if(m.bestSan && !['best','book','forced','brilliant'].includes(m.cls)) c+=` Migliore: ${m.bestSan}.`;
    if(m.cls==='book'&&m.bookName) c=`${m.bookName[1]}`;
    parts.push((m.color==='w'?`${Math.ceil(m.i/2)}. `:(k===0?`${Math.ceil(m.i/2)}... `:''))+m.san+(NAG[m.cls]||'')+` {${c}}`);
  });
  return out+parts.join(' ')+' '+(R.headers.Result||'*')+'\\n';
}

/* ---- libreria delle revisioni ---- */
function saveToLibrary(entry){
  let lib=store.get('games')||[]; lib=lib.filter(g=>g.pgn!==entry.pgn); lib.unshift(entry); lib=lib.slice(0,25);
  for(let k=0;k<6;k++){ try{ localStorage.setItem('games',JSON.stringify(lib)); return; }catch{ lib.pop(); } }
}
function loadEntry(g){ R=buildReview(g.pgn,g.an,{label:g.label},g.pm); store.set('last',{pgn:g.pgn,an:g.an,pm:g.pm,label:g.label}); X=null; view='review'; ply=0; setTab('sum'); renderAll(); }

/* ---- temi scacchiera ---- */
const THEMES=[['#ebecd0','#739552'],['#f0d9b5','#b58863'],['#dee3e6','#8ca2ad'],['#e8e9e2','#8f9389'],['#f2e6d0','#c47f5a']];
function applyTheme(){ const [l,d]=THEMES[(prefs.theme||0)%THEMES.length]; document.documentElement.style.setProperty('--sq-light',l); document.documentElement.style.setProperty('--sq-dark',d); }
applyTheme();
$('c-theme').onclick=()=>{ prefs.theme=((prefs.theme||0)+1)%THEMES.length; store.set('prefs',prefs); applyTheme(); };

/* ---- suoni ---- */""")

rep("  else if(a==='key'){ nextKey(); }","""  else if(a==='key'){ nextKey(); }
  else if(a==='explain'){ askCoach(''); }
  else if(a==='ask'){ const v=$('ask-in')?.value.trim(); if(v) askCoach(v.slice(0,400)); }
  else if(a==='speak'){ const e=R.exp?.[ply]; if(TTS&&e?.text) TTS.speak(e.text.slice(0,2000)).catch(()=>{}); }
  else if(a==='copy-pgn'){ const txt=annotatedPgn();
    try{ navigator.clipboard.writeText(txt).then(()=>toast('PGN annotato copiato'),()=>showPaste(txt)); }catch{ showPaste(txt); } }
  else if(a==='dl-pgn'){ const nm=((R.headers.White||'bianco')+'-'+(R.headers.Black||'nero')).replace(/[^\\w-]+/g,'_').slice(0,60)+'.pgn';
    DL?.save({filename:nm,data:annotatedPgn()}).then(()=>toast('File salvato'),e=>{ if(e?.code!=='declined') toast('Download non riuscito'); }); }""")
rep("$('pbody').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });",
    "$('pbody').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });\n$('pbody').addEventListener('keydown',e=>{ if(e.target.id==='ask-in'&&e.key==='Enter'){ e.preventDefault(); act('ask'); } });\nfunction showPaste(txt){ const s=document.querySelector('#pbody .section'); if(!s) return; const ta=document.createElement('textarea'); ta.className='pastebox'; ta.value=txt; ta.readOnly=true; s.appendChild(ta); ta.focus(); ta.select(); toast('Seleziona e copia il testo'); }")

# export nel riepilogo
rep('    <button class="btn-main" id="btn-start" type="button">Inizia revisione</button>',
    '    <button class="btn-main" id="btn-start" type="button">Inizia revisione</button>\n    <div class="toolrow"><button class="btn-ghost" type="button" data-act="copy-pgn">Copia PGN annotato</button>${DL?\'<button class="btn-ghost" type="button" data-act="dl-pgn">Scarica .pgn</button>\':\'\'}</div>')

# libreria nella schermata "Nuova partita"
rep("""    ${R?'<button class="btn-ghost" id="btn-cancel-new" type="button" style="align-self:center">Torna alla revisione</button>':''}""",
"""    ${R?'<button class="btn-ghost" id="btn-cancel-new" type="button" style="align-self:center">Torna alla revisione</button>':''}
    ${(store.get('games')||[]).length?`<div class="h" style="font-weight:700;font-size:14px;margin-top:6px">Le tue revisioni</div><div class="lib">${(store.get('games')||[]).map((g,k)=>`<div class="libi"><button type="button" class="open" data-lib="${k}"><b>${esc(g.white||'Bianco')} – ${esc(g.black||'Nero')}</b><small>${esc(g.result||'')} · ${g.accW!=null?g.accW.toFixed(1):'–'} / ${g.accB!=null?g.accB.toFixed(1):'–'} · ${new Date(g.when).toLocaleDateString('it-IT')}</small></button><button type="button" class="del" data-libdel="${k}" aria-label="Elimina">✕</button></div>`).join('')}</div>`:''}""")
rep("  const c=$('btn-cancel-new'); if(c) c.onclick=()=>{view='review';renderPanel();};",
"""  const c=$('btn-cancel-new'); if(c) c.onclick=()=>{view='review';renderPanel();};
  body.querySelectorAll('[data-lib]').forEach(b=>b.onclick=()=>{ const g=(store.get('games')||[])[+b.dataset.lib]; if(g) loadEntry(g); });
  body.querySelectorAll('[data-libdel]').forEach(b=>b.onclick=()=>{ const lib=store.get('games')||[]; lib.splice(+b.dataset.libdel,1); store.set('games',lib); renderNew(body); });""")
rep("  store.set('last',{pgn, an, pm, label});","""  store.set('last',{pgn, an, pm, label});
  { const nm=v=>v&&v!=='?'?v:null; saveToLibrary({pgn,an,pm,label,when:Date.now(),white:nm(R.headers.White),black:nm(R.headers.Black),result:R.headers.Result,accW:R.acc.w,accB:R.acc.b}); }""")

# tooltip del grafico
rep("  el.onclick=e=>{const r=el.getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(n-1)));};",
"""  el.onclick=e=>{const r=el.getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(n-1)));};
  el.onmousemove=e=>{ const r=el.getBoundingClientRect(); const k=Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left)/r.width*(n-1))));
    let tip=el.querySelector('.gtip'); if(!tip){ tip=document.createElement('div'); tip.className='gtip'; el.appendChild(tip); }
    const m=R.moves[k-1]; tip.innerHTML = m ? `${Math.ceil(k/2)}${m.color==='w'?'.':'…'} ${fig(m.san)} · ${R.evals[k].mate===0?'#':fmtEval(R.evals[k])}` : 'Inizio';
    tip.style.left=Math.min(r.width-tip.offsetWidth-4,Math.max(4,e.clientX-r.left-tip.offsetWidth/2))+'px'; };
  el.onmouseleave=()=>el.querySelector('.gtip')?.remove();""")

open(p,'w').write(t); print('ok')
