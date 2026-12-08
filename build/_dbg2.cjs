const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:400,height:860}});
const errs=[];p.on('pageerror',e=>errs.push(e.stack));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1200);
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-review]'); await p.waitForTimeout(300);
console.log('view', await p.evaluate(()=>[document.body.className, document.getElementById('controls').hidden, getComputedStyle(document.getElementById('controls')).display, !!document.getElementById('btn-start')]));
await p.$eval('#btn-start',e=>e.click()); await p.waitForTimeout(300);
console.log('after start', await p.evaluate(()=>[document.body.className, document.getElementById('controls').hidden, getComputedStyle(document.getElementById('controls')).display, getComputedStyle(document.querySelector('.boardcol')).display]));
console.log(errs); await b.close();})();
