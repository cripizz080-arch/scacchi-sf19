import sys
p='app/index.html'; h=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global h
    n=h.count(a)
    if n!=cnt: sys.exit(f'atteso {cnt}, trovato {n}: {a[:90]!r}')
    h=h.replace(a,b)
rep("weekXp, tired } from './src/train/tactics.js';",
    "weekXp, tired, QUESTS, dailyQuests, questValue, LEAGUES, ghostRank, leagueUpdate, fireRepair, BOARD_THEMES } from './src/train/tactics.js';")
# scacchiere sbloccabili
rep("function applyTheme(){ const [l,d]=THEMES[(prefs.theme||0)%THEMES.length];",
    "function allThemes(){ let lv=1; try{ lv=levelOf(tstats().xp||0).lv; }catch{} return [...THEMES, ...BOARD_THEMES.filter(t=>lv>=t.lv).map(t=>[t.l,t.d])]; }\nfunction applyTheme(){ const TT=allThemes(), [l,d]=TT[(prefs.theme||0)<TT.length?(prefs.theme||0):0];")
rep("prefs.theme=((prefs.theme||0)+1)%THEMES.length;", "prefs.theme=((prefs.theme||0)+1)%allThemes().length;")
rep("const after=levelOf(s.xp).lv; if(after>before) setTimeout(()=>celebrate(`Livello ${after}`, 'Sei salito di livello. Continua così.'), 500); }",
    "const after=levelOf(s.xp).lv; if(after>before){ const th=BOARD_THEMES.find(t=>t.lv>before&&t.lv<=after); setTimeout(()=>celebrate(`Livello ${after}`, th?`Sbloccata la scacchiera ${th.n}: la trovi in Progressi.`:'Sei salito di livello. Continua così.'), 500); } }")
# contatori delle missioni
rep("function motivate(){", """function qd(s){ const dk=dayKey(Date.now()); return s.qd?.day===dk?{...s.qd}:{day:dk, n:0, ok:0, cur:0, run:0, surv:0, rush:0, thr:0, rev:0, fast:0, done:[], chest:false}; }
function qBump(ok){ if(!T||view==='coords') return; const s=tstats(), q=qd(s);
  q.n++; if(ok){ q.ok++; q.cur++; q.run=Math.max(q.run,q.cur); if(T.recMs&&T.recMs<20000) q.fast++; if(T.intWhy==='review'||T.sessItem?.type==='review') q.rev++; if(T.task==='threat') q.thr++; } else q.cur=0;
  s.qd=q; saveStats(s); }
function qMax(k, v){ const s=tstats(), q=qd(s); q[k]=Math.max(q[k]||0, v); s.qd=q; saveStats(s); }
function motivate(){""")
rep("if(T?.intense) try{ intRecord(ok); }catch(e){ console.warn(e); } try{ motivate(); }catch(e){ console.warn(e); } }",
    "if(T?.intense) try{ intRecord(ok); }catch(e){ console.warn(e); } try{ qBump(ok); if(T?.intense&&INT?.streak&&ok) qMax('surv', INT.run); motivate(); }catch(e){ console.warn(e); } }")
rep("s.rushBest=Math.max(s.rushBest,r.score); saveStats(s);", "s.rushBest=Math.max(s.rushBest,r.score); saveStats(s); try{ qMax('rush', r.score); motivate(); }catch{}")
# motivate: riparazione, calendario, missioni, lega
rep("""  if(s.fire?.last!==dk && (todayCount(s,now)>=FIRE_MIN || intToday(s).n>=FIRE_MIN)){ const f=fireUpdate(s.fire, dk);
    s.fire={n:f.n, last:f.last, freezes:f.freezes, best:f.best}; ch=true;""",
"""  const cnt=Math.max(todayCount(s,now), intToday(s).n);
  if(s.fire?.last!==dk && cnt>=FIRE_MIN){ const f=fireUpdate(s.fire, dk);
    s.fire={n:f.n, last:f.last, freezes:f.freezes, best:f.best, lost:f.lost||0, lostOn:f.lostOn||null}; ch=true;
    s.fireDays=[...(s.fireDays||[]).filter(x=>x!==dk), dk].slice(-400);
    if(f.lost) out.push([`Fuoco perso ieri (${f.lost} giorni): fai ${2*FIRE_MIN} esercizi oggi e torna com’era`,'fire']); else""")
