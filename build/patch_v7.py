import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'anchor count {n}!={count}: {old[:90]!r}')
    s = s.replace(old, new)

rep("xpFor, levelOf, stars, missions } from './src/train/tactics.js';",
    "xpFor, levelOf, stars, missions, intStep, intRetry, intTakeRetry, intPickTopic } from './src/train/tactics.js';")

# registrazione: ogni puzzle dell'intensivo aggiorna la scala e la coda dei ritorni
rep("function recordResult(ok){ legacyRecord(ok); try{ coachRecord(ok); }catch(e){ console.warn(e); } }",
    "function recordResult(ok){ legacyRecord(ok); try{ coachRecord(ok); }catch(e){ console.warn(e); } if(T?.intense) try{ intRecord(ok); }catch(e){ console.warn(e); } }")
# niente domanda sulla sicurezza nell'intensivo: un tocco in meno a ogni puzzle
rep("  if(ok && P.rec.score>=1 && P.card){ T.pending=P; T.askConf=true; return; }",
    "  if(ok && P.rec.score>=1 && P.card && !T.intense){ T.pending=P; T.askConf=true; return; }")
# avanti automatico dopo una soluzione pulita
rep("    if(!T.failed&&!T.usedHelp&&T.mode!=='rush'&&!T.exam){ const bd=document.getElementById('board'); bd?.classList.remove('flash'); void bd?.offsetWidth; bd?.classList.add('flash'); }\n",
    "    if(!T.failed&&!T.usedHelp&&T.mode!=='rush'&&!T.exam){ const bd=document.getElementById('board'); bd?.classList.remove('flash'); void bd?.offsetWidth; bd?.classList.add('flash'); }\n"
    "    if(T.intense&&!T.failed&&!T.usedHelp){ const myT=T; setTimeout(()=>{ if(T===myT&&T.state==='solved') intenseNext(); }, INT_ADV); }\n")
rep("  if(a==='train-next' && T?.wp) return wpAdvance();",
    "  if(a==='train-next' && T?.intense) return intenseNext();\n  if(a==='train-next' && T?.wp) return wpAdvance();")
rep("  if(TRAIN_BOARD.has(view)) return T?.wp||T?.tacLoop||SESS?.tac?'tactics'",
    "  if(TRAIN_BOARD.has(view)) return T?.intense||T?.wp||T?.tacLoop||SESS?.tac?'tactics'")
rep("function act(a){\n",
    "function act(a){\n"
    "  if(a==='int-start'||a==='int-go') return INT&&a==='int-go'?intenseNext():startIntense();\n"
    "  if(a==='int-end') return endIntense();\n"
    "  if(a.startsWith('int-goal:')){ const s=tstats(); s.intGoal=+a.slice(9); saveStats(s); return renderPanel(); }\n")
# barra compatta dentro la nuvoletta del maestro
rep("function bubble(title, body, btns, ev){\n  return `<div class=\"coach\">",
    "function bubble(title, body, btns, ev){\n  if(T?.intense&&INT) body=intStrip()+(body||'');\n  return `<div class=\"coach\">")

