import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

rep("import { weeklyReport } from './src/train/report.js';", "import { weeklyReport } from './src/train/report.js';\nimport { TACTIC_NAMES, topicUpdate, weakness, weakTopics, tacticPlan, woodpeckerSet, cycleSummary } from './src/train/tactics.js';")
# navigazione: Tattica al posto dell'Accademia
rep("""  <button type="button" data-nav="academy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 8l10-5 10 5-10 5z"/><path d="M6 10v5c0 2 3 4 6 4s6-2 6-4v-5"/></svg>Accademia</button>""",
    """  <button type="button" data-nav="tactics"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M13 2L4 14h7l-1 8 9-12h-7z"/></svg>Tattica</button>""")
rep("const PAGES={home:1, academy:1, maestro:1, games:1, progressp:1, rep:1};", "const PAGES={home:1, tactics:1, maestro:1, games:1, progressp:1, rep:1};")
rep("  if(TRAIN_BOARD.has(view)) return T?.lessonRun||T?.lessonView?'academy':T?.repDrill?'rep':",
    "  if(TRAIN_BOARD.has(view)) return T?.wp||T?.tacLoop||SESS?.tac?'tactics':T?.repDrill?'rep':")
rep("  T=null; flipped=false; view={home:'home',academy:'academy',maestro:'maestro',games:'games',progress:'progressp',rep:'rep'}[sec]||'home';\n  PG={...PG, lesson:sec==='academy'?null:PG.lesson, open:null};",
    "  T=null; flipped=false; view={home:'home',tactics:'tactics',maestro:'maestro',games:'games',progress:'progressp',rep:'rep'}[sec]||'home';\n  PG={...PG, open:null};")
rep("{home:'Scacchi SF19',academy:'Accademia',", "{home:'Scacchi SF19',tactics:'Tattica',")
rep("    else if(view==='academy') body.innerHTML=academyHTML();", "    else if(view==='tactics') body.innerHTML=tacticsHTML();")
rep("  if(a==='nav-academy') return navTo('academy');", "  if(a==='nav-tactics') return navTo('tactics');")
# Home: riquadro Tattica al posto di "Continua a studiare"
rep("  const nl=nextLesson(s), rd=repDue(s);", "  const rd=repDue(s), wp=s.wp;")
start=s.index("      <button type=\"button\" class=\"tile\" data-act=\"${nl?'lesson-open:'")
end=s.index("</button>", start)+len("</button>")
s=s[:start]+"""      <button type="button" class="tile" data-act="nav-tactics"><span class="kick">Tattica</span><b>${wp?.set?.length?`Woodpecker: ciclo ${wp.cur.k}, ${wp.cur.i}/${wp.set.length}`:'Pratica tattica intensiva'}</b><small>Temi deboli, ripassi degli errori e cicli Woodpecker per rendere automatici gli schemi.</small></button>"""+s[end:]
# Maestro: niente lezioni, esercizi sullo schema
rep("""${l?`<button class="btn2 alt" type="button" data-act="lesson-open:${l.id}">9. Lezione: ${esc(l.title)}</button>`:''}<button class="btn2 alt" type="button" data-act="${drillAct}">10. Esercizi</button>""",
    """<button class="btn2 alt" type="button" data-act="${drillAct}">9. Esercizi su questo schema</button>""")
rep("""${lid?`<button type="button" class="chip2 b" data-act="lesson-open:${lid}">Lezione</button>`:''}""", "")
rep("""<p>${r.lessons.length?`Lezioni completate: ${r.lessons.map(id=>esc(ALESSONS.find(l=>l.id===id)?.title||id)).join(', ')}.`:'Nessuna lezione completata.'} """, "<p>")
# m-topic: esercizi dalla sezione Tattica
rep("  if(a.startsWith('m-topic:')) return startTopic(a.slice(8));", "  if(a.startsWith('m-topic:')) return startTacTopic(a.slice(8));")

