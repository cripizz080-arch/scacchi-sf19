import sys
p='app/index.html'; s=open(p).read()
def rep(old,new,cnt=1):
    global s
    n=s.count(old)
    if n!=cnt: print('MISS',n,repr(old[:110])); sys.exit(1)
    s=s.replace(old,new)

# il profilo e le statistiche non contano due volte lo stesso errore (l'esercizio "minaccia" derivato)
rep("function myProfile(){ const ge=gameErrors(); return gameProfile(ge.val, ge.games); }", "function myProfile(){ const ge=gameErrors(); return gameProfile(ge.val.filter(e=>e.kind!=='gthreat'), ge.games); }")
rep("function gameMotifLog(){ const out=[]; for(const e of gameErrors().val){", "function gameMotifLog(){ const out=[]; for(const e of gameErrors().val.filter(x=>x.kind!=='gthreat')){")

# CSS
rep(".answers{display:grid;", """.lenpick{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:10px}.lenpick button{border:0;border-radius:10px;padding:12px 4px;background:#81b64c;color:#fff;font:800 15px var(--font,inherit);box-shadow:0 3px 0 #45753c;cursor:pointer}.lenpick button small{display:block;font-weight:600;font-size:12px;opacity:.9}.lenpick button.alt{background:#454240;box-shadow:0 3px 0 #2a2826}
.plan{list-style:none;margin:8px 0 0;padding:0;display:flex;flex-direction:column;gap:4px;font-size:13px;color:#c3c2c1}.plan li{display:flex;gap:6px}.plan li b{color:#fff;white-space:nowrap}
.sesshud{background:#262522;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}.sesshud .bar{height:6px;border-radius:3px;background:#3a3835;overflow:hidden}.sesshud .bar i{display:block;height:100%;background:#81b64c}.sesshud b{font-size:13px;color:#fff}.sesshud span{font-size:13px;color:#c3c2c1;line-height:1.4}
.skrow{background:#262522;border-radius:10px;padding:10px 12px;display:flex;flex-direction:column;gap:6px}.skrow .top{display:flex;justify-content:space-between;gap:8px;align-items:baseline}.skrow .top b{color:#fff;font-size:14px}.skrow .chip{font-size:11.5px;font-weight:800;border-radius:999px;padding:2px 8px;background:#3a3835;color:#c3c2c1;white-space:nowrap}.chip.acq{background:#3d5a26;color:#d7f0b8}.chip.ver{background:#2c3a4a;color:#bcd5ea}.chip.reg{background:#5a2a22;color:#ffc7bd}.chip.app{background:#4a4020;color:#f0dfa0}
.range{position:relative;height:10px;border-radius:5px;background:#1f1e1b}.range i{position:absolute;top:0;bottom:0;border-radius:5px;background:rgba(92,139,176,.55)}.range u{position:absolute;top:-3px;bottom:-3px;width:3px;border-radius:2px;background:#fff;text-decoration:none}.range s{position:absolute;top:-4px;bottom:-4px;width:2px;background:#ffa459;text-decoration:none}
.skrow small{color:#8b8987;font-size:12px;line-height:1.45}
.q5{font-weight:800;color:#fff;font-size:15px;margin-top:10px}
.reqrow{display:grid;grid-template-columns:1fr auto;gap:2px 8px;font-size:13px;color:#c3c2c1;margin-top:4px}.reqrow .range{grid-column:1/3}
.backup textarea{width:100%;min-height:90px;font:12px ui-monospace,monospace;border-radius:8px;border:1px solid #4a4744;background:#1f1e1b;color:#fff;padding:8px}
.answers{display:grid;""")