# motore dell'intensivo
rep("async function startTacTopic(topic){",
r"""/* ===== Allenamento intensivo: puzzle continui su tutti i temi ===== */
let INT=null; const INT_ADV=700;
function intToday(s){ return (s.intDay||{})[dayKey(Date.now())]||{n:0,ok:0}; }
async function startIntense(){
  await tacticPool(); SESS=null; PG={...PG, intDone:null};
  INT={n:0, ok:0, run:0, best:0, xp:0, t:Math.max(450, tacMu()-100), t0:null, start:Date.now(), retry:[], last:null, themes:{}, goalHit:false};
  INT.t0=INT.t; return intenseNext();
}
async function intenseNext(){
  if(!INT) return startIntense();
  const P_=await tacticPool(), s=tstats(), now=Date.now();
  const r=intTakeRetry(INT.retry, INT.n); INT.retry=r.queue;
  if(r.item) return tacItem(r.item.it, {intense:true, intWhy:'retry', intItem:r.item.it, intTries:r.item.tries});
  if(INT.n%6===5){ const due=Object.values(s.cards||{}).filter(c=>c.id.startsWith('A')&&c.reps>0&&c.due<=now).sort((a,b)=>a.due-b.due)[0], it=due&&P_.byId.get(due.id);
    if(it) return tacItem(it, {intense:true, intWhy:'review', intItem:it, intTries:0}); }
  const topics=Object.keys(P_.by).filter(t=>P_.by[t].length>=3), wk=weakTopics(s.tstat||{}, topics).map(x=>x.t);
  const tp=intPickTopic(wk, topics, INT.last); INT.last=tp;
  const it=await pickTac(tp, INT.t); if(!it) return toast('Nessun esercizio disponibile');
  tacItem(it, {intense:true, intWhy:'new', intItem:it, intTries:0});
}
function intRecord(ok){
  if(!INT||T.intDone) return; T.intDone=true;
  const ms=T.recMs||null, s=tstats(), dk=dayKey(Date.now()), tp=(T.p.topics||[])[0];
  INT.n++; INT.t=intStep(INT.t, ok, ms); INT.xp+=T.xpGain||0;
  if(ok){ INT.ok++; INT.run++; INT.best=Math.max(INT.best, INT.run); }
  else { INT.run=0; INT.retry=intRetry(INT.retry, T.intItem, INT.n, T.intTries||0); }
  if(tp){ const x=INT.themes[tp]||{n:0,ok:0}; INT.themes[tp]={n:x.n+1, ok:x.ok+(ok?1:0)}; }
  const d=(s.intDay||{})[dk]||{n:0,ok:0};
  s.intDay=Object.fromEntries(Object.entries({...(s.intDay||{}), [dk]:{n:d.n+1, ok:d.ok+(ok?1:0)}}).slice(-120));
  s.intBest=Math.max(s.intBest||0, INT.best); s.intTotal=(s.intTotal||0)+1; saveStats(s);
  if(!INT.goalHit && d.n+1>=(s.intGoal||100)){ INT.goalHit=true; setTimeout(()=>toast(`Obiettivo di oggi raggiunto: ${d.n+1} puzzle. Continua finché sei lucido.`),300); }
}
function endIntense(){
  if(!INT) return navTo('tactics');
  const I=INT; INT=null; flushPending();
  const bad=Object.entries(I.themes).filter(([,x])=>x.ok<x.n).sort((a,b)=>(a[1].ok/a[1].n)-(b[1].ok/b[1].n)).slice(0,3).map(([t,x])=>`${(TACTIC_NAMES[t]||t).toLowerCase()} ${x.ok}/${x.n}`);
  PG={...PG, intDone:{n:I.n, ok:I.ok, best:I.best, xp:I.xp, min:Math.max(1,Math.round((Date.now()-I.start)/60000)), t0:I.t0, t1:I.t, bad}};
  return navTo('tactics');
}
function intStrip(){ const acc=INT.n?Math.round(INT.ok/INT.n*100):null, s=tstats(), td=intToday(s), g=s.intGoal||100;
  return `<div class="intstrip"><span title="puzzle in questa serie"><b>${INT.n}</b> fatti</span><span><b>${acc==null?'–':acc+'%'}</b> giusti</span><span><b>${INT.run}</b> di fila</span><span><b>${INT.t}</b> diff.</span><span class="ig"><i style="width:${Math.min(100,Math.round(td.n/g*100))}%"></i></span><button type="button" data-act="int-end">Fine</button></div>`
    +(T.intWhy==='retry'?'<div class="intnote">L’hai sbagliato poco fa: ora trovalo.</div>':T.intWhy==='review'?'<div class="intnote">Ripasso: l’avevi sbagliato nei giorni scorsi.</div>':''); }
function intCard(s){ const td=intToday(s), g=s.intGoal||100, I=INT;
  const sum=PG.intDone;
  return `<section class="intcard">
    <div class="ih"><div><span class="kick">Allenamento intensivo</span><b>Puzzle continui su tutti i temi</b></div>${ring(td.n, g, `${td.n}`)}</div>
    <p>Difficoltà che si adatta per farti risolvere circa l’85%, gli errori che tornano dopo 3 puzzle, i temi deboli più spesso, avanti automatico. Niente aiuti: calcola fino in fondo prima di muovere.</p>
    ${sum?`<div class="note2"><b>Serie finita:</b> ${sum.n} puzzle in ${sum.min} min, ${sum.n?Math.round(sum.ok/sum.n*100):0}% giusti, ${sum.best} di fila, difficoltà da ${sum.t0} a ${sum.t1}${sum.xp?`, +${sum.xp} punti`:''}.${sum.bad.length?` Da curare: ${esc(sum.bad.join(', '))}.`:''}</div>`:''}
    ${I?`<div class="act"><button class="btn2 big" type="button" data-act="int-go">Continua · ${I.n} fatti</button><button class="btn2 alt" type="button" data-act="int-end">Termina</button></div>`
       :`<button class="btn2 big" type="button" data-act="int-start">Inizia l’intensivo</button>`}
    <div class="goalpick"><span>Obiettivo al giorno</span>${[50,100,200].map(n=>`<button type="button" data-act="int-goal:${n}" aria-pressed="${g===n}">${n}</button>`).join('')}<em>record ${s.intBest||0} di fila</em></div>
  </section>`; }
async function startTacTopic(topic){""")

