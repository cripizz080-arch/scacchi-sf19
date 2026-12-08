import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

rep("<title>Revisione Partite</title>", "<title>Scacchi SF19</title>")
# --- palette più raffinata (stessi nomi) ---
rep("  --bg:#302e2b; --panel:#262522; --panel-2:#1f1e1b; --panel-3:#3a3835; --line:#3f3d39;",
    "  --bg:#22211e; --panel:#2a2925; --panel-2:#201f1c; --panel-3:#38362f; --line:#3c3a34;\n  --blue:#5c8bb0; --amber:#e3a23a; --red:#e0603c; --r-lg:16px; --r-md:12px;")
# --- CSS della piattaforma ---
rep("</style>\n\n<div class=\"app\" id=\"app\">", r"""/* ===== Piattaforma: navigazione, pagine, schede ===== */
.nav{position:fixed;left:0;right:0;bottom:0;z-index:60;display:grid;grid-template-columns:repeat(7,1fr);gap:2px;
  background:rgba(26,25,23,.97);border-top:1px solid var(--line);
  padding:4px max(4px,env(safe-area-inset-left,0px)) calc(4px + env(safe-area-inset-bottom,0px)) max(4px,env(safe-area-inset-right,0px))}
.nav button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;min-height:54px;border-radius:12px;color:var(--fg-3);font-size:10.5px;font-weight:700;letter-spacing:.01em;transition:color .15s,background .15s}
.nav button svg{width:22px;height:22px}
.nav button[aria-current="page"]{color:#fff;background:var(--panel-3)}
.nav button[aria-current="page"] svg{color:var(--accent-h)}
body{padding-bottom:calc(82px + env(safe-area-inset-bottom,0px))}
@media (min-width:901px){
  .nav{position:sticky;top:10px;bottom:auto;max-width:1180px;margin:0 auto 16px;border:1px solid var(--line);border-radius:var(--r-lg);padding:6px}
  .nav button{flex-direction:row;gap:8px;font-size:14px;min-height:44px}
  .nav button svg{width:20px;height:20px}
  body{padding-bottom:16px}
}
.modes{display:none!important}
body.page .boardcol{display:none}
body.page .app{grid-template-columns:minmax(0,820px);justify-content:center}
body.page .panel{max-height:none;position:static}
.pg{display:flex;flex-direction:column;gap:14px;padding:16px}
.pg-h{display:flex;flex-direction:column;gap:4px}
.pg-h h1{margin:0;font-size:24px;line-height:1.15;letter-spacing:-.01em}
.pg-h p{margin:0;color:var(--fg-2);font-size:14.5px;line-height:1.45}
.kick{font-size:12px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;color:var(--fg-3)}
.cardx{background:var(--panel-2);border:1px solid var(--line);border-radius:var(--r-lg);padding:16px;display:flex;flex-direction:column;gap:10px}
.cardx h2{margin:0;font-size:17px;display:flex;align-items:center;gap:8px}
.cardx h2 .ic{width:28px;height:28px;border-radius:8px;display:grid;place-items:center;flex:none}
.cardx p{margin:0;color:var(--fg-2);font-size:14px;line-height:1.45}
.cardx .act{display:flex;gap:8px;flex-wrap:wrap}
.btn2{min-height:44px;padding:10px 16px;border-radius:12px;background:var(--accent);color:#fff;font-weight:800;font-size:15px;box-shadow:0 3px 0 var(--accent-d)}
.btn2.alt{background:var(--panel-3);box-shadow:0 3px 0 #1a1916}
.btn2:active{transform:translateY(2px);box-shadow:none}
.grid2{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:12px}
.tile{background:var(--panel-2);border:1px solid var(--line);border-radius:var(--r-lg);padding:14px;display:flex;flex-direction:column;gap:8px;text-align:left;min-height:44px}
.tile:hover{border-color:#5a5750}
.tile b{font-size:15.5px}.tile small{color:var(--fg-2);font-size:13px;line-height:1.4}
.tile .meta{display:flex;gap:6px;flex-wrap:wrap;align-items:center}
.chip2{font-size:11.5px;font-weight:800;border-radius:999px;padding:3px 9px;background:var(--panel-3);color:var(--fg-2);white-space:nowrap}
.chip2.g{background:#334a22;color:#cfeaa8}.chip2.b{background:#253a4d;color:#bcd5ea}.chip2.a{background:#4a3a1a;color:#f2d79c}.chip2.r{background:#4d2622;color:#ffc1b5}
.dots{display:flex;gap:4px}.dots i{width:9px;height:9px;border-radius:50%;background:#46433c}.dots i.on{background:var(--accent-h)}
.tabs2{display:flex;gap:6px;overflow-x:auto;padding-bottom:2px;scrollbar-width:none}
.tabs2 button{flex:none;min-height:40px;padding:8px 14px;border-radius:999px;background:var(--panel-3);color:var(--fg-2);font-weight:800;font-size:14px}
.tabs2 button[aria-pressed="true"]{background:#fff;color:#22211e}
.skbar{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 10px;align-items:center;font-size:13.5px}
.skbar .range{grid-column:1/3}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.kpis div{background:var(--panel-3);border-radius:12px;padding:12px 8px;text-align:center}
.kpis b{display:block;font-size:22px;font-variant-numeric:tabular-nums}.kpis span{font-size:12px;color:var(--fg-3)}
.kpis em{display:block;font-style:normal;font-size:11.5px;color:var(--fg-3);margin-top:2px}
.qa{display:flex;flex-direction:column;gap:4px;border-left:3px solid var(--blue);padding:2px 0 2px 12px}
.qa b{font-size:14px}.qa span{font-size:14px;color:var(--fg-2);line-height:1.45}
.ring{display:grid;place-items:center;position:relative;width:56px;height:56px;flex:none}
.ring svg{position:absolute;inset:0}.ring b{font-size:14px}
.hello{display:flex;gap:14px;align-items:center}
.list2{display:flex;flex-direction:column;gap:8px}
.lrow{display:flex;gap:12px;align-items:center;background:var(--panel-2);border:1px solid var(--line);border-radius:var(--r-md);padding:12px 14px;text-align:left;min-height:52px}
.lrow > span{flex:1;min-width:0}.lrow b{display:block;font-size:15px}.lrow small{color:var(--fg-2);font-size:13px;line-height:1.4}
.lrow .go{color:var(--fg-3);font-size:20px}
.note2{background:#2b3440;border-radius:12px;padding:10px 12px;font-size:13.5px;color:#d7e3ef;line-height:1.45}
.warn2{background:#3d3220;border-radius:12px;padding:10px 12px;font-size:13.5px;color:#f2dfb7;line-height:1.45}
.mini{display:block;width:100%;max-width:260px;border-radius:8px;overflow:hidden}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}
</style>

<nav class="nav" id="nav" aria-label="Sezioni">
  <button type="button" data-nav="home"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 11l9-7 9 7"/><path d="M5 10v10h5v-6h4v6h5V10"/></svg>Home</button>
  <button type="button" data-nav="train"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/></svg>Allena</button>
  <button type="button" data-nav="academy"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M2 8l10-5 10 5-10 5z"/><path d="M6 10v5c0 2 3 4 6 4s6-2 6-4v-5"/></svg>Accademia</button>
  <button type="button" data-nav="maestro"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/><path d="M9 9h6M9 12h4"/></svg>Maestro</button>
  <button type="button" data-nav="games"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M3 15h18M9 3v18M15 3v18"/></svg>Partite</button>
  <button type="button" data-nav="progress"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/></svg>Progressi</button>
  <button type="button" data-nav="rep"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="5" r="2"/><circle cx="6" cy="19" r="2"/><circle cx="18" cy="12" r="2"/><path d="M6 7v10M6 12h10"/></svg>Repertorio</button>
</nav>

<div class="app" id="app">""")

