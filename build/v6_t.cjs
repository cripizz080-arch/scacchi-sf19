const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1500);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); if(await p.evaluate(()=>!!document.querySelector('.promo'))) await p.click('.promo button'); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')||'');
const page=()=>p.evaluate(()=>document.querySelector('#pbody')?.innerText.replace(/\n+/g,' | ')||'');
const st=()=>p.evaluate(()=>window.__trainState());
const click=async sel=>{ await p.click(sel); await p.waitForTimeout(350); };
const has=sel=>p.evaluate(x=>!!document.querySelector(x),sel);
const solve=async(wrong)=>{ const {Chess}=await import('../app/chess.js'); let s=await st();
  if(wrong){ const g=new Chess(s.fen); const w=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[s.idx].slice(0,4)); await tapAt(w.from,s.flipped); await tapAt(w.to,s.flipped); await p.waitForTimeout(400); await click('#mcoach [data-act=train-solution]'); for(let i=0;i<30&&(await st()).state!=='solved';i++) await p.waitForTimeout(300); return; }
  for(let g2=0;g2<8;g2++){ s=await st(); if(s.state==='solved') break; if(s.state!=='play'){ await p.waitForTimeout(250); continue; } const u=s.moves[s.idx]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(650); } };
const next=async()=>{ if(await has('#mcoach [data-act="train-conf:sure"]')) await click('#mcoach [data-act="train-conf:sure"]'); else await click('#mcoach [data-act=train-next]'); };
const hero=()=>p.evaluate(()=>document.querySelector('.hero')?.innerText.replace(/\n+/g,' | ')||'NO HERO');
await p.screenshot({path:'v6_home0.png'}); console.log('HERO 0:', await hero());
await click('#nav [data-nav=tactics]'); await p.waitForTimeout(600); await click('#pbody [data-act="tac-sess:15"]'); await p.waitForTimeout(700);
let s=await st(); console.log('PRIMO:', s?.state, '| theory:', await p.evaluate(()=>document.querySelector('#mcoach .theory')?.innerText.replace(/\n+/g,' / ')||'-'));
await p.screenshot({path:'v6_first.png'});
await solve(false); await p.waitForTimeout(200); console.log('RISOLTO:', (await coach()).slice(0,90), '| flash', await has('#board.flash'));
await p.screenshot({path:'v6_solved.png'});
await next(); await p.waitForTimeout(600);
// errore: mossa sbagliata, guardo la bolla prima della soluzione
s=await st(); if(!s.task){ const {Chess}=await import('../app/chess.js'); const g=new Chess(s.fen); const w=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[s.idx].slice(0,4)); await tapAt(w.from,s.flipped); await tapAt(w.to,s.flipped); await p.waitForTimeout(1500);
  console.log('SBAGLIATO:', (await coach()).slice(0,400)); await p.screenshot({path:'v6_wrong.png'}); await click('#mcoach [data-act=train-solution]'); for(let i=0;i<30&&(await st()).state!=='solved';i++) await p.waitForTimeout(300); await next(); }
for(let k=0;k<3;k++){ await p.waitForTimeout(600); s=await st(); if(!s||s.task) break; await solve(false); await next(); }
console.log('HUD:', await p.evaluate(()=>document.querySelector('.sesshud b')?.innerText));
await click('[data-act=train-sess-end]').catch(()=>{}); await p.waitForTimeout(500);
await click('#nav [data-nav=home]'); console.log('HERO 1:', await hero()); await p.screenshot({path:'v6_home1.png',fullPage:true});
await click('#nav [data-nav=tactics]'); await p.waitForTimeout(600); console.log('TEMI:', (await page()).match(/TEMI[^]{0,400}/)?.[0]); await p.screenshot({path:'v6_tactics.png',fullPage:true});
const t=await p.evaluate(()=>JSON.parse(localStorage.getItem('train'))); console.log('DATI xp', t.xp, JSON.stringify(t.xpDay), 'tacDay', t.tacDay);
console.log('ERRS', errs); await b.close();})();