# niente lista "visti" infinita: bastano gli ultimi 5000
rep("  const it=pickNear(fresh.length?fresh:src, target); if(it){ s.seen.push(it.id); saveStats(s); } return it;",
    "  const it=pickNear(fresh.length?fresh:src, target); if(it){ s.seen.push(it.id); if(s.seen.length>6000) s.seen=s.seen.slice(-5000); saveStats(s); } return it;")

# pagina Tattica: intensivo in cima
rep("    ${PG.wpDone&&last?`<div class=\"note2\"><b>Ciclo ${last.k} completato:</b>",
    "    ${intCard(s)}\n    ${PG.wpDone&&last?`<div class=\"note2\"><b>Ciclo ${last.k} completato:</b>")

# Home: intensivo come azione principale, pagina più corta
rep("  const ms_=missions({today, goal:DAILY_GOAL, tacToday:s.tacDay===dk, due:dueN, wpToday:(s.wpDay||{})[dk]||0});\n  const mAct={goal:`train-sess:${s.sessLen||'media'}`, tac:'tac-sess:15', rev:'tac-sess:15', wp:wp?.set?.length?'wp-go':'wp-new:30'};",
    "  const iG=s.intGoal||100, iT=intToday(s);\n"
    "  const ms_=missions({today, goal:DAILY_GOAL, tacToday:s.tacDay===dk, due:dueN, wpToday:(s.wpDay||{})[dk]||0, intGoal:iG, intToday:iT.n});\n"
    "  const mAct={int:INT?'int-go':'int-start', goal:`train-sess:${s.sessLen||'media'}`, tac:'tac-sess:15', rev:'tac-sess:15', wp:wp?.set?.length?'wp-go':'wp-new:30'};")
rep("      <button type=\"button\" class=\"cta\" data-act=\"tac-sess:15\"><span><b>Tattica di oggi</b><small>15 minuti · ripassi, temi deboli, una combinazione</small></span><span class=\"go\">›</span></button>",
    "      <button type=\"button\" class=\"cta\" data-act=\"${INT?'int-go':'int-start'}\"><span><b>${INT?'Continua l’intensivo':'Allenamento intensivo'}</b><small>${INT?`${INT.n} puzzle in questa serie`:`Puzzle continui su tutti i temi · oggi ${iT.n}/${iG}`}</small></span><span class=\"go\">›</span></button>")
