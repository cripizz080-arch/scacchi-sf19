p='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/index.html'
t=open(p).read()
def rep(a,b):
    global t
    assert t.count(a)==1,('MISSING/DUP',t.count(a),a[:90]); t=t.replace(a,b)
def block(start,end,new):
    global t
    assert t.count(start)==1,start
    i=t.index(start); j=t.index(end,i); t=t[:i]+new+t[j:]

rep("import { engineSetup, goCommand, thinkTime, pickMove, levelName, SF_MIN, SF_MAX } from './src/engine/strength.js';",
    "import { engineSetup, goCommand, thinkTime, pickMove, levelName, SF_MIN, SF_MAX } from './src/engine/strength.js';\nimport { moveIdeas, evalShift, LESSONS } from './src/review/explain.js';")

# ---------- CSS ----------
rep(".demo{display:flex;",""".refine{display:flex;flex-direction:column;gap:6px;background:#3a3835;border-radius:8px;padding:10px 12px;font-size:13px;font-weight:700;color:var(--fg-2)}
.refine .bar{height:6px;border-radius:3px;background:var(--panel-2);overflow:hidden}.refine .bar i{display:block;height:100%;width:0;background:var(--accent);transition:width .3s}
.lessons{display:flex;flex-direction:column;gap:8px}
.lesson{display:flex;gap:10px;align-items:flex-start;text-align:left;background:var(--panel-2);border-radius:8px;padding:10px 12px;font-size:14px;color:var(--fg-2);line-height:1.4}
.lesson:hover{background:#2b2a27}
.lesson svg{flex:none;margin-top:1px}
.lesson b{color:#fff}.lesson em{display:block;margin-top:4px;font-style:normal;color:var(--accent-h);font-weight:700}
.cidea{margin-top:4px;font-size:13.5px;color:#55524f}
.cthreat{margin-top:6px;display:flex;gap:8px;align-items:center;font-size:13.5px;color:#312e2b;font-weight:600}
.cthreat i{width:14px;height:4px;border-radius:2px;background:#e0503c;flex:none}
.demo{display:flex;""")
rep("  --arrow:rgba(150,190,70,.85); --arrow-live:rgba(255,170,0,.85);","  --arrow:rgba(150,190,70,.85); --arrow-live:rgba(255,170,0,.85); --arrow-threat:rgba(224,80,60,.82);")

# ---------- spiegazioni: perché è un errore, che tipo di errore ----------
block("function motifText(p){","const grade=a=>","""function moveReport(p){
  const m=R.moves[p-1]; if(!m) return {why:'',kind:null};
  const playedU=m.from+m.to+(R.hist[p-1].promotion||'');
  const ref=R.an[p]?.[0]?.pv||[];
  const bad=['inaccuracy','mistake','miss','blunder'].includes(m.cls);
  const r=lineMaterial(R.fens[p-1], [playedU, ...ref], m.color, 1);
  const out=[]; let kind=null;
  if(bad){
    if(m.oppMate){ out.push(`Permette all’avversario un matto in ${m.oppMate}.`); kind='mateAllowed'; }
    else if(ref.length && r.firstMove && forkBy(r.firstMove.after, r.firstMove)){ out.push(`Permette ${fig(r.firstSan)}, una forchetta.`); kind='fork'; }
    else if(ref.length && r.swing<=-2 && r.lostT){ out.push(`Dopo ${fig(r.firstSan)} l’avversario vince ${pieceName(r.lostT,r.wonT)}.`); kind='material'; }
    else { const hb=hangingSet(new Chess(R.fens[p-1]),m.color), ha=hangingSet(new Chess(R.fens[p]),m.color);
      const capV=R.hist[p-1].captured?VAL[R.hist[p-1].captured]:0; const sq=Object.keys(ha).find(s=>(!(s in hb)||s===m.to) && !(s===m.to && capV>=ha[s]));
      if(sq){ const t=new Chess(R.fens[p]).get(sq)?.type; if(t){ out.push(`Lascia in presa ${PDEF[t]} in ${sq}.`); kind='hang'; } } }
  }
  const best=R.an[p-1]?.[0]?.pv;
  if(best && m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)){
    const b=lineMaterial(R.fens[p-1], best, m.color);
    if(b.swing>=2 && b.swing-r.swing>=2 && b.wonT){ out.push(`Con ${fig(b.firstSan)} si vinceva ${pieceName(b.wonT,b.lostT)}.`); kind ??= 'missedWin'; }
  }
  if(bad && m.mateBefore && !kind) kind='missedMate';
  if(bad && !kind) kind = m.cls==='miss' ? 'missedWin' : 'positional';
  if(bad && !out.length){ const s=evalShift(R.wins[p-1],R.wins[p]); if(s) out.push(s); }
  return {why:out.join(' '), kind};
}
function motifText(p){ return moveReport(p).why; }
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const ideasText=(fen,uci,p)=>{ const a=moveIdeas(fen,uci,p); return a.length?cap(a.join(' e '))+'.':''; };
""")

