import sys
p = sys.argv[1]
s = open(p, encoding='utf-8').read()

def rep(old, new, count=1):
    global s
    n = s.count(old)
    if n != count:
        sys.exit(f'anchor count {n}!={count}: {old[:80]!r}')
    s = s.replace(old, new)

# 1. import
rep("import { TACTIC_NAMES, topicUpdate, weakness, weakTopics, tacticPlan, woodpeckerSet, cycleSummary } from './src/train/tactics.js';",
    "import { TACTIC_NAMES, TACTIC_THEORY, topicUpdate, weakness, weakTopics, tacticPlan, woodpeckerSet, cycleSummary, xpFor, levelOf, stars, missions } from './src/train/tactics.js';")

# 2. XP preview in coachRecord, XP accounting in commitRecord
rep("  T.recMs=ms;\n", "  T.recMs=ms; T.xpGain=xpFor(P.rec.d, score>=1, P.hint);\n")
rep("  if(SESS) SESS.results.push({type:P.type, score:r.score, skills:Object.keys(skillsOf(P.ex)), ms:r.ms, verify:r.verify});\n  saveStats(s); return info;",
    "  if(SESS) SESS.results.push({type:P.type, score:r.score, skills:Object.keys(skillsOf(P.ex)), ms:r.ms, verify:r.verify});\n"
    "  const okX=P.rec.score>=1&&conf!=='guess', xp=xpFor(r.d, okX, P.hint), dk=dayKey(r.now||Date.now());\n"
    "  s.xp=(s.xp||0)+xp; s.xpDay={...(s.xpDay||{}), [dk]:((s.xpDay||{})[dk]||0)+xp}; if(T) T.xpGain=xp;\n"
    "  if(SESS){ SESS.xp=(SESS.xp||0)+xp; SESS.run=okX?(SESS.run||0)+1:0; SESS.best=Math.max(SESS.best||0, SESS.run); }\n"
    "  saveStats(s); return info;")

# 3. day markers
rep("  w.cur.res.push({id:w.set[w.cur.i], ok, ms}); w.cur.i++;\n",
    "  w.cur.res.push({id:w.set[w.cur.i], ok, ms}); w.cur.i++;\n  { const dk=dayKey(Date.now()); s.wpDay={...(s.wpDay||{}), [dk]:((s.wpDay||{})[dk]||0)+1}; saveStats(s); }\n")
rep("  s.sessions=[...(s.sessions||[]), {at:S_.at, len:S_.len, n:sum.n, ok:sum.ok, rev:sum.reviews, min:Math.round((now-S_.at)/60000)}].slice(-90); saveStats(s);",
    "  s.sessions=[...(s.sessions||[]), {at:S_.at, len:S_.len, n:sum.n, ok:sum.ok, rev:sum.reviews, min:Math.round((now-S_.at)/60000)}].slice(-90);\n"
    "  if(S_.tac&&sum.n>0) s.tacDay=dayKey(now); saveStats(s);")
rep("T={sub:'sessend', sum, deltas, len:S_.len, min:Math.round((now-S_.at)/60000), tac:!!S_.tac};",
    "T={sub:'sessend', sum, deltas, len:S_.len, min:Math.round((now-S_.at)/60000), tac:!!S_.tac, xp:S_.xp||0, best:S_.best||0};")

# 4. board flash on solve
rep("    T.state='solved'; T.blindHidden=false; if(!T.failed) recordResult(!T.usedHelp); renderBoard(!dragged); renderPanel(); renderPlayers();\n",
    "    T.state='solved'; T.blindHidden=false; if(!T.failed) recordResult(!T.usedHelp); renderBoard(!dragged); renderPanel(); renderPlayers();\n"
    "    if(!T.failed&&!T.usedHelp&&T.mode!=='rush'&&!T.exam){ const bd=document.getElementById('board'); bd?.classList.remove('flash'); void bd?.offsetWidth; bd?.classList.add('flash'); }\n")