# niente stima di rating dalla precisione
rep("""<span class="s">Precisione${ew?` · stima ${ew}`:''}</span>""", """<span class="s">Precisione</span>""")
rep("""<span class="s">Precisione${eb?` · stima ${eb}`:''}</span>""", """<span class="s">Precisione</span>""")
rep("""  const ew=estRating(R.acc.w), eb=estRating(R.acc.b);\n""", "")

# --- instradamento delle pagine ---
rep("function renderPanel(){\n  const body=$('pbody');", """const PAGES={home:1, academy:1, maestro:1, games:1, progressp:1, rep:1};
function navSection(){
  if(PAGES[view]) return {progressp:'progress'}[view]||view;
  if(view==='train') return 'train';
  if(TRAIN_BOARD.has(view)) return T?.lessonRun||T?.lessonView?'academy':T?.repDrill?'rep':T?.labItem||T?.gameItem&&!T?.sessItem?'maestro':'train';
  if(view==='review') return 'maestro';
  return 'games';
}
function navTo(sec){
  try{ flushPending(); }catch{} stopTrain(); clearInterval(examTimer); document.querySelector('.gameover')?.remove(); document.querySelector('.warnbox')?.remove();
  X=null; SEL=null; engine.halt(); if(SESS&&sec!=='train') SESS=null;
  if(sec==='train'){ T=null; flipped=false; return enterTrain('train'); }
  T=null; flipped=false; view={home:'home',academy:'academy',maestro:'maestro',games:'games',progress:'progressp',rep:'rep'}[sec]||'home';
  PG={...PG}; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{}
}
let PG={acadSub:'tattica', maestroTab:'errori', open:null};
function renderPanel(){
  const body=$('pbody');
  document.body.classList.toggle('page', !!PAGES[view]||['train','new','playsetup'].includes(view));
  document.querySelectorAll('#nav [data-nav]').forEach(b=>b.setAttribute('aria-current', b.dataset.nav===navSection()?'page':'false'));
  if(PAGES[view]){ $('tabs').hidden=true; $('controls').hidden=true; $('mcoach').hidden=true; $('btn-new').hidden=true; $('ptitle').textContent={home:'Scacchi SF19',academy:'Accademia',maestro:'Il mio maestro',games:'Partite',progressp:'Progressi',rep:'Repertorio'}[view]; return renderPage(body); }""")
