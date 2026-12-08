const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
const toasts=[]; await p.exposeFunction('__toast',t=>toasts.push(t));
await p.addInitScript(()=>{ const __o=new MutationObserver(ms=>{ for(const m of ms) for(const n of m.addedNodes) if(n.classList?.contains('toast')||n.classList?.contains('celebrate')) window.__toast((n.className)+': '+n.innerText.replace(/\n+/g,' ')); }); addEventListener('DOMContentLoaded',()=>__o.observe(document.body,{childList:true})); });
const {levelOf}=await import('../app/src/train/tactics.js');
const dk=d=>{const x=new Date(Date.now()-d*864e5);return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0');};
let xp=0; while(levelOf(xp+15).lv===levelOf(xp).lv) xp+=5; // appena sotto il livello successivo
const seed={xp, xpDay:{[dk(8)]:40}, fire:{n:6,last:dk(1),freezes:0,best:6}, intTotal:95, ach:{}, prog:{[dk(0)]:{rush:1,threat:5,conv:1}}, intDay:{[dk(0)]:{n:40,ok:34}}, progLen:30};
await p.goto('http://localhost:8765/index.html'); await p.evaluate(s=>{ localStorage.setItem('train', JSON.stringify(s)); }, seed); await p.reload(); await p.waitForTimeout(1500);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); if(await p.evaluate(()=>!!document.querySelector('.promo'))) await p.click('.promo button'); };
const st=()=>p.evaluate(()=>window.__trainState());
const click=async sel=>{ await p.click(sel); await p.waitForTimeout(350); };
const S=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('train')));
const {Chess}=await import('../app/chess.js');
const hero=()=>p.evaluate(()=>document.querySelector('.hero')?.innerText.replace(/\n+/g,' | '));
const strip=()=>p.evaluate(()=>document.querySelector('#mcoach .intstrip')?.innerText.replace(/\s+/g,' ')+' || '+(document.querySelector('#mcoach .intnote')?.innerText||''));
const solveClean=async()=>{ for(let g2=0;g2<8;g2++){ const s=await st(); if(!s||s.state==='solved') return; if(s.state!=='play'){ await p.waitForTimeout(200); continue; } const u=s.moves[s.idx]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(450); } };
const waitNew=async f0=>{ for(let i=0;i<40;i++){ const s=await st(); if(s&&s.fen!==f0&&s.state==='play') return; await p.waitForTimeout(100); } };
const wrongMove=async()=>{ const s=await st(); const g=new Chess(s.fen); const w=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[s.idx].slice(0,4)&&!m.san.includes('#')); await tapAt(w.from,s.flipped); await tapAt(w.to,s.flipped); await p.waitForTimeout(500); };
await click('#nav [data-nav=home]');
console.log('HOME 0:', await hero()); await p.screenshot({path:'mot_home0.png'});
console.log('chest btn:', await p.evaluate(()=>!!document.querySelector('[data-act=chest-open]')));
await click('[data-act=chest-open]'); await p.waitForTimeout(300); await p.screenshot({path:'mot_chest.png'});
let s=await S(); console.log('CHEST:', s.chestLast, '| chestDay ok', s.chestDay===dk(0), '| progDone', s.progDone, '| boost', !!s.boostUntil, '| freezes', s.fire?.freezes, '| xp', s.xp-xp);
await p.waitForTimeout(1900); console.log('chest btn after:', await p.evaluate(()=>!!document.querySelector('[data-act=chest-open]')), '| note:', await p.evaluate(()=>document.querySelector('.progcard .note2')?.innerText));
// intensivo: 11 giusti di fila
await click('.hero .cta'); await p.waitForTimeout(800);
const strips=[]; for(let k=0;k<11;k++){ const f0=(await st()).fen; await solveClean(); await waitNew(f0); strips.push(await strip()); }
console.log('STRIP 4/5/10:', strips[3], '##', strips[4], '##', strips[9]);
await p.screenshot({path:'mot_combo.png'});
s=await S(); console.log('FIRE:', JSON.stringify(s.fire), '| ach:', Object.keys(s.ach||{}).join(','), '| intTotal', s.intTotal, '| level', levelOf(xp).lv,'->',levelOf(s.xp).lv);
// 10 errori -> stanchezza
for(let k=0;k<10;k++){ await wrongMove(); await click('#mcoach [data-act=train-solution]').catch(()=>{}); for(let i=0;i<30&&(await st()).state!=='solved';i++) await p.waitForTimeout(150); const f0=(await st()).fen; await click('#mcoach [data-act=train-next]').catch(()=>{}); await waitNew(f0); }
console.log('TIRED:', await strip()); await p.screenshot({path:'mot_tired.png'});
await click('[data-act=int-end]'); await click('#nav [data-nav=home]'); console.log('HOME 1:', await hero());
await click('.wkline'); await p.waitForTimeout(500); console.log('TROFEI:', await p.evaluate(()=>[...document.querySelectorAll('.tro.got b')].map(x=>x.innerText).join(', ')));
await p.screenshot({path:'mot_trofei.png', fullPage:false});
// --- fase 2: riparazione del fuoco, lega, missioni, scacchiere
{ let x2=0; while(levelOf(x2).lv<6) x2+=10;
  const dn=k=>Math.round(Date.parse(k+'T12:00:00Z')/864e5), wd=(new Date().getDay()+6)%7, lastW=dk(wd+7);
  const xd={}; xd[dk(wd+7)]=900; xd[dk(wd+14)]=100; xd[dk(wd+21)]=80;
  await p.evaluate(s=>localStorage.setItem('train',JSON.stringify(s)), {xp:x2, xpDay:xd, fire:{n:9,last:dk(2),freezes:0,best:9}, ach:{}, intDay:{[dk(0)]:{n:18,ok:15}}, league:{tier:2, week:dn(lastW)}});
  toasts.length=0; await p.reload(); await p.waitForTimeout(1500); await click('#nav [data-nav=home]');
  console.log('HOME R0:', await hero()); await p.screenshot({path:'mot_home2.png'});
  await click('.hero .cta'); await p.waitForTimeout(800);
  for(let k=0;k<2;k++){ const f0=(await st()).fen; await solveClean(); await waitNew(f0); }
  const s2=await S(); console.log('REPAIR fire:', JSON.stringify(s2.fire), '| league', JSON.stringify(s2.league), '| qd', JSON.stringify(s2.qd));
  await click('[data-act=int-end]'); await click('#nav [data-nav=home]'); console.log('HOME R1:', (await hero()).slice(0,420));
  await click('.wkline.lg'); await p.waitForTimeout(500);
  console.log('PROGRESSI:', await p.evaluate(()=>[...document.querySelectorAll('#pbody .cardx')].slice(0,4).map(x=>x.innerText.replace(/\n+/g,' | ').slice(0,260)).join(' ### ')));
  await p.screenshot({path:'mot_prog2.png'});
  await click('[data-act="theme:5"]'); console.log('TEMA:', await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--sq-dark')), await p.evaluate(()=>document.querySelector('.thm.cur small')?.innerText));
  console.log('TOASTS 2:', toasts); }
console.log('TOASTS:', toasts); console.log('ERRS', errs); await b.close();})();
