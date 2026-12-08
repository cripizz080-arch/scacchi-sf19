const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await (await b.newContext({...devices['Pixel 7']})).newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack));p.on('console',m=>errs.push(m.type()+': '+m.text()));
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
console.log((await p.evaluate(()=>document.querySelector('#pbody').innerText)).slice(0,200));
await p.click('#nav [data-nav=tactics]'); await p.waitForTimeout(1500);
console.log((await p.evaluate(()=>document.querySelector('#pbody').innerText)).slice(0,200));
console.log(errs.slice(0,6)); await b.close();})();