# ---- motore della sezione Tattica ----
rep("/* ===== Pagine della piattaforma ===== */", r"""/* ===== Tattica: pratica intensiva ===== */
let TPOOL=null;
/** Tutti gli esercizi tattici verificati, con i loro temi (un esercizio può avere più temi). */
async function tacticPool(){
  if(TPOOL) return TPOOL; await loadLearn(); const dr=await loadDrills();
  const m=new Map();
  for(const [t,a] of Object.entries(LEARN?.tactic||{})) for(const x of a){ const id='A'+(x.id||x.fen); const it=m.get(id)||{id, fen:x.fen, moves:x.moves, accept:x.accept||[], d:x.d||900, topics:[]}; if(!it.topics.includes(t)) it.topics.push(t); m.set(id,it); }
  const KT={mate1:'mate1', free:'hanging', save:'defend'};
  for(const x of dr) if(KT[x.kind]){ const id=puzzleId(x); if(!m.has(id)) m.set(id,{id, fen:x.fen, moves:x.moves, accept:x.accept||[], d:x.d||x.rating||700, topics:[KT[x.kind]], kind:x.kind}); }
  TPOOL={all:[...m.values()], by:{}}; for(const it of TPOOL.all) for(const t of it.topics) (TPOOL.by[t] ??= []).push(it);
  return TPOOL;
}
function tacMu(){ return Math.round(tstats().model?.tactics?.mu ?? 900); }
function tacItem(it, extra){ startPuzzle({fen:it.fen, moves:it.moves, accept:it.accept||[], setup:false, id:it.id, d:it.d, rating:it.d, kind:it.kind||null, themes:[], topics:it.topics}, 'puzzle', extra); }
async function pickTac(topic, target){
  const P_=await tacticPool(), s=tstats(), seen=new Set(s.seen), carded=new Set(Object.keys(s.cards||{}));
  const src=topic?(P_.by[topic]||[]):P_.all, fresh=src.filter(x=>!seen.has(x.id)&&!carded.has(x.id));
  const it=pickNear(fresh.length?fresh:src, target); if(it){ s.seen.push(it.id); saveStats(s); } return it;
}
async function startTacTopic(topic){ const it=await pickTac(topic, tacMu()-150); if(!it) return toast('Nessun esercizio su questo tema'); tacItem(it, {tacLoop:topic}); }
async function startTacSession(min){
  flushPending(); stopTrain(); const P_=await tacticPool(), s=tstats(), now=Date.now();
  const due=Object.values(s.cards||{}).filter(c=>c.reps>0&&c.due<=now&&!c.id.startsWith('R:')).sort((a,b)=>retrievability(a,now)-retrievability(b,now));
  const plan=tacticPlan({minutes:min, due:due.length, topics:Object.keys(P_.by).filter(t=>P_.by[t].length>=3), tstat:s.tstat||{}, mu:tacMu()});
  let k=0; for(const it of plan) if(it.type==='review'){ it.cardId=due[k++]?.id; it.min=1.2; } else it.min=it.type==='line'?3:1.4;
  SESS={plan, i:0, results:[], len:min>=25?'media':'breve', at:now, before:JSON.parse(JSON.stringify(s.model||{})), tac:true};
  nextSessionItem();
}
/* Metodo Woodpecker: stesso set, cicli sempre più veloci */
async function startWP(size){
  const P_=await tacticPool(), set=woodpeckerSet(P_.all, size, tacMu());
  if(set.length<Math.min(size,20)) return toast('Esercizi insufficienti per un set');
  const s=tstats(); s.wp={created:Date.now(), size:set.length, set:set.map(x=>x.id), items:Object.fromEntries(set.map(x=>[x.id,{fen:x.fen,moves:x.moves,accept:x.accept,d:x.d,topics:x.topics,kind:x.kind}])), cycles:[], cur:{k:1, i:0, res:[], start:Date.now()}};
  saveStats(s); wpNext();
}
function wpNext(){
  const s=tstats(), w=s.wp; if(!w) return navTo('tactics');
  const id=w.set[w.cur.i], it=w.items[id]; if(!it) return navTo('tactics');
  tacItem({id, ...it}, {wp:true, noHints:true});
}
function wpAdvance(){
  const s=tstats(), w=s.wp, ok=!T.failed&&!T.usedHelp, ms=T.recMs||(T.t0?Math.round(performance.now()-T.t0):0);
  w.cur.res.push({id:w.set[w.cur.i], ok, ms}); w.cur.i++;
  if(w.cur.i>=w.set.length){ const prev=w.cycles[w.cycles.length-1]; const sum=cycleSummary(w.cur.res, prev);
    w.cycles.push({k:w.cur.k, n:sum.n, ok:sum.ok, acc:sum.acc, ms:sum.ms, avg:sum.avg, start:w.cur.start, end:Date.now(), advice:sum.advice, speedup:sum.speedup});
    w.cur={k:w.cur.k+1, i:0, res:[], start:Date.now()}; saveStats(s); soundTone([523,659,784,1047]);
    PG={...PG, wpDone:true}; return navTo('tactics'); }
  saveStats(s); wpNext();
}
function tacticsHTML(){
  const s=tstats(), now=Date.now(), e=estimate(s.model?.tactics, now), st=s.model?.tactics;
  const tl=(s.mlog||[]).filter(x=>x.t>=now-7*864e5), acc7=tl.length?Math.round(tl.filter(x=>x.ok).length/tl.length*100):null;
  const P_=TPOOL; if(!P_){ tacticPool().then(()=>{ if(view==='tactics') renderPanel(); }); return '<div class="pg"><div class="pg-h"><h1>Tattica</h1><p>Carico gli esercizi…</p></div></div>'; }
  const topics=Object.keys(P_.by).filter(t=>P_.by[t].length>=3), wk=weakTopics(s.tstat||{}, topics);
  const dueN=Object.values(s.cards||{}).filter(c=>c.reps>0&&c.due<=now&&!c.id.startsWith('R:')).length;
  const w=s.wp, last=w?.cycles?.[w.cycles.length-1];
  const fmtS=ms=>ms>=60000?`${Math.floor(ms/60000)} min ${Math.round(ms%60000/1000)} s`:`${Math.round(ms/1000)} s`;
  const ge=gameErrors().val.filter(x=>x.kind!=='gthreat'&&['tattico','calcolo','minaccia'].includes(x.cause));
  const wpCard = !w?.set?.length
    ? `<p>Scegli un set di esercizi alla tua difficoltà e risolvilo tutto, più volte. Ogni ciclo deve essere più veloce del precedente, finché gli schemi diventano automatici (metodo di Smith e Tikkanen).</p><div class="lenpick">${[30,60,100].map(n=>`<button type="button" data-act="wp-new:${n}" class="${n===60?'':'alt'}">${n}<small>esercizi</small></button>`).join('')}</div>`
    : `<p>Ciclo <b>${w.cur.k}</b> · ${w.cur.i}/${w.set.length} risolti${w.cur.res.length?` · ${Math.round(w.cur.res.filter(r=>r.ok).length/w.cur.res.length*100)}% giusti finora`:''}.</p>
      ${w.cycles.length?`<div class="list2">${w.cycles.slice(-4).map(c=>`<div class="lrow"><span><b>Ciclo ${c.k}: ${Math.round(c.acc*100)}% giusti</b><small>${fmtS(c.avg)} a esercizio${c.speedup?` · ${c.speedup>=1?Math.round((c.speedup-1)*100)+'% più veloce':Math.round((1-c.speedup)*100)+'% più lento'} del ciclo prima`:''}</small></span></div>`).join('')}</div>`:''}
      ${last?.advice==='harder'?'<div class="note2">Ultimo ciclo quasi perfetto e più veloce: questo set è assimilato. Crea un set nuovo, più difficile.</div>':last?.advice==='repeat-slow'?'<div class="warn2">Sotto il 70%: ripeti il ciclo con calma, calcolando ogni esercizio fino in fondo prima di muovere.</div>':''}
      <div class="act"><button class="btn2" type="button" data-act="wp-go">${w.cur.i?'Continua il ciclo':'Inizia il ciclo '+w.cur.k}</button><button class="btn2 alt" type="button" data-act="wp-reset">Nuovo set</button></div>`;
  return `<div class="pg"><div class="pg-h"><h1>Tattica</h1><p>Solo pratica: molti esercizi alla difficoltà giusta, ripetizione di quelli sbagliati, temi deboli per primi.</p></div>
    ${PG.wpDone&&last?`<div class="note2"><b>Ciclo ${last.k} completato:</b> ${last.ok}/${last.n} giusti, ${fmtS(last.avg)} a esercizio.</div>`:''}
    <div class="kpis"><div><b>${st?.n?e.mu:'–'}</b><span>Livello tattico${st?.n?` (±${2*e.rd})`:''}</span><em>stima interna, non un rating ufficiale</em></div><div><b>${acc7==null?'–':acc7+'%'}</b><span>Riuscita 7 giorni</span><em>${tl.length} esercizi</em></div><div><b>${dueN}</b><span>Da ripassare</span><em>sbagliati o a fatica</em></div></div>
    <section class="cardx"><h2>Tattica di oggi</h2><p>Prima i ripassi, poi molti esercizi sui tuoi temi più deboli${wk[0]?` (ora: ${wk.slice(0,3).map(x=>(TACTIC_NAMES[x.t]||x.t).toLowerCase()).join(', ')})`:''}, qualche esercizio sopra il livello e una combinazione da calcolare a scacchiera ferma.</p>
      <div class="lenpick"><button type="button" data-act="tac-sess:15">Breve<small>15 minuti</small></button><button type="button" class="alt" data-act="tac-sess:30">Intensa<small>30 minuti</small></button><button type="button" class="alt" data-act="tac-sess:45">Lunga<small>45 minuti</small></button></div></section>
    <section class="cardx"><h2>Metodo Woodpecker</h2>${wpCard}</section>
    <section class="cardx"><h2>Temi</h2><small style="color:var(--fg-3)">Dal più debole. Percentuale sulle ultime prove; tocca un tema per allenarlo a ripetizione.</small>
      <div class="list2">${wk.map(x=>{ const t=s.tstat?.[x.t]; const pc=t?.n?Math.round(t.ok/t.n*100):null; return `<button type="button" class="lrow" data-act="tac-topic:${x.t}"><span><b>${esc(TACTIC_NAMES[x.t]||x.t)}</b><small>${t?.n?`${pc}% giusti su ${t.n}${t.ms?` · ${Math.round(t.ms/1000)} s in media`:''}`:'mai provato'} · ${P_.by[x.t].length} esercizi</small></span><span class="go">›</span></button>`; }).join('')}</div></section>
    <section class="cardx"><h2>Velocità e calcolo</h2><div class="list2">
      <button type="button" class="lrow" data-act="train-rush"><span><b>Sfida a tempo</b><small>3 minuti, 3 vite, sempre più difficile. Record: ${s.rushBest||0}</small></span><span class="go">›</span></button>
      <button type="button" class="lrow" data-act="train-skill:line"><span><b>Calcola fino in fondo</b><small>Tutta la combinazione sul diagramma fermo, poi Stockfish la controlla</small></span><span class="go">›</span></button>
      <button type="button" class="lrow" data-act="train-skill:calc"><span><b>Calcolo a mente</b><small>Leggi la variante, i pezzi spariscono, trova il colpo</small></span><span class="go">›</span></button>
      <button type="button" class="lrow" data-act="train-skill:threat"><span><b>Cosa minaccia?</b><small>Trova la minaccia avversaria, poi difenditi</small></span><span class="go">›</span></button></div></section>
    <section class="cardx"><h2>Dalle tue partite</h2><p>${ge.length?`${ge.length} errori tattici, di calcolo o minacce non viste nelle tue partite: ognuno è un esercizio.`:'Analizza le tue partite: gli errori tattici diventano esercizi qui.'}</p>${ge.length?'<div class="act"><button class="btn2 alt" type="button" data-act="train-mistakes">Rigioca i tuoi errori</button></div>':''}</section></div>`;
}
/* ===== Pagine della piattaforma ===== */""")
# sessione: esercizi per tema e misti
rep("  if(['puzzle','motif','drill'].includes(base)){", """  if(base==='tactic'||base==='tacmix'){ const it=await pickTac(base==='tactic'?it0.topic:null, it0.target??tacMu()-150); if(!it) return false; tacItem(it, extra); return true; }
  if(['puzzle','motif','drill'].includes(base)){""")