# ---- hub: Allenati ora con durata, cintura con requisiti misurati ----
old_smart_start=s.index('    <div class="smart"><h3>Allenati ora</h3>')
old_smart_end=s.index('</div>', s.index('data-act="train-smart">Inizia</button>', old_smart_start))+len('</div>')
s=s[:old_smart_start]+"""    ${(()=>{ let plan=[]; try{ plan=sessionPlan(s.sessLen||'media'); }catch(e){ console.warn(e); }
      const cnt=t=>plan.filter(x=>x.type===t).length, rev=cnt('review'), gm=cnt('game')+cnt('gthreat'), ver=plan.find(x=>x.verify);
      const sk=[...new Set(plan.filter(x=>x.skill&&!x.verify&&!['review','game','gthreat'].includes(x.type)).map(x=>SKILL_NAME[x.skill]))].slice(0,3);
      return `<div class="smart"><h3>Allenati ora</h3><p>L’allenatore sceglie per te in base al tuo profilo. Oggi:</p><ul class="plan">
        ${rev?`<li><b>${rev} ripass${rev===1?'o':'i'}</b> esercizi che stai per dimenticare</li>`:''}
        ${gm?`<li><b>${gm} dalle partite</b> posizioni in cui hai sbagliato davvero</li>`:''}
        ${sk.length?`<li><b>Punti deboli</b> ${sk.map(x=>x.toLowerCase()).join(', ')}</li>`:''}
        <li><b>Calcolo e visualizzazione</b> varianti sul diagramma fermo</li>
        ${ver?`<li><b>Verifica</b> ${SKILL_NAME[ver.skill].toLowerCase()}: sembra acquisita, controlliamo</li>`:''}</ul>
        <div class="lenpick">${Object.entries(LENGTHS).map(([k,v])=>`<button type="button" data-act="train-sess:${k}" class="${(s.sessLen||'media')===k?'':'alt'}">${v.n}<small>${v.min} minuti</small></button>`).join('')}</div>
        <button class="btn-ghost" type="button" data-act="train-progress" style="margin-top:8px;align-self:flex-start">Progressi: le 5 domande dell’allenatore ›</button></div>`; })()}"""+s[old_smart_end:]

rep("""      ${bp.need?`<div class="pbar"><i style="width:${Math.round(bp.done/bp.need*100)}%"></i></div><small style="color:var(--fg-3);font-size:12.5px">${bp.done}/${bp.need} ${bp.belt.endgames?'traguardi':bp.belt.blind?'esercizi a memoria risolti':'esercizi risolti'}${bp.ready?' · esame sbloccato':''}</small>`:''}
      ${bp.ready?`<button class="btn-main" type="button" data-act="train-exam">Esame: ${EXAM.n} esercizi, max ${EXAM.maxErr} errori, ${EXAM.sec} s l’uno</button>`:''}
      ${bp.complete?'<button class="btn-main" type="button" data-act="train-belt-up">Conquista la cintura nera</button>':''}""",
"""      ${(()=>{ const rd=beltReadiness(s.model, bp.belt.id, st0=>estimate(st0,Date.now())); if(!rd.rows.length) return '';
        const endOk = !bp.belt.endgames || bp.complete;
        return `<small style="color:var(--fg-3);font-size:12.5px">Per l’esame servono competenze misurate, non un numero di puzzle: il valore basso della stima (livello − incertezza) deve superare la soglia, con almeno 8 prove.</small>
        ${rd.rows.map(r=>{ const lo=300, hi=1700, pc=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)); return `<div class="reqrow"><span>${SKILL_NAME[r.skill]} ${r.ok?'✓':''}</span><span>${r.n<8?`${r.n}/8 prove`:`${r.low} / ${r.min}`}</span><div class="range"><i style="left:${pc(r.low)}%;width:${Math.max(2,pc(r.mu)-pc(r.low))}%"></i><s style="left:${pc(r.min)}%"></s></div></div>`; }).join('')}
        ${bp.belt.endgames?`<small style="color:var(--fg-3);font-size:12.5px">Traguardi: ${bp.done}/${bp.need} (finali base e Stockfish 1200 battuto)</small>`:''}
        <small style="color:var(--fg-3);font-size:12.5px">Preparazione: ${esc((BELT_PREP[bp.belt.id]||[]).join(' · '))}</small>
        ${rd.ready&&endOk?(bp.belt.endgames?'<button class="btn-main" type="button" data-act="train-belt-up">Conquista la cintura nera</button>':`<button class="btn-main" type="button" data-act="train-exam">Esame: ${EXAM.n} esercizi mai visti, max ${EXAM.maxErr} errori e 1 per tema</button>`):''}`; })()}
      ${recheckDue(s, Date.now())?'<button class="btn-main" type="button" data-act="train-recheck" style="background:#5c8bb0">Verifica di mantenimento (8 esercizi delle cinture già conquistate)</button>':''}""")

