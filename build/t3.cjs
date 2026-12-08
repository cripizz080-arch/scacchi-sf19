const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:860}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1000);
await p.click('#btn-new');
await p.fill('#pgn-in','1. e4 e5 2. Nf3 Nc6 3. Bc4 Nd4 4. Nxe5 Qg5 5. Nxf7 Qxg2 6. Rf1 Qxe4+ 7. Be2 Nf3# 0-1');
await p.click('label:has(input[value=fast])');
const t0=Date.now(); await p.click('#btn-analyze'); const seen=new Set();
for(let i=0;i<200;i++){await p.waitForTimeout(500);const t=await p.evaluate(()=>document.querySelector('.prog .t')?.innerText||'DONE');if(t==='DONE')break;const k=t.split('·')[0];if(!seen.has(k)){seen.add(k);console.log(t);}}
console.log('secs',(Date.now()-t0)/1000);
console.log(await p.evaluate(()=>document.querySelector('.chip')?.innerText));
await p.click('#btn-start'); await p.click('#c-last');
console.log(await p.evaluate(()=>[...document.querySelectorAll('.mv')].map(b=>b.innerText.trim()+':'+b.querySelector('svg').getAttribute('aria-label')).join('  ')));
console.log('pm stored', await p.evaluate(()=>JSON.parse(localStorage.getItem('last')).pm.filter(Boolean).length));
console.log('ERRS',errs);await b.close();})();
