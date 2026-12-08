import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'anchor count {n}!={count}: {old[:90]!r}')
    s = s.replace(old, new)

# 1. Sfida a tempo (Puzzle Rush/Storm) sui puzzle verificati invece dei 74 del vecchio file
rep("""async function startRush(){
  const list=await loadPuzzles(); if(!list.length) return;""",
"""let RUSHLIST=null;
async function startRush(){
  const P_=await tacticPool(); RUSHLIST ??= P_.all.map(x=>({fen:x.fen, moves:x.moves, accept:x.accept||[], setup:false, id:x.id, d:x.d, rating:x.d, topics:x.topics, kind:x.kind||null, themes:[]}));
  const list=RUSHLIST; if(!list.length) return;""")
rep("  const p=pickPuzzle(PUZ, r.level, new Set(T.rushSeen)); T.rushSeen.push(puzzleId(p)); r.level+=60;",
    "  const p=pickPuzzle(RUSHLIST||PUZ, r.level, new Set(T.rushSeen)); T.rushSeen.push(puzzleId(p)); r.level+=60;")
rep("function endRush(){ const r=T.rush; r.over=true; T.state='over'; stopTrain(); const s=tstats();",
    "function endRush(){ const r=T.rush; r.over=true; T.state='over'; stopTrain(); bumpDay('rush'); const s=tstats();")

# contatori del giorno per il programma
rep("/* ===== Allenamento intensivo: puzzle continui su tutti i temi ===== */",
r"""/* ===== Programma intensivo del giorno (come in un'accademia: blocchi fissi, ogni giorno) ===== */
function bumpDay(k, n=1){ const s=tstats(), dk=dayKey(Date.now()), d={...((s.prog||{})[dk]||{})}; d[k]=(d[k]||0)+n; s.prog=Object.fromEntries(Object.entries({...(s.prog||{}), [dk]:d}).slice(-60)); saveStats(s); }
function dayProg(s){ return {...((s.prog||{})[dayKey(Date.now())]||{}), int:intToday(s).n}; }
const PROGRAMS={
  30:[{k:'rush',of:1,n:'Riscaldamento: Sfida a tempo',d:'3 minuti a tutta velocità: gli schemi devono diventare riflessi.',act:'train-rush'},
      {k:'int',of:40,n:'Intensivo: 40 puzzle',d:'Il blocco principale, all’85% di riuscita.',act:'int-start'},
      {k:'threat',of:5,n:'Controllo minacce: 5 posizioni',d:'Prima di ogni mossa: cosa vuole fare l’avversario?',act:'train-skill:threat'},
      {k:'conv',of:1,n:'Converti il vantaggio: 1 posizione',d:'Vinci una posizione vinta contro Stockfish.',act:'train-skill:convert'}],
  60:[{k:'rush',of:2,n:'Riscaldamento: 2 Sfide a tempo',d:'Velocità e riconoscimento immediato.',act:'train-rush'},
      {k:'int',of:80,n:'Intensivo: 80 puzzle',d:'Meglio in due blocchi da 40 con una pausa.',act:'int-start'},
      {k:'streak',of:1,n:'Sopravvivenza: 1 serie',d:'Senza tempo, un errore e finisce: calcola tutto.',act:'streak-start'},
      {k:'threat',of:10,n:'Controllo minacce: 10 posizioni',d:'L’abitudine che toglie più errori sotto i 1500.',act:'train-skill:threat'},
      {k:'conv',of:2,n:'Converti il vantaggio: 2 posizioni',d:'Il punto vinto va portato a casa.',act:'train-skill:convert'}]};
function progCard(s){ const len=s.progLen||30, steps=PROGRAMS[len], d=dayProg(s), done=steps.filter(x=>(d[x.k]||0)>=x.of).length, next=steps.find(x=>(d[x.k]||0)<x.of);
  return `<section class="progcard"><div class="ph"><span class="kick">Programma di oggi · ${len} minuti</span><span class="pc">${done}/${steps.length}</span></div>
    ${steps.map((x,i)=>{ const v=Math.min(d[x.k]||0,x.of), ok=v>=x.of, cur=x===next; return `<button type="button" class="pstep${ok?' done':''}${cur?' cur':''}" data-act="${x.act}"><i>${ok?'✓':i+1}</i><span><b>${esc(x.n)}</b>${cur?`<small>${esc(x.d)}</small>`:''}</span><em>${v}/${x.of}</em></button>`; }).join('')}
    ${!next?'<div class="note2">Programma completato. Domani si ricomincia: la costanza è ciò che fa crescere.</div>':''}
    <div class="goalpick"><span>Tempo al giorno</span>${[30,60].map(n=>`<button type="button" data-act="prog-len:${n}" aria-pressed="${len===n}">${n} min</button>`).join('')}</div></section>`; }
/* ===== Allenamento intensivo: puzzle continui su tutti i temi ===== */""")