# esame: esercizi mai visti, temi bilanciati, un errore per tema; verifica periodica
rep("""  const set=examSet(items.map(p=>({...p, id:p.id||puzzleId(p)})), belt, new Set(s.seen));
  if(set.length<EXAM.n) return toast('Esercizi insufficienti per l’esame');
  EXAMST={set, i:0, errors:0, belt}; nextExam();""",
"""  const set=examSetFresh(items.map(p=>({...p, id:p.id||puzzleId(p)})), belt, new Set([...s.seen, ...Object.keys(s.cards||{})]));
  if(set.length<EXAM.n) return toast('Non ci sono abbastanza esercizi mai visti per un esame valido');
  EXAMST={set, i:0, errors:0, belt, results:[], maxErr:EXAM.maxErr}; nextExam();
}
async function startRecheck(){
  const s=tstats(), prev=BELTS.slice(0, beltIndex(s)).filter(b=>b.themes.length), themes=prev.flatMap(b=>b.themes);
  if(!themes.length) return toast('Nessuna cintura da riconfermare');
  const fake={themes}, items=(await allItems()).map(p=>({...p, id:p.id||puzzleId(p)}));
  const set=examSetFresh(items, fake, new Set([...s.seen, ...Object.keys(s.cards||{})])).slice(0,8);
  if(set.length<8) return toast('Non ci sono abbastanza esercizi mai visti');
  EXAMST={set, i:0, errors:0, belt:BELTS[beltIndex(s)], results:[], maxErr:1, recheck:true}; nextExam();""")
rep("  if(E_.errors>EXAM.maxErr || E_.i>=E_.set.length) return endExam();", "  if(E_.errors>(E_.maxErr??EXAM.maxErr) || E_.i>=E_.set.length) return endExam();")
rep("    if(left<=0 && T.state==='play'){ clearInterval(examTimer); E_.errors++;", "    if(left<=0 && T.state==='play'){ clearInterval(examTimer); E_.errors++; E_.results?.push({ok:false, theme:T.p.examTheme});")
rep("    if(T.exam){ EXAMST.errors++; clearInterval(examTimer);", "    if(T.exam){ EXAMST.errors++; EXAMST.results?.push({ok:false, theme:T.p.examTheme}); clearInterval(examTimer);")
rep("    if(T.exam){ clearInterval(examTimer); const myT=T; setTimeout(()=>{ if(T===myT) nextExam(); },500); }", "    if(T.exam){ EXAMST.results?.push({ok:true, theme:T.p.examTheme}); clearInterval(examTimer); const myT=T; setTimeout(()=>{ if(T===myT) nextExam(); },500); }")
rep("""  const E_=EXAMST; const r=finishExam(tstats(), E_.errors); saveStats(r.s);
  E_.done=true; E_.passed=r.passed; E_.next=BELTS[beltIndex(r.s)];""",
"""  const E_=EXAMST, ep=examPassed(E_.results||[]);
  const ok = E_.recheck ? ep.errors<=1 && E_.i>=E_.set.length : ep.passed && (E_.results||[]).length>=EXAM.n;
  if(E_.recheck){ const s=tstats(); s.exams=[...(s.exams||[]), {belt:E_.belt.id, errors:ep.errors, passed:ok, at:Date.now(), type:'recheck'}]; if(ok) s.recheckAt=Date.now(); saveStats(s); E_.passed=ok; E_.next=E_.belt; }
  else { const r=finishExam(tstats(), E_.errors, ok); saveStats(r.s); E_.passed=r.passed; E_.next=BELTS[beltIndex(r.s)]; }
  E_.done=true; E_.by=ep.by;""")