rep("""    if(f.gained) out.push(['🛡 Hai guadagnato uno scudo per il fuoco','fire']); }""",
"""    if(f.gained) out.push(['🛡 Hai guadagnato uno scudo per il fuoco','fire']); }
  const rp=fireRepair(s.fire, dk, cnt, FIRE_MIN); if(rp){ s.fire=rp; ch=true; out.push([`🔥 Fuoco riparato: ${rp.n} giorni`,'fire']); }
  const q=qd(s), qs=dailyQuests(dk);
  for(const x of qs) if(!q.done.includes(x.id) && questValue(x,q)>=x.of){ q.done=[...q.done, x.id]; gainXp(s, x.xp); ch=true; out.push([`✓ Missione: ${x.n} (+${x.xp})`,'fire']); if(q.done.length===qs.length) out.push(['Tutte le missioni fatte: apri il forziere delle missioni','fire']); }
  if(ch||s.qd?.day!==dk) s.qd=q;
  const lg=leagueUpdate(s.league, s.xpDay, dk); if(lg.week!==s.league?.week){ s.league={tier:lg.tier, week:lg.week}; ch=true;
    if(lg.moved>0) setTimeout(()=>celebrate(`Lega ${LEAGUES[lg.tier]}`, 'Hai battuto tutte le tue ultime 4 settimane: promosso.'), 600);
    if(lg.moved<0) out.push([`Scendi in lega ${LEAGUES[lg.tier]}: questa settimana riprenditi il posto`,'fire']); }""")
# forziere delle missioni: openChest generico
rep("""function openChest(){ const s=tstats(), dk=dayKey(Date.now());
  if(s.chestDay===dk || !PROGRAMS[s.progLen||30].every(x=>(dayProg(s)[x.k]||0)>=x.of)) return;
  const r=chestRoll(Math.random, s.fire?.freezes||0); s.chestDay=dk; s.chestLast=r.text;""",
"""function openChest(kind){ const s=tstats(), dk=dayKey(Date.now()), q=qd(s);
  if(kind==='q'){ if(q.chest || q.done.length<dailyQuests(dk).length) return; }
  else if(s.chestDay===dk || !PROGRAMS[s.progLen||30].every(x=>(dayProg(s)[x.k]||0)>=x.of)) return;
  const r=chestRoll(Math.random, s.fire?.freezes||0);
  if(kind==='q'){ q.chest=r.text; s.qd=q; } else { s.chestDay=dk; s.chestLast=r.text; }""")
