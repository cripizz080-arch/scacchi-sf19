const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['iPhone 13'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.addInitScript(()=>{ window.claude={use:async n=>n==='sample'?(async(i,o)=>{const t='Spiegazione lunga del coach. '.repeat(25);o.onText?.({text:t});return {text:t};}):null}; });
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1,viewport-fit=cover"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1200);
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-review]'); await p.waitForTimeout(300); await p.click('#btn-start'); await p.waitForTimeout(300);
const tops=new Set();
for(let i=0;i<32;i++){ await p.click('#c-next'); await p.waitForTimeout(60); tops.add(Math.round((await p.locator('#board').boundingBox()).y)); }
await p.evaluate(()=>document.querySelector('.mv[data-ply="18"]').click()); await p.waitForTimeout(300);
await p.evaluate(()=>scrollTo(0,0)); await p.click('#mcoach [data-act=explain]'); await p.waitForTimeout(400);
tops.add(Math.round((await p.locator('#board').boundingBox()).y));
console.log('posizioni verticali della scacchiera:', [...tops].join(', '));
await p.screenshot({path:'jump.png'});
console.log('ERRS',errs);await b.close();})();