# ---------- coach: perché, cosa fa la mossa migliore, minaccia ----------
rep("  if(!desc) desc=motifText(ply);\n  const showBest = m.bestSan && !['best','book','forced','brilliant'].includes(m.cls);\n  const best = showBest ? `<div class=\"cbest\">${icon('best',18)}<span><b>${fig(m.bestSan)}</b> era la mossa migliore</span></div>` : '';\n  const bad = ['inaccuracy','mistake','miss','blunder'].includes(m.cls);",
"""  const bad = ['inaccuracy','mistake','miss','blunder'].includes(m.cls);
  if(!desc) desc = bad ? moveReport(ply).why : ideasText(R.fens[ply-1], m.from+m.to+(R.hist[ply-1].promotion||''), ply);
  const showBest = m.bestSan && !['best','book','forced','brilliant'].includes(m.cls);
  const bestIdea = showBest ? moveIdeas(R.fens[ply-1], m.bestUci, ply) : [];
  const best = showBest ? `<div class="cbest">${icon('best',18)}<span><b>${fig(m.bestSan)}</b> era la mossa migliore${bestIdea.length?': '+bestIdea.join(' e '):''}</span></div>` : '';
  const thr = bad && R.an[ply]?.[0]?.pv?.[0] ? `<div class="cthreat"><i></i><span>Minaccia: ${fig(uciToSan(R.fens[ply], R.an[ply][0].pv[0]))}</span></div>` : '';""")
rep("cdesc(desc)+best+explainHTML(), btns,","cdesc(desc)+best+thr+explainHTML(), btns,")

# ---------- freccia rossa della minaccia ----------
rep("""    mv=R.hist[ply-1]; const m=R.moves[ply-1]; cls=m.cls;
    if(m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)) arrow=m.bestUci;
  }""","""    mv=R.hist[ply-1]; const m=R.moves[ply-1]; cls=m.cls;
    if(m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)) arrow=m.bestUci;
    if(['inaccuracy','mistake','miss','blunder'].includes(m.cls)) threat=R.an[ply]?.[0]?.pv?.[0]||null;
  }""")
rep("  let mv=null, cls=null, arrow=null, acol='var(--arrow)';","  let mv=null, cls=null, arrow=null, acol='var(--arrow)', threat=null;")
rep("  $('arrows').innerHTML = arrow ? arrowSVG(arrow.slice(0,2),arrow.slice(2,4),acol) : '';",
    "  $('arrows').innerHTML = (threat ? arrowSVG(threat.slice(0,2),threat.slice(2,4),'var(--arrow-threat)') : '') + (arrow ? arrowSVG(arrow.slice(0,2),arrow.slice(2,4),acol) : '');")

# ---------- lezioni della partita ----------
rep("    <div class=\"ctab\">${rows}</div>","    ${lessonsHTML()}\n    <div class=\"ctab\">${rows}</div>")
rep("function renderSummary(body){","""function lessonsHTML(){
  const h=R.headers||{}, me = h.White==='Tu'?'w':h.Black==='Tu'?'b':null;
  const cand=R.moves.filter(m=>['mistake','blunder','miss'].includes(m.cls)&&(!me||m.color===me)).sort((a,b)=>b.loss-a.loss).slice(0,3).sort((a,b)=>a.i-b.i);
  if(!cand.length) return '';
  return `<div class="lbl">${me?'Le tue lezioni':'Lezioni della partita'}</div><div class="lessons">${cand.map(m=>{ const r=moveReport(m.i);
    return `<button type="button" class="lesson" data-goto="${m.i}">${icon(m.cls,22)}<span><b>${Math.ceil(m.i/2)}${m.color==='w'?'.':'…'} ${fig(m.san)}</b> ${r.why||CL[m.cls].n+'.'}<em>${esc(LESSONS[r.kind]||LESSONS.positional)}</em></span></button>`; }).join('')}</div>`;
}
function refineHTML(){ return R?.meta?.refining ? `<div class="refine"><span id="refine-t">${esc(refineState.text)}</span><div class="bar"><i id="refine-b" style="width:${Math.round(refineState.frac*100)}%"></i></div></div>` : ''; }
let refineState={frac:0,text:''};
function updateRefine(){ const tx=$('refine-t'), b=$('refine-b'); if(tx) tx.textContent=refineState.text; if(b) b.style.width=Math.round(refineState.frac*100)+'%'; }
function renderSummary(body){""")
rep("$('pbody').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });",
    "$('pbody').addEventListener('click',e=>{ const g=e.target.closest('[data-goto]'); if(g){ setTab('rev'); go(+g.dataset.goto,false); return; } const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });")
open(p,'w').write(t); print('ok part 1')