rep("  if(a==='chest-open') return openChest();", "  if(a==='chest-open') return openChest();\n  if(a==='qchest-open') return openChest('q');\n  if(a.startsWith('theme:')){ prefs.theme=+a.slice(6); store.set('prefs',prefs); applyTheme(); return renderPanel(); }")
# Home: fuoco da riparare, missioni, lega
rep("""  return ` <span class="fire off">🔥 accendilo con ${FIRE_MIN} esercizi</span>${shs}`; }""",
"""  const g=s.fire?.last?Math.round((Date.parse(dayKey(Date.now())+'T12:00:00Z')-Date.parse(s.fire.last+'T12:00:00Z'))/864e5):0;
  if(g===2&&(s.fire?.n||0)>=2) return ` <span class="fire todo">🔥 ${s.fire.n} perso ieri · ripara con ${2*FIRE_MIN} esercizi</span>`;
  if(s.fire?.lost&&s.fire.lostOn===dayKey(Date.now())) return ` <span class="fire todo">🔥 ${s.fire.n} · ripara: ${Math.max(todayCount(s,Date.now()), intToday(s).n)}/${2*FIRE_MIN}</span>`;
  return ` <span class="fire off">🔥 accendilo con ${FIRE_MIN} esercizi</span>${shs}`; }
function questCard(s){ const dk=dayKey(Date.now()), q=qd(s), qs=dailyQuests(dk), done=qs.filter(x=>q.done.includes(x.id)).length;
  return `<section class="qcard"><div class="ph"><span class="kick">Missioni di oggi</span><span class="pcount">${done}/${qs.length}</span></div>
    ${qs.map(x=>{ const v=questValue(x,q), ok=q.done.includes(x.id); return `<div class="qrow${ok?' done':''}"><span><b>${esc(x.n)}</b><span class="qbar"><i style="width:${Math.round(v/x.of*100)}%"></i></span></span><em>${ok?'✓':x.k==='acc'?(q.n?Math.round(q.ok/q.n*100)+'% su '+q.n:'–'):v+'/'+x.of}</em><small>+${x.xp}</small></div>`; }).join('')}
    ${done===qs.length?(q.chest?`<div class="note2">Forziere delle missioni: <b>${esc(q.chest)}</b>. Domani tre missioni nuove.</div>`:'<button type="button" class="chest" data-act="qchest-open">🎁 Forziere delle missioni<small>Hai completato tutte e tre</small></button>'):''}</section>`; }
function leagueLine(s){ const t=s.league?.tier||0, g=ghostRank(s.xpDay, dayKey(Date.now()));
  return `<button type="button" class="wkline lg" data-nav-go="progress"><span>Lega <b>${LEAGUES[t]}</b> · sei <b>${g.rank}°</b> su 5</span><span>${g.rank===1?'in zona promozione ▲':g.rank===5?'in zona retrocessione ▼':'contro le tue ultime 4 settimane'}</span></button>`; }""")
rep("""      ${weekLine(s)}
      ${progCard(s)}""", """      ${weekLine(s)}
      ${leagueLine(s)}
      ${questCard(s)}
      ${progCard(s)}""")
# Progressi: lega, calendario, scacchiere
rep("""    ${trophiesHTML(s)}
    <section class="cardx"><h2>Le sei domande</h2>""", """    ${leagueHTML(s)}
    ${calendarHTML(s)}
    ${trophiesHTML(s)}
    ${themesHTML(s)}
    <section class="cardx"><h2>Le sei domande</h2>""")