# 5. theory helpers (before tacticsHTML)
rep("function tacticsHTML(){",
    "function topicOf(p){ return (p?.topics||[]).find(t=>TACTIC_THEORY[t]); }\n"
    "function theoryCard(t, first){ const th=TACTIC_THEORY[t]; if(!th) return ''; return `<div class=\"theory\"><span class=\"kick\">${first?'Nuovo tema':'Ricorda'} · ${esc(TACTIC_NAMES[t]||t)}</span><b>${esc(th[0])}</b><small>${esc(th[1])}</small></div>`; }\n"
    "function starsHTML(n){ return `<span class=\"stars\" aria-label=\"${n} stelle su 3\">${[0,1,2].map(i=>`<i class=\"${i<n?'on':''}\">★</i>`).join('')}</span>`; }\n"
    "function xpChip(){ return T?.xpGain&&!T.usedHelp?`<span class=\"xpchip\">+${T.xpGain} punti</span>`:''; }\n"
    "function tacticsHTML(){")

# 6. wrong bubble + first attempt + solved chip
rep("    return bubble(`${icon('mistake',24)}<span class=\"t\">Non è questa</span>`, intro+body, '<button type=\"button\" class=\"cbtn g\" data-act=\"train-retry\">Riprova</button>",
    "    const tt=topicOf(T.p);\n    return bubble(`${icon('mistake',24)}<span class=\"t\">Non è questa</span>`, intro+body+(tt?theoryCard(tt,false):''), '<button type=\"button\" class=\"cbtn g\" data-act=\"train-retry\">Riprova</button>")
rep("<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>`",
    "<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>${xpChip()}`")
rep("<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>`",
    "<span class=\"t\">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>${xpChip()}`")
rep("  return bubble(`<span class=\"t\">${T.smart==='blind'?'Visualizzazione':'Tocca al '+side+': trova la mossa migliore'}</span>`, cdesc(tag)+intro, helpB);",
    "  const t1=topicOf(T.p), first=t1&&(tstats().tstat?.[t1]?.n||0)<3&&!T.noHints;\n"
    "  return bubble(`<span class=\"t\">${T.smart==='blind'?'Visualizzazione':'Tocca al '+side+': trova la mossa migliore'}</span>`, cdesc(tag)+intro+(first?theoryCard(t1,true):''), helpB);")

# 7. HUD streak and session points
rep("<b>Sessione ${LENGTHS[SESS.len]?.n.toLowerCase()} · ${SESS.i}/${SESS.plan.length}</b>",
    "<b>${SESS.tac?'Tattica':'Sessione '+(LENGTHS[SESS.len]?.n.toLowerCase()||'')} · ${SESS.i}/${SESS.plan.length}<em class=\"hudx\">${SESS.run>=2?`${SESS.run} di fila · `:''}+${SESS.xp||0} punti</em></b>")

# 8. Tactics page: stars + theory per theme
rep("return `<button type=\"button\" class=\"lrow\" data-act=\"tac-topic:${x.t}\"><span><b>${esc(TACTIC_NAMES[x.t]||x.t)}</b><small>${t?.n?`${pc}% giusti su ${t.n}${t.ms?` · ${Math.round(t.ms/1000)} s in media`:''}`:'mai provato'} · ${P_.by[x.t].length} esercizi</small></span><span class=\"go\">›</span></button>`;",
    "return `<button type=\"button\" class=\"lrow\" data-act=\"tac-topic:${x.t}\"><span><b>${esc(TACTIC_NAMES[x.t]||x.t)} ${starsHTML(stars(t))}</b><small class=\"idea\">${esc(TACTIC_THEORY[x.t]?.[0]||'')}</small><small>${t?.n?`${pc}% giusti su ${t.n}${t.ms?` · ${Math.round(t.ms/1000)} s`:''}`:'mai provato'} · ${P_.by[x.t].length} esercizi</small></span><span class=\"go\">›</span></button>`;")