rep("$('modes').onclick=e=>{", """$('nav').onclick=e=>{ const b=e.target.closest('[data-nav]'); if(b) navTo(b.dataset.nav); };
$('modes').onclick=e=>{""")
# avvio sulla Home
rep("  view='review'; renderAll();\n  // prepara Stockfish", "  view='home'; renderAll();\n  // prepara Stockfish")
rep("window.__back=()=>{\n", "window.__back=()=>{\n  if(PAGES[view]&&view!=='home'){ navTo('home'); return true; }\n  if(view==='review'&&!X&&tab!=='rev'){ navTo('maestro'); return true; }\n")

# --- pagine ---
rep("/* ---- Progressi: le cinque domande dell'allenatore ---- */", r"""/* ===== Pagine della piattaforma ===== */
const ICBG={tattica:'#3a2a4d',strategia:'#1d4f4c',aperture:'#4a3b28',calcolo:'#24394d'};
function renderPage(body){
  try{
    if(view==='home') body.innerHTML=homeHTML();
    else if(view==='games') body.innerHTML=gamesHTML();
    else if(view==='progressp') body.innerHTML=progressPageHTML();
    else if(view==='academy') body.innerHTML=academyHTML();
    else if(view==='maestro') body.innerHTML=maestroHTML();
    else if(view==='rep') body.innerHTML=repHTML();
  }catch(e){ console.error(e); body.innerHTML=`<div class="pg"><div class="warn2">Questa pagina non si è caricata (${esc(String(e.message||e))}). I tuoi dati non sono stati toccati.</div><button class="btn2" type="button" data-nav-go="home">Torna alla Home</button></div>`; }
}
function ring(v, max, label){ const f=Math.max(0,Math.min(1,v/max)); return `<div class="ring"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="23" fill="none" stroke="#3a3835" stroke-width="7"/><circle cx="28" cy="28" r="23" fill="none" stroke="${f>=1?'#a3d160':'#81b64c'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(f*144.5).toFixed(1)} 200" transform="rotate(-90 28 28)"/></svg><b>${label}</b></div>`; }
function skillBars(s, keys){ const now=Date.now(), tg=beltTargets(BELTS[beltIndex(s)].id), pc=v=>Math.max(0,Math.min(100,(v-200)/1600*100));
  return keys.map(k=>{ const st=s.model?.[k], e=estimate(st,now), n=st?.n||0;
    return `<div class="skbar"><span>${SKILL_NAME[k]}</span><span style="color:var(--fg-3)">${n?`${e.mu} <small>±${2*e.rd}</small>`:'da misurare'}</span><div class="range"><i style="left:${pc(e.lo)}%;width:${Math.max(2,pc(e.hi)-pc(e.lo))}%"></i><s style="left:${pc(tg[k]??1000)}%"></s>${n?`<u style="left:${pc(e.mu)}%"></u>`:''}</div></div>`; }).join(''); }
function homeHTML(){
  const s=tstats(), now=Date.now(), today=todayCount(s,now), st=streak(s,now), belt=BELTS[beltIndex(s)];
  let plan=[]; try{ plan=sessionPlan(s.sessLen||'media'); }catch(e){ console.warn(e); }
  const tg=beltTargets(belt.id);
  const weakest=Object.keys(SKILL_NAME).map(k=>({k, p:needScore(s.model?.[k], tg[k]??1000, now)})).sort((a,b)=>b.p-a.p).slice(0,4).map(x=>x.k);
  const ge=gameErrors().val.filter(e=>e.kind!=='gthreat'), causes={}; for(const e of ge) causes[e.cause]=(causes[e.cause]||0)+1;
  const topC=Object.entries(causes).sort((a,b)=>b[1]-a[1])[0];
  const nl=nextLesson(s), rd=repDue(s);
  const tn=s.tourney&&daysBetween(iso(now),s.tourney.date)>=0?daysBetween(iso(now),s.tourney.date):null;
  const why=plan.filter(x=>x.why).slice(0,3);
  return `<div class="pg">
    <div class="hello">${ring(today, DAILY_GOAL, `${Math.min(today,DAILY_GOAL)}/${DAILY_GOAL}`)}<div class="pg-h"><span class="kick">${esc(belt.n)}${st?` · ${st} ${st===1?'giorno':'giorni'} di fila`:''}</span><h1>Allenamento di oggi</h1><p>${today>=DAILY_GOAL?'Obiettivo del giorno raggiunto. Un ripasso in più consolida.':'L’allenatore ha preparato la sessione sulle tue necessità.'}</p></div></div>
    <section class="cardx"><h2>Cosa faremo</h2>
      ${why.length?`<ul class="plan">${why.map(x=>`<li><b>›</b>${esc(x.why)}</li>`).join('')}</ul>`:'<p>Una sessione per cominciare a misurare le tue competenze.</p>'}
      <div class="lenpick">${Object.entries(LENGTHS).map(([k,v])=>`<button type="button" data-act="train-sess:${k}" class="${(s.sessLen||'media')===k?'':'alt'}">${v.n}<small>${v.min} minuti</small></button>`).join('')}</div></section>
    <section class="cardx"><h2>Le competenze da curare</h2>${skillBars(s, weakest)}<small style="color:var(--fg-3)">Stime interne dell’app sulla scala di difficoltà degli esercizi, con incertezza. Non sono un rating ufficiale. La linea arancione è l’obiettivo della tua cintura.</small>
      <div class="act"><button class="btn2 alt" type="button" data-nav-go="progress">Tutti i progressi</button></div></section>
    <div class="grid2">
      <button type="button" class="tile" data-nav-go="maestro"><span class="kick">Il mio maestro</span><b>${ge.length?`${ge.length} errori spiegati dalle tue partite`:'Analizza una tua partita'}</b><small>${topC?`Causa più frequente: ${CAUSE_NAMES[topC[0]].toLowerCase()} (${topC[1]}).`:'Ogni errore diventa una spiegazione, una lezione ed esercizi.'}</small></button>
      <button type="button" class="tile" data-act="${nl?'lesson-open:'+nl.l.id:'nav-academy'}"><span class="kick">Continua a studiare</span><b>${nl?esc(nl.l.title):'Accademia'}</b><small>${nl?`${esc(SUBJECTS.find(x=>x.id===nl.l.subject).n)} · ${nl.p.done}/${nl.p.total} passi`:'Tutte le lezioni completate.'}</small></button>
      <button type="button" class="tile" data-act="rep-drill"><span class="kick">Repertorio</span><b>${rd.due?`${rd.due} posizioni da ripassare`:rd.fresh?`${rd.fresh} posizioni nuove`:'Repertorio in ordine'}</b><small>${esc(rd.names)}</small></button>
      ${tn!=null?`<button type="button" class="tile" data-act="train-tourney"><span class="kick">Torneo</span><b>${tn===0?'Oggi si gioca!':`Tra ${tn} giorni`}</b><small>Apri il programma di oggi.</small></button>`:`<button type="button" class="tile" data-act="games-classic"><span class="kick">Partita lenta</span><b>Simulatore 60+30 / 90+30</b><small>Senza aiuti, con i tempi di ogni mossa da studiare dopo.</small></button>`}
    </div></div>`;
}
function gamesHTML(){
  const lib=store.get('games')||[];
  return `<div class="pg"><div class="pg-h"><h1>Partite</h1><p>Gioca, importa e rivedi. Ogni partita analizzata alimenta Il mio maestro e l’allenamento.</p></div>
    <div class="grid2">
      <button type="button" class="tile" data-act="games-classic"><span class="kick">Simulatore</span><b>Partita a cadenza classica</b><small>60+30 o 90+30 contro Stockfish, senza suggerimenti né controllo di sicurezza. Alla fine: analisi e studio dei tempi.</small></button>
      <button type="button" class="tile" data-act="games-play"><span class="kick">Gioca</span><b>Contro Stockfish 19</b><small>Scegli forza e tempo, con il controllo di sicurezza se vuoi.</small></button>
      <button type="button" class="tile" data-act="games-import"><span class="kick">PGN</span><b>Importa e analizza</b><small>Incolla la partita da chess.com, lichess o un file .pgn.</small></button>
      <button type="button" class="tile" data-act="enter-start"><span class="kick">Circolo</span><b>Inserisci una partita giocata</b><small>Muovi i pezzi seguendo il formulario.</small></button>
    </div>
    <div class="cardx"><h2>Storico</h2>${lib.length?`<div class="list2">${lib.slice(0,30).map((g,k)=>`<button type="button" class="lrow" data-act="games-open:${k}"><span><b>${esc(g.label||'Partita')}</b><small>${g.when?new Date(g.when).toLocaleDateString('it-IT'):''}</small></span><span class="go">›</span></button>`).join('')}</div>`:'<p>Nessuna partita analizzata. Le partite che analizzi compaiono qui.</p>'}</div></div>`;
}
function progressPageHTML(){
  const s=tstats(), now=Date.now(), belt=BELTS[beltIndex(s)];
  const r=weeklyReport(s, now, gameMotifLog(), beltTargets(belt.id));
  const d=(a,b,f=x=>x)=>b==null||a==null?'':` <em>${a>=b?'▲':'▼'} ${f(Math.abs(a-b))} rispetto alla settimana scorsa</em>`;
  const pctx=v=>v==null?'–':Math.round(v*100)+'%';
  return `<div class="pg"><div class="pg-h"><span class="kick">Settimana dal ${new Date(r.weekStart).toLocaleDateString('it-IT',{day:'numeric',month:'long'})}</span><h1>Rapporto settimanale</h1><p>Numeri presi dai tuoi esercizi e dalle tue partite. I livelli sono stime interne con incertezza, distinte da qualsiasi rating ufficiale.</p></div>
    <div class="kpis"><div><b>${r.minutes>=60?(r.minutes/60).toFixed(1).replace('.',',')+' h':r.minutes+' min'}</b><span>Allenamento</span>${d(r.minutes,r.minutesPrev,x=>x+' min')}</div><div><b>${r.exercises}</b><span>Esercizi</span>${d(r.exercises,r.exercisesPrev)}</div><div><b>${pctx(r.success)}</b><span>Riuscita sui motivi${r.attempts?` (${r.attempts})`:''}</span>${r.success!=null&&r.successPrev!=null?d(Math.round(r.success*100),Math.round(r.successPrev*100),x=>x+' punti'):''}</div></div>
    <section class="cardx"><h2>Le sei domande</h2>
      <div class="qa"><b>Quali sono i miei punti deboli?</b><span>${esc(r.answers.weak)}</span></div>
      <div class="qa"><b>Quali errori sto ripetendo?</b><span>${esc(r.answers.repeating)}</span></div>
      <div class="qa"><b>Quali capacità sono migliorate?</b><span>${esc(r.answers.improved)}</span></div>
      <div class="qa"><b>Quali argomenti devo studiare?</b><span>${esc(r.answers.study)}</span></div>
      <div class="qa"><b>Quali esercizi sono più utili per me?</b><span>${esc(r.answers.exercises)}</span></div>
      <div class="qa"><b>Come organizzo la prossima settimana?</b><span>${esc(r.answers.organize)}</span></div></section>
    <section class="cardx"><h2>Piano della prossima settimana</h2><div class="list2">${r.plan.map(x=>`<div class="lrow"><span><b>${x.day}</b><small>${esc(x.what)}</small></span></div>`).join('')}</div></section>
    <section class="cardx"><h2>Questa settimana</h2><p>${r.lessons.length?`Lezioni completate: ${r.lessons.map(id=>esc(ALESSONS.find(l=>l.id===id)?.title||id)).join(', ')}.`:'Nessuna lezione completata.'} ${r.openings?`Posizioni di repertorio allenate: ${r.openings}.`:'Repertorio non allenato.'} ${r.acquired.length?`Competenze acquisite e verificate: ${r.acquired.join(', ').toLowerCase()}.`:''}</p></section>
    ${progressHTML(s).replace('<div class="section">','<div class="section" style="padding:0">')}
  </div>`;
}
/* ---- Progressi: le cinque domande dell'allenatore ---- */""")

# azioni di navigazione dalle pagine
rep("function act(a){\n", """function act(a){
  if(a==='nav-academy') return navTo('academy');
  if(a==='games-import'){ T=null; view='new'; renderAll(); return; }
  if(a==='games-play'){ T=null; X=null; engine.halt(); view='playsetup'; flipped=false; buildSquares(); renderAll(); return; }
  if(a==='games-classic'){ const s=tstats(); return startGame(undefined, null, {tc:'c90', classical:true, elo:Math.max(1320,Math.min(2400,Math.round(((s.model?.tactics?.mu||s.rating||1000)+300)/100)*100))}); }
  if(a.startsWith('games-open:')){ const g=(store.get('games')||[])[+a.slice(11)]; if(g){ loadEntry(g); } return; }
""")
open(p,'w').write(s); print('ok')
