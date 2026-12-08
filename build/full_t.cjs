const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(1200);
await p.click('#btn-new');
console.log('motori:', await p.evaluate(()=>[...document.querySelectorAll('.opt')].map(o=>o.innerText.replace(/\n/g,' — ')).join(' || ')));
await p.click('label.opt:has(input[value=full])'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1');
const t0=Date.now(); await p.click('#btn-analyze');
for(let i=0;i<400;i++){await p.waitForTimeout(300);if(await p.evaluate(()=>!!document.getElementById('btn-start')))break;}
console.log('secondi:',(Date.now()-t0)/1000,'|',await p.evaluate(()=>document.querySelector('.chip')?.innerText));
console.log('IDB usata:', await p.evaluate(()=>new Promise(r=>{const q=indexedDB.open('sf19',1);q.onsuccess=()=>{const d=q.result;if(!d.objectStoreNames.contains('f'))return r('no');const g=d.transaction('f').objectStore('f').count();g.onsuccess=()=>r(g.result);};q.onerror=()=>r('err');})));
console.log('ERRS',errs);await b.close();})();
