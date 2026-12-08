const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 0-1');
await p.click('#btn-analyze');
for(let i=0;i<600;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; }
await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300);
console.log('card:', await p.evaluate(()=>document.querySelector('[data-act=train-mistakes]').innerText.replace(/\n/g,' — ')));
await p.click('[data-act=train-mistakes]'); await p.waitForTimeout(400);
console.log('coach:', await p.evaluate(()=>document.querySelector('#mcoach .bubble').innerText.replace(/\n/g,' / ')));
const st=await p.evaluate(()=>window.__trainState());
const box=await p.locator('#board').boundingBox(); const s=box.width/8;
const tap=async sq=>{ const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=st.flipped?7-f:f, y=st.flipped?r-1:8-r; await p.mouse.click(box.x+(x+.5)*s,box.y+(y+.5)*s); await p.waitForTimeout(80); };
await tap(st.moves[0].slice(0,2)); await tap(st.moves[0].slice(2,4)); await p.waitForTimeout(400);
console.log('risolto:', await p.evaluate(()=>document.querySelector('#mcoach .bubble').innerText.replace(/\n/g,' / ')));
console.log('ERRS',errs);await b.close();})();