rep("<small style=\"color:var(--fg-3)\">Dal più debole. Percentuale sulle ultime prove; tocca un tema per allenarlo a ripetizione.</small>",
    "<small style=\"color:var(--fg-3)\">Dal più debole. Stelle: 1 = 60% giusti, 2 = 75% su 18 prove, 3 = 85% su 30 prove in meno di 30 s.</small>")
rep("<div class=\"pg-h\"><h1>Tattica</h1><p>Solo pratica: molti esercizi alla difficoltà giusta, ripetizione di quelli sbagliati, temi deboli per primi.</p></div>",
    "<div class=\"pg-h\"><h1>Tattica</h1><p>Molti esercizi alla difficoltà giusta, gli sbagliati che tornano, i temi deboli per primi.</p></div>")

# 9. Home hero
old_start = "  return `<div class=\"pg\">\n    <div class=\"hello\">"
i = s.index(old_start, s.index("function homeHTML(){"))
j = s.index("    <section class=\"cardx\"><h2>Cosa faremo</h2>", i)
hero = """  const dk=dayKey(now), lv=levelOf(s.xp||0), xpT=(s.xpDay||{})[dk]||0;
  const dueN=Object.values(s.cards||{}).filter(c=>c.reps>0&&c.due<=now&&!c.id.startsWith('R:')).length;
  const ms_=missions({today, goal:DAILY_GOAL, tacToday:s.tacDay===dk, due:dueN, wpToday:(s.wpDay||{})[dk]||0});
  const mAct={goal:`train-sess:${s.sessLen||'media'}`, tac:'tac-sess:15', rev:'tac-sess:15', wp:wp?.set?.length?'wp-go':'wp-new:30'};
  const mDone=ms_.filter(m=>m.done).length;
  return `<div class="pg">
    <section class="hero">
      <div class="lvrow"><div class="lvbadge"><small>liv.</small>${lv.lv}</div><div class="lvinfo"><b>${esc(belt.n)}${st?` <span class="streak">${st} ${st===1?'giorno':'giorni'} di fila</span>`:''}</b><div class="xpbar"><i style="width:${Math.round(lv.into/lv.need*100)}%"></i></div><small>${lv.into}/${lv.need} punti al livello ${lv.lv+1}${xpT?` · oggi +${xpT}`:''}</small></div>${ring(today, DAILY_GOAL, `${Math.min(today,DAILY_GOAL)}/${DAILY_GOAL}`)}</div>
      <button type="button" class="cta" data-act="tac-sess:15"><span><b>Tattica di oggi</b><small>15 minuti · ripassi, temi deboli, una combinazione</small></span><span class="go">›</span></button>
      <div class="miss"><span class="kick">Missioni di oggi · ${mDone}/3</span>${ms_.map(m=>`<button type="button" class="mrow${m.done?' done':''}" data-act="${mAct[m.id]}"><i>${m.done?'✓':''}</i><span>${esc(m.n)}</span><em>${m.done?'fatto':`${m.prog}/${m.of}`}</em></button>`).join('')}</div>
    </section>
"""
s = s[:i] + hero + s[j:]
rep("    <section class=\"cardx\"><h2>Cosa faremo</h2>", "    <section class=\"cardx\"><h2>Sessione completa</h2>")