rep("async function runSessionItem(it){\n", "async function runSessionItem(it){\n  const it0=it;\n")
# statistiche per tema e tempo per il Woodpecker
rep("    card: cardable()?{id:T.gameItem?.id||puzzleId(T.p), meta:cardMeta()}:null, hint:!!T.usedHelp, type:T.sessItem?.type||T.task||'puzzle'};",
    "    card: cardable()?{id:T.gameItem?.id||puzzleId(T.p), meta:cardMeta()}:null, hint:!!T.usedHelp, type:T.sessItem?.type||T.task||'puzzle', topics:T.p?.topics||null};\n  T.recMs=ms;")
rep("function commitRecord(P, conf){\n  const s=tstats(), r={...P.rec}; addTime(s, r.ms);",
    "function commitRecord(P, conf){\n  const s=tstats(), r={...P.rec}; addTime(s, r.ms);\n  if(P.topics?.length){ s.tstat={...(s.tstat||{})}; for(const t of P.topics) s.tstat[t]=topicUpdate(s.tstat[t], P.rec.score>=1&&conf!=='guess', P.rec.score>=1?r.ms:null); }")
# azioni
rep("function act(a){\n", """function act(a){
  if(a.startsWith('tac-sess:')) return startTacSession(+a.slice(9));
  if(a.startsWith('tac-topic:')) return startTacTopic(a.slice(10));
  if(a.startsWith('wp-new:')) return startWP(+a.slice(7));
  if(a==='wp-go'){ PG={...PG, wpDone:false}; return wpNext(); }
  if(a==='wp-reset'){ const s=tstats(); delete s.wp; saveStats(s); PG={...PG, wpDone:false}; return renderPanel(); }
""")
rep("  if(a==='train-next' && T?.lessonRun) return lessonAdvance();", "  if(a==='train-next' && T?.lessonRun) return lessonAdvance();\n  if(a==='train-next' && T?.wp) return wpAdvance();\n  if(a==='train-next' && T?.tacLoop) return startTacTopic(T.tacLoop);")
# fine sessione tattica: torna alla sezione Tattica
rep("  stopTrain(); T={sub:'sessend', sum, deltas, len:S_.len, min:Math.round((now-S_.at)/60000)}; flipped=false; enterTrain('train');",
    "  stopTrain(); T={sub:'sessend', sum, deltas, len:S_.len, min:Math.round((now-S_.at)/60000), tac:!!S_.tac}; flipped=false; enterTrain('train');")
open(p,'w').write(s); print('ok')
