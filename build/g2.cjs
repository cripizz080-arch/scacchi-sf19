const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1000);
await p.click('#btn-play'); await p.waitForTimeout(300); await p.screenshot({path:'g3.png'});
await p.click('label:has(input[value=b])'); await p.click('[data-act=play-go]');
for(let i=0;i<60;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) break; }
// tocco un pezzo per vedere le mosse legali
const box=await p.locator('#board').boundingBox(); const s=box.width/8; await p.mouse.click(box.x+6.5*s, box.y+1.5*s);
await p.waitForTimeout(200); await p.screenshot({path:'g4.png'});
console.log('ERRS',errs);await b.close();})();
