import re,sys
p='app/index.html'; h=open(p,encoding='utf-8').read()
def rep(a,b,cnt=1):
    global h
    n=h.count(a)
    if n!=cnt: sys.exit(f'atteso {cnt}, trovato {n}: {a[:80]!r}')
    h=h.replace(a,b)
# import
rep("intStep, intRetry, intTakeRetry, intPickTopic } from './src/train/tactics.js';",
    "intStep, intRetry, intTakeRetry, intPickTopic, comboMult, fireUpdate, fireState, chestRoll, ACHIEVEMENTS, newAchievements, weekXp, tired } from './src/train/tactics.js';")
# XP con boost e salita di livello
rep("""  const okX=P.rec.score>=1&&conf!=='guess', xp=xpFor(r.d, okX, P.hint), dk=dayKey(r.now||Date.now());
  s.xp=(s.xp||0)+xp; s.xpDay={...(s.xpDay||{}), [dk]:((s.xpDay||{})[dk]||0)+xp}; if(T) T.xpGain=xp;""",
"""  const okX=P.rec.score>=1&&conf!=='guess', xp=xpFor(r.d, okX, P.hint)*((s.boostUntil||0)>Date.now()?2:1);
  gainXp(s, xp); if(T) T.xpGain=xp;""")
rep("function flushPending(conf=null){",
"""/* ===== Motivazione: punti, livello, fuoco, programma, trofei ===== */
function gainXp(s, xp){ if(!xp) return; const dk=dayKey(Date.now()), before=levelOf(s.xp||0).lv;
  s.xp=(s.xp||0)+xp; s.xpDay=Object.fromEntries(Object.entries({...(s.xpDay||{}), [dk]:((s.xpDay||{})[dk]||0)+xp}).slice(-120));
  const after=levelOf(s.xp).lv; if(after>before) setTimeout(()=>celebrate(`Livello ${after}`, 'Sei salito di livello. Continua così.'), 500); }
const FIRE_MIN=10;
let MQ=[], MQt=null;
function notify(msg, cls){ MQ.push([msg,cls]); if(!MQt) nextNote(); }
function nextNote(){ const x=MQ.shift(); if(!x){ MQt=null; return; } const d=document.createElement('div'); d.className='toast'+(x[1]?' '+x[1]:''); d.textContent=x[0]; document.body.appendChild(d);
  MQt=setTimeout(()=>{ d.remove(); nextNote(); }, 2100); }
function motivate(){
  const s=tstats(), now=Date.now(), dk=dayKey(now), out=[]; let ch=false;
  if(s.fire?.last!==dk && (todayCount(s,now)>=FIRE_MIN || intToday(s).n>=FIRE_MIN)){ const f=fireUpdate(s.fire, dk);
    s.fire={n:f.n, last:f.last, freezes:f.freezes, best:f.best}; ch=true;
    out.push([f.used?`Lo scudo ha salvato il fuoco: ${f.n} giorni`:`🔥 Fuoco acceso: ${f.n} ${f.n===1?'giorno':'giorni di fila'}`,'fire']);
    if(f.gained) out.push(['🛡 Hai guadagnato uno scudo per il fuoco','fire']); }
  const steps=PROGRAMS[s.progLen||30], d=dayProg(s);
  if(s.progDay!==dk && steps.every(x=>(d[x.k]||0)>=x.of)){ s.progDay=dk; s.progDone=(s.progDone||0)+1; ch=true; out.push(['Programma completato: apri il forziere!','fire']); }
  const w=weekXp(s.xpDay, dk); if(!s.weekWin && w.prev>0 && w.cur>w.prev){ s.weekWin=dk; ch=true; out.push(['Hai superato i punti della settimana scorsa','fire']); }
  const na=newAchievements(s), silent=!s.ach;
  if(na.length||silent){ s.ach={...(s.ach||{})}; for(const id of na) s.ach[id]=now; ch=true;
    if(!silent) for(const id of na){ const a=ACHIEVEMENTS.find(x=>x.id===id); out.push([`🏆 Trofeo: ${a.n}`,'trophy']); } }
  if(ch) saveStats(s);
  if(out.length){ if(out.some(x=>x[1]==='trophy')) soundTone([659,784,1047]); for(const [m,c] of out) notify(m,c); }
}
function celebrate(title, sub){ document.querySelector('.celebrate')?.remove();
  const d=document.createElement('div'); d.className='celebrate'; d.setAttribute('role','status');
  d.innerHTML=`<div class="cbox"><b>${esc(title)}</b><span>${esc(sub)}</span></div>`+Array.from({length:24},(_,i)=>`<i style="left:${(i*41)%100}%;animation-delay:${(i%6)*80}ms;background:${['#81b64c','#f6c244','#ff8a7a','#7ab8f5'][i%4]}"></i>`).join('');
  d.onclick=()=>d.remove(); document.body.appendChild(d); soundTone([523,659,784,1047]); setTimeout(()=>d.remove(), 1800); }
function openChest(){ const s=tstats(), dk=dayKey(Date.now());
  if(s.chestDay===dk || !PROGRAMS[s.progLen||30].every(x=>(dayProg(s)[x.k]||0)>=x.of)) return;
  const r=chestRoll(Math.random, s.fire?.freezes||0); s.chestDay=dk; s.chestLast=r.text;
  if(r.kind==='xp') gainXp(s, r.xp);
  if(r.kind==='shield') s.fire={n:0, last:null, best:0, ...(s.fire||{}), freezes:Math.min(2,(s.fire?.freezes||0)+1)};
  if(r.kind==='boost') s.boostUntil=Date.now()+r.min*60000;
  saveStats(s); celebrate('Forziere aperto', r.text); motivate(); renderPanel(); }
function trophiesHTML(s){ const have=s.ach||{}, n=ACHIEVEMENTS.filter(a=>have[a.id]).length;
  return `<section class="cardx"><h2>Trofei <small class="h2s">${n} su ${ACHIEVEMENTS.length}</small></h2><div class="trophies">${ACHIEVEMENTS.map(a=>`<div class="tro${have[a.id]?' got':''}"><i>${have[a.id]?'🏆':'🔒'}</i><b>${esc(a.n)}</b><small>${esc(a.d)}</small></div>`).join('')}</div></section>`; }
function fireChip(s){ const f=fireState(s.fire, dayKey(Date.now())), sh=s.fire?.freezes||0, shs=sh?` <span class="shd">🛡${sh>1?'×'+sh:''}</span>`:'';
  if(f.state==='lit') return ` <span class="fire on">🔥 ${f.n}</span>${shs}`;
  if(f.state==='todo') return ` <span class="fire todo">🔥 ${f.n} · salvalo oggi</span>${shs}`;
  if(f.state==='shield') return ` <span class="fire todo">🛡 ${f.n} · lo scudo lo salva</span>`;
  return ` <span class="fire off">🔥 accendilo con ${FIRE_MIN} esercizi</span>${shs}`; }
function weekLine(s){ const w=weekXp(s.xpDay, dayKey(Date.now())), n=ACHIEVEMENTS.filter(a=>(s.ach||{})[a.id]).length, b=(s.boostUntil||0)-Date.now();
  return `<button type="button" class="wkline" data-nav-go="progress"><span>Settimana <b>${w.cur}</b> punti${w.prev?` · la scorsa ${w.prev}${w.cur>w.prev?' ▲':''}`:''}</span><span>🏆 ${n}/${ACHIEVEMENTS.length}</span></button>`
    +(b>0?`<div class="boost">Punti doppi ancora per ${Math.ceil(b/60000)} min</div>`:''); }
function flushPending(conf=null){""")
# hook dopo ogni risultato
rep("if(T?.intense) try{ intRecord(ok); }catch(e){ console.warn(e); } }",
    "if(T?.intense) try{ intRecord(ok); }catch(e){ console.warn(e); } try{ motivate(); }catch(e){ console.warn(e); } }")
