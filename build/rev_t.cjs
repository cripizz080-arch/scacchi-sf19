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
// sbaglio un esercizio di tema, poi forzo la scadenza del ripasso e apro la Tattica di oggi
await click('#nav [data-nav=tactics]'); await p.waitForTimeout(700);
await click('#pbody details.more summary').catch(()=>{}); await click('#pbody [data-act="tac-topic:fork"]'); await p.waitForTimeout(600);
let s=await st(); const id0=await p.evaluate(()=>window.__trainState().id||null);
await solve(true); await p.waitForTimeout(300);
const cards=await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('train')); const ks=Object.keys(t.cards||{}); for(const k of ks) t.cards[k].due=Date.now()-1000; localStorage.setItem('train',JSON.stringify(t)); return ks; });
console.log('CARTE:', cards);
await click('#nav [data-nav=tactics]'); await p.waitForTimeout(500); console.log('DA RIPASSARE:', (await page()).match(/(\d+) \| Da ripassare/)?.[1]);
await click('[data-act="tac-sess:15"]'); await p.waitForTimeout(1200);
s=await st(); console.log('PRIMO ITEM:', s?.sess, s?.state, '| bolla:', (await coach()).slice(0,80), '| HUD:', await p.evaluate(()=>document.querySelector('.sesshud span')?.innerText));
// un id finto di un esercizio rimosso viene ripulito
await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('train')); t.cards['Afinto']={id:'Afinto',due:0,reps:1,S:1}; localStorage.setItem('train',JSON.stringify(t)); });
await p.reload(); await p.waitForTimeout(1500); await click('#nav [data-nav=tactics]'); await p.waitForTimeout(900);
console.log('FINTO rimosso:', await p.evaluate(()=>!JSON.parse(localStorage.getItem('train')).cards.Afinto));
console.log('NOTA:', (await page()).match(/\d+ esercizi: puzzle reali[^|]*/)?.[0]);
console.log('ERRS', errs); await b.close();})();