rep("  if(T.examResult){ const E_=EXAMST||{}; return E_.passed", """  if(T.examResult&&EXAMST?.recheck){ const E_=EXAMST; return E_.passed
      ? bubble(`${icon('best',24)}<span class="t">Verifica superata</span>`, cdesc(`Errori: ${E_.errors} su ${E_.set.length}. Gli schemi delle cinture precedenti sono ancora solidi: prossima verifica fra 30 giorni.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>')
      : bubble(`${icon('mistake',24)}<span class="t">Verifica non superata</span>`, cdesc(`Errori: ${E_.errors}. Qualcosa si è arrugginito: le sessioni daranno più spazio a questi temi. Riprova quando vuoi.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>'); }
  if(T.examResult){ const E_=EXAMST||{}; return E_.passed""")
rep("  if(a==='train-exam') return startExam();", "  if(a==='train-exam') return startExam();\n  if(a==='train-recheck') return startRecheck();\n  if(a==='train-progress'){ stopTrain(); T={sub:'progress'}; return enterTrain('train'); }\n  if(a==='train-backup-copy') return backupCopy();\n  if(a==='train-backup-restore') return backupRestore();")

# ---- pannello della sessione sotto la scacchiera ----
rep("  body.innerHTML=`<div class=\"section\">${isMobile()?'':trainCoach()}${extra}",
    "  const hud = SESS&&T?.sessItem ? `<div class=\"sesshud\"><b>Sessione ${LENGTHS[SESS.len]?.n.toLowerCase()} · ${SESS.i}/${SESS.plan.length}</b><div class=\"bar\"><i style=\"width:${Math.round(SESS.i/SESS.plan.length*100)}%\"></i></div><span>${esc(T.sessItem.why||'')}</span><button class=\"btn-ghost\" type=\"button\" data-act=\"train-sess-end\" style=\"align-self:flex-start\">Termina la sessione</button></div>` : '';\n  body.innerHTML=`<div class=\"section\">${hud}${isMobile()?'':trainCoach()}${extra}")

# ---- viste: fine sessione e progressi ----
rep("  if(T?.sub==='profile'){", r"""  if(T?.sub==='sessend'){
    const sm=T.sum, back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>';
    body.innerHTML=`<div class="section"><div class="playhead"><b>Sessione finita</b><span>${sm.n} esercizi in ${T.min} minuti · ${sm.ok} risolti al primo colpo</span></div>
      <div class="stat3"><div><b>${sm.n?Math.round(sm.ok/sm.n*100)+'%':'–'}</b><span>Al primo colpo</span></div><div><b>${sm.reviews.n?sm.reviews.k+'/'+sm.reviews.n:'–'}</b><span>Ripassi ricordati</span></div><div><b>${T.min}</b><span>Minuti</span></div></div>
      ${sm.reviews.n?`<div class="hint">I ripassi ricordati misurano quello che resta davvero nel tempo: è il dato più onesto sui tuoi progressi.</div>`:''}
      <div class="lbl">Competenze allenate (stima, non Elo ufficiale)</div>
      ${T.deltas.map(d=>{ const a=d.after, dv=d.before==null?null:a.mu-d.before; return `<div class="planrow"><span><b>${SKILL_NAME[d.k]}</b>${a.mu} (tra ${a.lo} e ${a.hi})${dv==null?'':` · ${dv>=0?'+':''}${dv} rispetto a inizio sessione`}</span></div>`; }).join('')||'<div class="hint">Nessun esercizio completato.</div>'}
      <div class="hint">Una sessione sposta poco la stima, ed è giusto così: conta la tendenza su settimane, non il singolo giorno.</div>
      <button class="btn-main" type="button" data-act="train-progress">Vedi i progressi</button>${back}</div>`;
    return;
  }
  if(T?.sub==='progress'){ body.innerHTML=progressHTML(s); return; }
  if(T?.sub==='profile'){""")