# contatori: minacce e conversione
rep("function recordResult(ok){ legacyRecord(ok);",
    "function recordResult(ok){ if(T?.task==='threat') try{ bumpDay('threat'); }catch{} legacyRecord(ok);")
rep("  if(g.drill?.id==='conv'){ const s=tstats(); s.skills={...(s.skills||{})};",
    "  if(g.drill?.id==='conv'){ bumpDay('conv'); const s=tstats(); s.skills={...(s.skills||{})};")

# 2. Sopravvivenza (come la Puzzle Streak di Lichess): difficoltà sempre più alta, un errore e finisce
rep("""async function startIntense(){
  await tacticPool(); SESS=null; PG={...PG, intDone:null};
  INT={n:0, ok:0, run:0, best:0, xp:0, t:Math.max(450, tacMu()-100), t0:null, start:Date.now(), retry:[], last:null, themes:{}, goalHit:false};
  INT.t0=INT.t; return intenseNext();
}""",
"""async function startIntense(streak){
  await tacticPool(); SESS=null; PG={...PG, intDone:null};
  INT={n:0, ok:0, run:0, best:0, xp:0, t:streak?Math.max(500, tacMu()-350):Math.max(450, tacMu()-100), t0:null, start:Date.now(), retry:[], last:null, themes:{}, goalHit:false, streak:!!streak, over:false};
  INT.t0=INT.t; return intenseNext();
}""")
rep("""  if(!INT) return startIntense();
  const P_=await tacticPool(), s=tstats(), now=Date.now();""",
"""  if(!INT) return startIntense();
  if(INT.over) return endIntense();
  const P_=await tacticPool(), s=tstats(), now=Date.now();
  if(INT.streak){ const topics=Object.keys(P_.by).filter(t=>P_.by[t].length>=3), tp=intPickTopic([], topics, INT.last); INT.last=tp;
    const it=await pickTac(tp, INT.t); if(!it) return toast('Nessun esercizio disponibile'); return tacItem(it, {intense:true, noHints:true, intWhy:'streak', intItem:it, intTries:0}); }""")
rep("""  INT.n++; INT.t=intStep(INT.t, ok, ms); INT.xp+=T.xpGain||0;""",
"""  INT.n++; INT.xp+=T.xpGain||0;
  if(INT.streak){ if(ok){ INT.ok++; INT.run++; INT.best=INT.run; INT.t=Math.min(2600, INT.t+45); } else { INT.over=true; s.streakBest=Math.max(s.streakBest||0, INT.best); }
    if(tp){ const x=INT.themes[tp]||{n:0,ok:0}; INT.themes[tp]={n:x.n+1, ok:x.ok+(ok?1:0)}; }
    if(!ok){ saveStats(s); bumpDay('streak'); } return; }
  INT.t=intStep(INT.t, ok, ms);""")
rep("""  PG={...PG, intDone:{n:I.n, ok:I.ok, best:I.best, xp:I.xp, min:Math.max(1,Math.round((Date.now()-I.start)/60000)), t0:I.t0, t1:I.t, bad}};""",
"""  if(I.streak){ const s=tstats(); if(!I.over&&I.n){ s.streakBest=Math.max(s.streakBest||0, I.best); saveStats(s); bumpDay('streak'); }
    PG={...PG, intDone:null, streakDone:{n:I.best, t:I.t, rec:tstats().streakBest||0, newRec:I.best>0&&I.best>=(tstats().streakBest||0)}}; return navTo('tactics'); }
  PG={...PG, intDone:{n:I.n, ok:I.ok, best:I.best, xp:I.xp, min:Math.max(1,Math.round((Date.now()-I.start)/60000)), t0:I.t0, t1:I.t, bad}};""")