rep("d[k]=(d[k]||0)+n; s.prog=Object.fromEntries(Object.entries({...(s.prog||{}), [dk]:d}).slice(-60)); saveStats(s); }",
    "d[k]=(d[k]||0)+n; s.prog=Object.fromEntries(Object.entries({...(s.prog||{}), [dk]:d}).slice(-60)); saveStats(s); try{ motivate(); }catch{} }")
# forziere nel programma
rep("""${!next?'<div class="note2">Programma completato. Domani si ricomincia: la costanza è ciò che fa crescere.</div>':''}""",
"""${!next?(s.chestDay!==dayKey(Date.now())?'<button type="button" class="chest" data-act="chest-open">🎁 Apri il forziere<small>Premio a sorpresa per il programma completato</small></button>':`<div class="note2">Programma completato. Nel forziere: <b>${esc(s.chestLast||'')}</b>. Domani un altro.</div>`):''}""")
# combo + stanchezza nell'intensivo
rep("  INT.n++; INT.xp+=T.xpGain||0;", "  INT.n++; INT.xp+=T.xpGain||0; T.combo=1;")
rep("""  if(ok){ INT.ok++; INT.run++; INT.best=Math.max(INT.best, INT.run); }
  else { INT.run=0;""",
"""  INT.hist=[...(INT.hist||[]), ok?1:0].slice(-40);
  if(ok){ INT.ok++; INT.run++; INT.best=Math.max(INT.best, INT.run); const m=comboMult(INT.run), ex=Math.round((T.xpGain||0)*(m-1)); T.combo=m; if(ex>0){ gainXp(s, ex); INT.xp+=ex; T.xpGain+=ex; } if([5,10,20].includes(INT.run)) setTimeout(()=>notify(`Combo x${m}: ${INT.run} di fila`,'fire'),200); }
  else { INT.run=0;""")