rep("""    <section class="cardx"><h2>Sessione completa</h2>
      ${why.length?`<ul class="plan">${why.map(x=>`<li><b>›</b>${esc(x.why)}</li>`).join('')}</ul>`:'<p>Una sessione per cominciare a misurare le tue competenze.</p>'}
      <div class="lenpick">""",
    """    <section class="cardx"><h2>Sessione guidata <small class="h2s">tattica, calcolo, finali, aperture</small></h2>
      <div class="lenpick">""")
rep("""    <section class="cardx"><h2>Le competenze da curare</h2>${skillBars(s, weakest)}<small style="color:var(--fg-3)">Stime interne dell’app sulla scala di difficoltà degli esercizi, con incertezza. Non sono un rating ufficiale. La linea arancione è l’obiettivo della tua cintura.</small>
      <div class="act"><button class="btn2 alt" type="button" data-nav-go="progress">Tutti i progressi</button></div></section>
""", "")
rep("""      <button type="button" class="tile" data-act="nav-tactics"><span class="kick">Tattica</span><b>${wp?.set?.length?`Woodpecker: ciclo ${wp.cur.k}, ${wp.cur.i}/${wp.set.length}`:'Pratica tattica intensiva'}</b><small>Temi deboli, ripassi degli errori e cicli Woodpecker per rendere automatici gli schemi.</small></button>
""", """      <button type="button" class="tile" data-nav-go="progress"><span class="kick">Progressi</span><b>${weakest[0]?`Da curare: ${esc(SKILL_NAME[weakest[0]].toLowerCase())}`:'Le tue competenze'}</b><small>Stime con incertezza, temi tattici, settimana.</small></button>
""")

# CSS
rep(".hudx{font-style:normal;", """.intstrip{display:flex;gap:10px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:#5b5853;margin:-2px 0 8px;padding-bottom:7px;border-bottom:1px solid #ecebe9;font-variant-numeric:tabular-nums}
.intstrip b{color:#312e2b;font-size:14px}.intstrip .ig{flex:1;min-width:40px;height:6px;border-radius:3px;background:#e6e4e1;overflow:hidden}.intstrip .ig i{display:block;height:100%;background:#81b64c}
.intstrip button{margin-left:auto;font-weight:800;font-size:12.5px;color:#8a3a2a;padding:4px 8px;border-radius:6px;background:#f6e3df;min-height:30px}
.intnote{font-size:13px;font-weight:700;color:#8a5a0c;margin:-2px 0 6px}
.intcard{background:linear-gradient(160deg,#3a2a1a 0%,var(--panel-2) 65%);border:1px solid #5a4126;border-radius:var(--r-lg);padding:14px;display:flex;flex-direction:column;gap:10px}
.intcard .ih{display:flex;gap:12px;align-items:center;justify-content:space-between}.intcard .ih b{display:block;font-size:17px}.intcard p{margin:0;color:var(--fg-2);font-size:13.5px;line-height:1.45}
.btn2.big{min-height:54px;font-size:17px;width:100%;background:#e3a23a;box-shadow:0 4px 0 #8a5a0c;color:#1f1e1b}.intcard .act .btn2.big{flex:1;width:auto}
.goalpick{display:flex;gap:6px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:var(--fg-3)}.goalpick span{margin-right:2px}
.goalpick button{min-height:34px;padding:4px 12px;border-radius:999px;background:var(--panel-3);font-weight:800;color:var(--fg-2)}.goalpick button[aria-pressed="true"]{background:#e3a23a;color:#1f1e1b}
.goalpick em{font-style:normal;margin-left:auto}
.h2s{font-size:12px;color:var(--fg-3);font-weight:600}
.hudx{font-style:normal;""")

open(p, 'w', encoding='utf-8').write(s)
print('ok')