# 10. CSS
rep(".hello{display:flex;gap:14px;align-items:center}",
""".hello{display:flex;gap:14px;align-items:center}
.hero{background:linear-gradient(160deg,#2f3a24 0%,var(--panel-2) 62%);border:1px solid #3f5130;border-radius:var(--r-lg);padding:14px;display:flex;flex-direction:column;gap:12px}
.lvrow{display:flex;gap:12px;align-items:center}
.lvbadge{width:52px;height:52px;border-radius:14px;background:var(--accent);box-shadow:0 3px 0 var(--accent-d);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:22px;font-weight:800;line-height:1;flex:none}
.lvbadge small{font-size:10px;font-weight:800;text-transform:uppercase;opacity:.85}
.lvinfo{flex:1;min-width:0;display:flex;flex-direction:column;gap:5px}.lvinfo b{font-size:15px}.lvinfo small{font-size:12px;color:var(--fg-3);font-variant-numeric:tabular-nums}
.streak{font-size:12px;font-weight:800;color:#f7c631;white-space:nowrap}
.xpbar{height:8px;border-radius:4px;background:#1a1916;overflow:hidden}.xpbar i{display:block;height:100%;background:linear-gradient(90deg,var(--accent),var(--accent-h));border-radius:4px;transition:width .4s}
.cta{display:flex;align-items:center;gap:12px;text-align:left;background:var(--accent);color:#fff;border-radius:14px;padding:14px 16px;box-shadow:0 4px 0 var(--accent-d);min-height:60px}
.cta > span{flex:1}.cta b{display:block;font-size:18px}.cta small{font-size:13px;opacity:.9}.cta .go{font-size:26px;font-weight:800;flex:none}
.cta:active{transform:translateY(3px);box-shadow:0 1px 0 var(--accent-d)}
.miss{display:flex;flex-direction:column;gap:6px}
.mrow{display:flex;gap:10px;align-items:center;text-align:left;background:rgba(0,0,0,.22);border-radius:10px;padding:9px 12px;min-height:44px;font-size:14px}
.mrow > span{flex:1;min-width:0}.mrow em{font-style:normal;font-size:12.5px;font-weight:800;color:var(--fg-3);font-variant-numeric:tabular-nums}
.mrow i{width:20px;height:20px;border-radius:50%;border:2px solid #5a5750;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:800;flex:none}
.mrow.done i{background:var(--accent);border-color:var(--accent)}.mrow.done span{color:var(--fg-3);text-decoration:line-through}.mrow.done em{color:var(--accent-h)}
.stars{display:inline-flex;gap:1px;margin-left:4px;vertical-align:1px}.stars i{font-style:normal;font-size:12px;color:#4a4740}.stars i.on{color:#f7c631}
.lrow small.idea{display:block;color:var(--fg-2)}
.theory{display:flex;flex-direction:column;gap:3px;border-left:3px solid var(--amber);background:rgba(227,162,58,.08);border-radius:0 8px 8px 0;padding:8px 10px;margin-top:6px}
.theory b{font-size:14px;color:#fff;font-weight:700}.theory small{font-size:13px;color:var(--fg-2)}
.xpchip{margin-left:auto;background:#334a22;color:#cfeaa8;font-size:12.5px;font-weight:800;border-radius:999px;padding:3px 9px;animation:xppop .45s ease-out}
@keyframes xppop{0%{transform:scale(.4);opacity:0}70%{transform:scale(1.15);opacity:1}100%{transform:scale(1)}}
.hudx{font-style:normal;font-weight:800;color:var(--accent-h);margin-left:8px;font-size:12.5px}
.board.flash::after{content:"";position:absolute;inset:0;border-radius:3px;pointer-events:none;box-shadow:inset 0 0 0 4px var(--accent-h);animation:bflash .6s ease-out forwards;z-index:5}
@keyframes bflash{0%{opacity:1}100%{opacity:0}}
button,a,.lrow,.tile{touch-action:manipulation}
.lrow:active,.tile:active,.mrow:active{transform:scale(.985);background:var(--panel-3)}
@media (max-width:600px){.pg{gap:12px;padding:12px}.cardx{padding:13px;gap:8px}.tile{padding:12px;gap:6px}.grid2{gap:8px;grid-template-columns:1fr 1fr}.tile small{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}.tile b{font-size:14.5px}.pg-h h1{font-size:22px}.lrow{padding:10px 12px}}
@media (prefers-reduced-motion:reduce){.xpchip,.board.flash::after{animation:none}}""")

open(p, 'w', encoding='utf-8').write(s)
print('ok')