rep("""<span>serie <b>${INT.run}</b></span><span>diff <b>${INT.t}</b></span><span class="ig" title""",
    """<span>serie <b>${INT.run}</b>${comboMult(INT.run)>1?`<i class="cx">x${comboMult(INT.run)}</i>`:''}</span><span>diff <b>${INT.t}</b></span><span class="ig" title""")
rep("""    +(T.intWhy==='retry'?'<div class="intnote">L’hai sbagliato poco fa: ora trovalo.</div>'""",
    """    +(tired(INT.hist||[])?'<div class="intnote rest">Stai calando: 5 minuti di pausa rendono più di altri puzzle. Tocca Fine, alzati, poi riprendi.</div>':'')
    +(T.intWhy==='retry'?'<div class="intnote">L’hai sbagliato poco fa: ora trovalo.</div>'""")
# Home
rep("""${st?` <span class="streak">${st} ${st===1?'giorno':'giorni'} di fila</span>`:''}</b>""", """${fireChip(s)}</b>""")
rep("""      ${progCard(s)}
    </section>""", """      ${weekLine(s)}
      ${progCard(s)}
    </section>""")
# Progressi: trofei
rep("""    <section class="cardx"><h2>Le sei domande</h2>""", """    ${trophiesHTML(s)}
    <section class="cardx"><h2>Le sei domande</h2>""")
# azione
rep("  if(a.startsWith('prog-len:')){", "  if(a==='chest-open') return openChest();\n  if(a.startsWith('prog-len:')){")
# CSS
rep("@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}",
""".fire{font-size:12px;font-weight:800;padding:2px 8px;border-radius:10px;white-space:nowrap}.fire.on{background:#5a3a12;color:#ffc46b}.fire.todo{background:#4a2b1a;color:#ff9f6b;animation:firep 1.6s ease-in-out infinite}.fire.off{background:#33312e;color:#9a9896}
.shd{font-size:12px;font-weight:800;color:#9fc7f0}
@keyframes firep{50%{opacity:.6}}
.wkline{display:flex;justify-content:space-between;gap:8px;width:100%;margin:10px 0 0;padding:8px 12px;border:0;border-radius:8px;background:#2b2926;color:#c3c2c1;font:600 13px var(--font,inherit);cursor:pointer;text-align:left}.wkline b{color:#fff}
.boost{margin-top:6px;font-size:12px;font-weight:800;color:#f6c244}
.chest{display:flex;flex-direction:column;align-items:center;gap:2px;width:100%;margin-top:8px;padding:12px;border:0;border-radius:10px;background:linear-gradient(#f6c244,#d99a1e);color:#3a2604;font:800 16px var(--font,inherit);box-shadow:0 4px 0 #9c6b0c;cursor:pointer;animation:chestw 2.4s ease-in-out infinite}.chest small{font-weight:600;font-size:12px}
@keyframes chestw{0%,80%,100%{transform:none}85%{transform:rotate(-2deg)}90%{transform:rotate(2deg)}95%{transform:rotate(-1deg)}}
.cx{font-style:normal;margin-left:4px;padding:0 5px;border-radius:6px;background:#f6c244;color:#3a2604;font-weight:800;display:inline-block;animation:cxpop .35s ease-out}
@keyframes cxpop{0%{transform:scale(1.6)}100%{transform:scale(1)}}
.intnote.rest{background:#3b2f17;color:#f6d28a}
.toast.fire{background:#5a3a12;color:#ffd08a}.toast.trophy{background:#f6c244;color:#3a2604}
.trophies{display:grid;grid-template-columns:repeat(auto-fill,minmax(130px,1fr));gap:8px}
.tro{display:flex;flex-direction:column;gap:2px;padding:10px;border-radius:8px;background:#2b2926;opacity:.55}.tro.got{opacity:1;background:#3a3420}.tro i{font-style:normal;font-size:20px}.tro b{font-size:13px}.tro small{font-size:11px;color:#a9a7a5}
.celebrate{position:fixed;inset:0;z-index:80;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);overflow:hidden}
.celebrate .cbox{display:flex;flex-direction:column;align-items:center;gap:6px;padding:22px 30px;border-radius:14px;background:#262522;color:#fff;box-shadow:0 10px 40px rgba(0,0,0,.5);animation:cbin .35s ease-out}.celebrate .cbox b{font-size:30px;color:#f6c244}.celebrate .cbox span{color:#c3c2c1;font-weight:600}
.celebrate i{position:absolute;top:-12px;width:8px;height:14px;border-radius:2px;animation:conf 1.5s ease-in forwards}
@keyframes conf{to{transform:translateY(105vh) rotate(540deg)}}@keyframes cbin{0%{transform:scale(.6);opacity:0}100%{transform:none;opacity:1}}
@media (prefers-reduced-motion:reduce){*{transition:none!important;animation:none!important}}""")
open(p,'w',encoding='utf-8').write(h); print('ok')