rep("function renderTrainHub(body){", r"""/* ---- Progressi: le cinque domande dell'allenatore ---- */
function progressHTML(s){
  const now=Date.now(), belt=BELTS[beltIndex(s)], tg=beltTargets(belt.id), cards=s.cards||{};
  const STAT_CLS={'acquisita':'acq','da verificare':'ver','in regressione':'reg','in apprendimento':'app','da valutare':''};
  const rows=SKILLS.map(k=>{ const st=s.model?.[k.id], e=estimate(st,now), stt=skillStatus(st,now); return {k, st, e, stt, gap:(tg[k.id]??1000)-e.mu}; });
  const pc=v=>Math.max(0,Math.min(100,(v-200)/(1800-200)*100));
  const skillRow=r=>{ const st=r.st||{}, acc=st.n?Math.round(st.ok/st.n*100):null, stb=stability(st), rc=reach(st);
    return `<div class="skrow"><div class="top"><b>${r.k.n}</b><span class="chip ${STAT_CLS[r.stt]||''}">${r.stt}</span></div>
      <div class="range"><i style="left:${pc(r.e.lo)}%;width:${Math.max(2,pc(r.e.hi)-pc(r.e.lo))}%"></i><s style="left:${pc(tg[r.k.id]??1000)}%" title="Obiettivo"></s><u style="left:${pc(r.e.mu)}%"></u></div>
      <small>${st.n?`Stima ${r.e.mu}, probabilmente tra ${r.e.lo} e ${r.e.hi} · obiettivo ${tg[r.k.id]??1000}`:'Nessuna prova ancora'}${st.n?` · ${st.n} prove, ${acc}% giuste`:''}${st.tMs?` · tempo medio ${Math.round(st.tMs/1000)} s`:''}${stb!=null?` · stabilità ${Math.round(stb*100)}%`:''}${rc?` · difficoltà raggiunta ${rc}`:''}${st.last?` · ultima prova ${new Date(st.last).toLocaleDateString('it-IT')}`:''}${st.lastVerify?` · verificata il ${new Date(st.lastVerify).toLocaleDateString('it-IT')} (${st.verifyOk?'superata':'non superata'})`:''}${Object.keys(st.errs||{}).length?` · errori ricorrenti: ${Object.entries(st.errs).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([m,n])=>`${(MOTIF_NAMES[m]||m).toLowerCase()} ×${n}`).join(', ')}`:''}${st.seeded?' · stima iniziale ricavata dai vecchi dati':''}</small></div>`; };
  // 1) cosa non so fare
  const weak=rows.filter(r=>r.st?.n).sort((a,b)=>b.gap-a.gap), unknown=rows.filter(r=>!r.st?.n||r.stt==='da valutare');
  // 2) perché sbaglio
  const ge=gameErrors().val.filter(e=>e.kind!=='gthreat'), causes={}; for(const e of ge) causes[e.cause]=(causes[e.cause]||0)+1;
  const ws=weeklyStats([...(s.mlog||[]),...gameMotifLog()], now);
  // 3) cosa mi serve adesso
  let plan=[]; try{ plan=sessionPlan(s.sessLen||'media').slice(0,4); }catch{}
  // 4) quando ripasso
  const cv=Object.values(cards).filter(c=>c.reps>0), dueNow=cv.filter(c=>c.due<=now).length;
  const next7=Array.from({length:7},(_,i)=>cv.filter(c=>c.due>now+i*SDAY&&c.due<=now+(i+1)*SDAY).length);
  const cons=cv.filter(c=>c.S>=21).length, learn=cv.filter(c=>c.S<4).length;
  const ret=measuredRetention(cards, 2), ret30=measuredRetention(cards, 2, now-30*SDAY);
  // 5) sono migliorato davvero?
  const hist=(s.mhist||[]).slice(-60), ex=(s.exams||[]).slice(-6).reverse(), sess=(s.sessions||[]).slice(-10);
  const chartSkill=['tactics','calculation','visualization','threats'].filter(k=>hist.some(h=>h.v[k]));
  let chart='<small>Il grafico compare dopo qualche giorno di allenamento.</small>';
  if(hist.length>=2&&chartSkill.length){ const W=300,H=90, all=hist.flatMap(h=>chartSkill.map(k=>h.v[k]?.[0]).filter(Boolean)), lo=Math.min(...all)-50, hi=Math.max(...all)+50, x=i=>i*(W/(hist.length-1)), y=v=>H-(v-lo)/(hi-lo)*H, col=['#81b64c','#5c8bb0','#ffa459','#e0503c'];
    chart=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" aria-label="Evoluzione delle competenze">${chartSkill.map((k,j)=>`<polyline fill="none" stroke="${col[j]}" stroke-width="2" vector-effect="non-scaling-stroke" points="${hist.map((h,i)=>h.v[k]?`${x(i).toFixed(1)},${y(h.v[k][0]).toFixed(1)}`:'').filter(Boolean).join(' ')}"/>`).join('')}</svg><small>${chartSkill.map((k,j)=>`<b style="color:${col[j]}">■</b> ${SKILL_NAME[k]}`).join(' · ')} · ${hist[0].day} → ${hist[hist.length-1].day}</small>`; }
  const wl=ret.n?wilsonLow(ret.k,ret.n):null;
  return `<div class="section"><div class="playhead"><b>Progressi</b><span>Le stime sono stime: livello sulla scala di difficoltà degli esercizi, con l’intervallo in cui probabilmente si trova. Non sono un Elo FIDE e non derivano dalla precisione delle partite.</span></div>
    <div class="q5">1. Che cosa non so ancora fare?</div>
    ${weak.length?`<div class="hint">Più lontane dall’obiettivo della ${belt.n.toLowerCase()}: <b>${weak.slice(0,3).map(r=>r.k.n.toLowerCase()).join(', ')}</b>.${unknown.length?` Ancora da misurare: ${unknown.slice(0,4).map(r=>r.k.n.toLowerCase()).join(', ')}${unknown.length>4?'…':''}.`:''}</div>`:'<div class="hint">Ancora nessuna prova: fai una sessione e l’allenatore comincia a misurarti.</div>'}
    ${rows.sort((a,b)=>b.gap-a.gap).map(skillRow).join('')}
    <div class="q5">2. Perché commetto questi errori?</div>
    ${ge.length?`<div class="hint">Cause probabili dei tuoi errori in partita (${ge.length}, dedotte dagli indizi della posizione, non certezze): ${Object.entries(causes).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<b>${CAUSE_NAMES[c]}</b> ×${n}`).join(', ')}.</div>`:'<div class="hint">Analizza le tue partite (con “Tu” come nome del tuo colore): ogni errore viene classificato e trasformato in esercizi.</div>'}
    ${ws.stubborn.length?`<div class="hint">Motivi che continui a sbagliare (3 settimane su 4): <b>${ws.stubborn.map(m=>MOTIF_NAMES[m].toLowerCase()).join(', ')}</b>.</div>`:''}
    <div class="q5">3. Quale esercizio mi aiuterebbe adesso?</div>
    ${plan.length?`<ul class="plan">${plan.map(x=>`<li><b>›</b>${esc(x.why)}</li>`).join('')}</ul>`:''}
    <div class="lenpick">${Object.entries(LENGTHS).map(([k,v])=>`<button type="button" data-act="train-sess:${k}" class="${(s.sessLen||'media')===k?'':'alt'}">${v.n}<small>${v.min} minuti</small></button>`).join('')}</div>
    <div class="q5">4. Quando devo ripassare?</div>
    <div class="stat3"><div><b>${dueNow}</b><span>Da ripassare oggi</span></div><div><b>${learn}</b><span>In apprendimento</span></div><div><b>${cons}</b><span>Consolidati (≥ 3 settimane)</span></div></div>
    <div class="wk">${next7.map((n,i)=>`<div>${i===0?'Domani':'+'+(i+1)+' g'}<b>${n}</b></div>`).join('')}</div>
    <div class="hint">Ogni esercizio ha la sua scadenza: si allunga quando lo risolvi bene e con sicurezza, si accorcia quando fatichi, torna fra 10 minuti quando sbagli.</div>
    <div class="q5">5. Come verifico di essere migliorato davvero?</div>
    <div class="stat3"><div><b>${ret.n?Math.round(ret.rate*100)+'%':'–'}</b><span>Ritenzione misurata${ret.n?` (${ret.k}/${ret.n})`:''}</span></div><div><b>${ret30.n?Math.round(ret30.rate*100)+'%':'–'}</b><span>Ultimi 30 giorni</span></div><div><b>${ex.filter(e=>e.passed).length}/${ex.length}</b><span>Esami e verifiche superati</span></div></div>
    ${ret.n?`<div class="hint">Ritenzione = esercizi rivisti dopo almeno 2 giorni e risolti bene al primo colpo. Con ${ret.n} prove, il valore vero è probabilmente sopra il ${Math.round(wl*100)}%.</div>`:'<div class="hint">La ritenzione si misura quando rivedi esercizi a distanza di giorni: serve qualche giorno di sessioni.</div>'}
    <div class="growth">${chart}</div>
    ${sess.length?`<div class="hint">Ultime sessioni: ${sess.map(x=>`${new Date(x.at).toLocaleDateString('it-IT',{day:'numeric',month:'numeric'})} ${x.n?Math.round(x.ok/x.n*100):0}%${x.rev?.n?` (ripassi ${x.rev.k}/${x.rev.n})`:''}`).join(' · ')}</div>`:''}
    ${ex.length?`<div class="hint">Esami: ${ex.map(e=>`${new Date(e.at).toLocaleDateString('it-IT')} ${e.type==='recheck'?'verifica':'esame'} ${e.passed?'superato':'non superato'} (${e.errors} errori)`).join(' · ')}</div>`:''}
    <div class="q5">Copia di sicurezza</div>
    <div class="backup"><div class="hint">I dati restano su questo dispositivo. Copia il backup e incollalo in un posto sicuro; per ripristinarlo incollalo qui e tocca Ripristina.</div>
      <textarea id="bk-in" placeholder="Incolla qui un backup per ripristinarlo"></textarea>
      <div class="toolrow"><button class="btn-ghost" type="button" data-act="train-backup-copy">Copia backup</button><button class="btn-ghost" type="button" data-act="train-backup-restore">Ripristina</button></div></div>
    <button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
}
function backupCopy(){
  const data=JSON.stringify({app:'scacchi-sf19', v:DATA_V, at:Date.now(), train:store.get('train'), prefs:store.get('prefs'), games:store.get('games')});
  const ta=$('bk-in'); if(ta) ta.value=data;
  (navigator.clipboard?.writeText(data)||Promise.reject()).then(()=>toast('Backup copiato negli appunti')).catch(()=>{ if(ta){ ta.select(); toast('Seleziona e copia il testo nel riquadro'); } });
}
function backupRestore(){
  const t=$('bk-in')?.value?.trim(); if(!t) return toast('Incolla prima un backup');
  let d; try{ d=JSON.parse(t); }catch{ return toast('Il testo non è un backup valido'); }
  if(d?.app!=='scacchi-sf19'||!d.train) return toast('Il testo non è un backup di questa app');
  store.set('train_backup_before_restore',{at:Date.now(), data:store.get('train')});
  store.set('train', d.train); if(d.prefs) store.set('prefs', d.prefs); if(d.games) store.set('games', d.games);
  try{ migrateTrain(); }catch{}
  MP_CACHE={key:null,val:[]}; GE_CACHE={key:null,val:[],games:0}; toast('Backup ripristinato'); renderPanel();
}
function renderTrainHub(body){""")
open(p,'w').write(s); print('ok')