rep("function trophiesHTML(s){", """function leagueHTML(s){ const t=s.league?.tier||0, g=ghostRank(s.xpDay, dayKey(Date.now())), nm=['Tu, questa settimana','Tu, 1 settimana fa','Tu, 2 settimane fa','Tu, 3 settimane fa','Tu, 4 settimane fa'];
  return `<section class="cardx"><h2>Lega ${LEAGUES[t]} <small class="h2s">contro te stesso</small></h2><p class="lgp">Sfidi le tue ultime 4 settimane, contando i punti fino allo stesso giorno. Primo a fine settimana: sali di lega. Ultimo: scendi.</p>
    <div class="lgt">${g.rows.map((r,i)=>`<div class="${r.w===0?'me':''}${i===0?' up':i===4?' dn':''}"><i>${i+1}</i><span>${nm[r.w]}</span><b>${r.xp}</b></div>`).join('')}</div>
    <div class="tiers">${LEAGUES.map((n,i)=>`<span class="${i===t?'cur':i<t?'past':''}">${n}</span>`).join('')}</div></section>`; }
function calendarHTML(s){ const lit=new Set(s.fireDays||[]), now=new Date(), today=dayKey(Date.now()), wd=(now.getDay()+6)%7, cells=[];
  for(let i=-(wd+28);i<=6-wd;i++){ const k=dayKey(Date.now()+i*864e5); cells.push(`<i class="${lit.has(k)?'on':''}${k===today?' td':''}${i>0?' fu':''}" title="${k}"></i>`); }
  return `<section class="cardx"><h2>Giorni di fuoco <small class="h2s">attuale ${s.fire?.n||0} · record ${s.fire?.best||0}</small></h2><div class="cal"><b>L</b><b>M</b><b>M</b><b>G</b><b>V</b><b>S</b><b>D</b>${cells.join('')}</div></section>`; }
function themesHTML(s){ const lv=levelOf(s.xp||0).lv, cur=prefs.theme||0, all=[...THEMES.map((t,i)=>({l:t[0],d:t[1],n:['Verde','Legno','Blu','Grigio','Terracotta'][i]||'Classica',lv:1})), ...BOARD_THEMES];
  let k=0; return `<section class="cardx"><h2>Scacchiere <small class="h2s">nuove si sbloccano salendo di livello</small></h2><div class="themes">${all.map(t=>{ const ok=lv>=t.lv, idx=ok?k++:-1; return `<button type="button" class="thm${idx===cur?' cur':''}" ${ok?`data-act="theme:${idx}"`:'disabled'}><span style="background:linear-gradient(135deg,${t.l} 50%,${t.d} 50%)"></span><small>${esc(t.n)}${ok?'':` · liv. ${t.lv}`}</small></button>`; }).join('')}</div></section>`; }
function trophiesHTML(s){""")
rep("@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}",
""".qcard{margin-top:10px;padding:12px;border-radius:10px;background:#1f1e1b;display:flex;flex-direction:column;gap:8px}.qcard .ph{display:flex;justify-content:space-between;align-items:center}
.qrow{display:grid;grid-template-columns:1fr auto auto;gap:8px;align-items:center}.qrow b{font-size:13px;display:block}.qrow em{font-style:normal;font-weight:800;font-size:12px;color:#c3c2c1;font-variant-numeric:tabular-nums}.qrow small{font-weight:800;font-size:11px;color:#f6c244}
.qbar{display:block;height:6px;border-radius:3px;background:#3a3835;margin-top:4px;overflow:hidden}.qbar i{display:block;height:100%;background:#81b64c}.qrow.done b{color:#a3d160}.qrow.done em{color:#a3d160}
.wkline.lg{margin-top:6px}
.lgp{margin:0 0 8px;color:#a9a7a5;font-size:13px}.lgt{display:flex;flex-direction:column;gap:4px}.lgt div{display:grid;grid-template-columns:24px 1fr auto;gap:8px;padding:8px 10px;border-radius:8px;background:#2b2926;font-size:14px}.lgt i{font-style:normal;font-weight:800;color:#8b8987}.lgt .me{background:#3a4a2a;font-weight:800}.lgt .up i{color:#a3d160}.lgt .dn i{color:#ff8a7a}
.tiers{display:flex;flex-wrap:wrap;gap:4px;margin-top:10px}.tiers span{font-size:11px;font-weight:700;padding:2px 7px;border-radius:8px;background:#2b2926;color:#8b8987}.tiers .past{color:#c3c2c1}.tiers .cur{background:#f6c244;color:#3a2604}
.cal{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;max-width:320px}.cal b{font-size:11px;color:#8b8987;text-align:center}.cal i{aspect-ratio:1;border-radius:6px;background:#2b2926}.cal i.on{background:#e8892c}.cal i.td{outline:2px solid #fff;outline-offset:-2px}.cal i.fu{opacity:.35}
.themes{display:grid;grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:8px}.thm{display:flex;flex-direction:column;align-items:center;gap:4px;padding:8px;border:2px solid transparent;border-radius:8px;background:#2b2926;color:#c3c2c1;cursor:pointer;font:inherit}.thm span{width:44px;height:44px;border-radius:6px}.thm small{font-size:11px;text-align:center}.thm:disabled{opacity:.4;cursor:default}.thm.cur{border-color:#81b64c}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}""")
open(p,'w',encoding='utf-8').write(h); print('ok')
