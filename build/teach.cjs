const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(2500); // il motore si prepara in sottofondo
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 12. Nxc7+ Kd7 13. Qf7+ Qe7 14. Nxa8 Qxf7 15. Bxf7 Bd6 16. d3 Rf8 17. Bc4 Kc6 18. b4 b5 19. Bd5+ Kxd5 0-1');
const t0=Date.now(); await p.click('#btn-analyze');
for(let i=0;i<300;i++){ await p.waitForTimeout(100); if(await p.evaluate(()=>!!document.getElementById('btn-start'))) break; }
console.log('revisione visibile dopo', (Date.now()-t0)/1000, 's |', await p.evaluate(()=>document.querySelector('.refine')?.innerText.replace(/\n/g,' ')));
console.log('LEZIONI (rapida):', await p.evaluate(()=>document.querySelector('.lessons')?.innerText.replace(/\n/g,' / ')));
for(let i=0;i<600;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!document.querySelector('.refine'))) break; }
console.log('analisi completa dopo', (Date.now()-t0)/1000, 's |', await p.evaluate(()=>document.querySelector('.chip')?.innerText));
console.log('LEZIONI:', await p.evaluate(()=>document.querySelector('.lessons')?.innerText.replace(/\n/g,' / ')));
await p.screenshot({path:'teach_sum.png'});
await p.click('#btn-start');
const n=await p.evaluate(()=>document.querySelectorAll('.mv').length);
for(let k=1;k<=n;k++){ await p.evaluate(k=>document.querySelector(`.mv[data-ply="${k}"]`)?.click(),k); await p.waitForTimeout(30);
  const t=await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' / ').replace(/ \/ (Migliore|↻ Riprova)/g,'')); console.log(k, t); }
await p.evaluate(()=>document.querySelector('.mv[data-ply="17"]').click()); await p.waitForTimeout(300); await p.evaluate(()=>scrollTo(0,0));
console.log('frecce:', await p.evaluate(()=>[...document.querySelectorAll('#arrows g')].map(g=>g.getAttribute('fill')).join(', ')));
await p.screenshot({path:'teach_move.png'});
console.log('ERRS',errs);await b.close();})();
