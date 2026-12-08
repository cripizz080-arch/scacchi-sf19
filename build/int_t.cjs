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
const N=+(process.env.N||60);
await click('#nav [data-nav=home]'); await p.screenshot({path:'int_home.png'}); console.log('HOME:', (await page()).slice(0,260));
await click('.hero .cta'); await p.waitForTimeout(800);
const {Chess}=await import('../app/chess.js'); const log=[]; let fails=0, retriesSeen=0, autoAdv=0; const failFens=[]; const t0=Date.now(); const trans=[];
for(let k=0;k<N;k++){
  let s=await st(); if(!s){ console.log('NESSUNO STATO a', k); break; }
  for(let w=0; s.state!=='play' && w<20; w++){ await p.waitForTimeout(150); s=await st(); }
  const fen0=s.fen, strip=await p.evaluate(()=>document.querySelector('#mcoach .intstrip')?.innerText.replace(/\s+/g,' ')||'NO STRIP');
  if(/sbagliato poco fa/.test(await coach())){ retriesSeen++; }
  if(k%4===2){ // errore voluto
    const g=new Chess(s.fen); const w=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[s.idx].slice(0,4)&&!g.moves({verbose:true}).filter(x=>x.san.includes('#')).some(x=>x.from+x.to===m.from+m.to));
    await tapAt(w.from,s.flipped); await tapAt(w.to,s.flipped); await p.waitForTimeout(300);
    if((await st()).state==='solved'){ log.push('alt-ok'); await click('#mcoach [data-act=train-next]'); continue; }
    await click('#mcoach [data-act=train-solution]'); for(let i=0;i<30&&(await st()).state!=='solved';i++) await p.waitForTimeout(200);
    fails++; failFens.push(fen0); await click('#mcoach [data-act=train-next]');
  } else {
    for(let g2=0;g2<8;g2++){ s=await st(); if(s.state==='solved'||s.fen!==fen0) break; if(s.state!=='play'){ await p.waitForTimeout(200); continue; } const u=s.moves[s.idx]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(450); }
    const ts=Date.now(); let ok=false; for(let i=0;i<30;i++){ const s2=await st(); if(s2&&s2.fen!==fen0&&s2.state==='play'){ ok=true; break; } await p.waitForTimeout(100); }
    if(ok){ autoAdv++; trans.push(Date.now()-ts); } else { log.push('no-auto@'+k+':'+(await coach()).slice(0,60)); await click('#mcoach [data-act=train-next]').catch(()=>{}); }
  }
  if(k===5||k===N-1) console.log('STRIP', k, strip);
  if(k===3) await p.screenshot({path:'int_play.png'});
}
console.log('FATTI', N, 'errori voluti', fails, 'ritorni visti', retriesSeen, 'avanti automatici', autoAdv, 'attesa media avanti ms', Math.round(trans.reduce((a,b)=>a+b,0)/Math.max(1,trans.length)), 'tempo tot s', Math.round((Date.now()-t0)/1000));
console.log('LOG', log.slice(0,8));
const t=await p.evaluate(()=>{ const r=localStorage.getItem('train'); const j=JSON.parse(r); return {keys:Object.fromEntries(Object.entries(j).map(([k,v])=>[k,JSON.stringify(v).length]).sort((a,b)=>b[1]-a[1]).slice(0,8)), kb:Math.round(r.length/1024), intDay:j.intDay, intBest:j.intBest, seen:j.seen.length, cards:Object.keys(j.cards||{}).length, xp:j.xp}; });
console.log('DATI', JSON.stringify(t));
await click('#mcoach [data-act=int-end]'); await p.waitForTimeout(700); console.log('RIEPILOGO:', (await page()).match(/Serie finita:[^|]*/)?.[0]); await p.screenshot({path:'int_tactics.png'});
await click('#nav [data-nav=home]'); console.log('HOME2:', (await page()).slice(0,300));
console.log('ERRS', errs); await b.close();})();