rep("""function intStrip(){ const acc=INT.n?Math.round(INT.ok/INT.n*100):null, s=tstats(), td=intToday(s), g=s.intGoal||100;
  return `""",
"""function intStrip(){ const acc=INT.n?Math.round(INT.ok/INT.n*100):null, s=tstats(), td=intToday(s), g=s.intGoal||100;
  if(INT.streak) return `<div class="intstrip"><span>Sopravvivenza</span><span>serie <b>${INT.run}</b></span><span>record <b>${s.streakBest||0}</b></span><span>diff <b>${INT.t}</b></span><span class="ig"></span><button type="button" data-act="int-end">Fine</button></div>`+(INT.over?'<div class="intnote">Errore: la serie è finita. Guarda la soluzione, poi Avanti.</div>':'');
  return `""")
rep("  if(a==='int-end') return endIntense();\n",
    "  if(a==='int-end') return endIntense();\n"
    "  if(a==='streak-start') return startIntense(true);\n"
    "  if(a.startsWith('prog-len:')){ const s=tstats(); s.progLen=+a.slice(9); saveStats(s); return renderPanel(); }\n")
# il riepilogo dell'intensivo non va mostrato dopo una sopravvivenza
rep("  const sum=PG.intDone;\n", "  const sum=PG.intDone, sd=PG.streakDone;\n")
rep("""    ${I?`<div class="act"><button class="btn2 big" type="button" data-act="int-go">""",
"""    ${sd?`<div class="note2"><b>Sopravvivenza finita:</b> ${sd.n} puzzle di fila, fino a difficoltà ${sd.t}. ${sd.newRec&&sd.n?'Nuovo record!':`Record: ${sd.rec}.`}</div>`:''}
    ${I?`<div class="act"><button class="btn2 big" type="button" data-act="int-go">""")
rep("""       :`<button class="btn2 big" type="button" data-act="int-start">Inizia l’intensivo</button>`}""",
"""       :`<div class="act"><button class="btn2 big" type="button" data-act="int-start">Inizia l’intensivo</button><button class="btn2 alt" type="button" data-act="streak-start">Sopravvivenza<small class="bsub">record ${s.streakBest||0}</small></button></div>`}""")

# Home: programma del giorno subito sotto il pulsante principale
rep("""      <div class="miss"><span class="kick">Missioni di oggi · ${mDone}/3</span>""",
"""      ${progCard(s)}
      <div class="miss"><span class="kick">Missioni di oggi · ${mDone}/3</span>""")
# Tattica: Sfida a tempo descritta come riscaldamento
rep("<b>Sfida a tempo</b><small>3 minuti, 3 vite, sempre più difficile. Record: ${s.rushBest||0}</small>",
    "<b>Sfida a tempo</b><small>3 minuti, 3 vite, sempre più difficile, su tutti i puzzle verificati. Record: ${s.rushBest||0}</small>")

rep(".h2s{font-size:12px;", """.progcard{display:flex;flex-direction:column;gap:6px;background:rgba(0,0,0,.22);border-radius:12px;padding:10px}
.progcard .ph{display:flex;justify-content:space-between;align-items:center}.progcard .pc{font-weight:800;font-size:13px;color:var(--accent-h)}
.pstep{display:flex;gap:10px;align-items:center;text-align:left;border-radius:10px;padding:8px 10px;min-height:44px;background:rgba(255,255,255,.03)}
.pstep > span{flex:1;min-width:0}.pstep b{display:block;font-size:14px;font-weight:700}.pstep small{display:block;font-size:12.5px;color:var(--fg-2);line-height:1.35}
.pstep i{width:22px;height:22px;border-radius:50%;border:2px solid #5a5750;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;flex:none}
.pstep em{font-style:normal;font-size:12.5px;font-weight:800;color:var(--fg-3);font-variant-numeric:tabular-nums}
.pstep.cur{background:rgba(129,182,76,.14);outline:1px solid rgba(129,182,76,.45)}.pstep.cur i{border-color:var(--accent-h);color:var(--accent-h)}
.pstep.done i{background:var(--accent);border-color:var(--accent);color:#fff}.pstep.done b{color:var(--fg-3);text-decoration:line-through}.pstep.done em{color:var(--accent-h)}
.bsub{display:block;font-size:11.5px;font-weight:700;opacity:.8}
.h2s{font-size:12px;""")

open(p, 'w', encoding='utf-8').write(s)
print('ok')
