const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:820}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1500);
const sum=await p.evaluate(()=>document.querySelector('.ctab')?.innerText.replace(/\n/g,' | '));console.log('SUMMARY',sum);
await p.screenshot({path:process.argv[2]+'/s1.png'});
await p.click('#btn-start');for(let i=0;i<20;i++)await p.click('#c-next');await p.waitForTimeout(400);
const ml=await p.evaluate(()=>[...document.querySelectorAll('.mv')].map(b=>b.innerText+':'+b.querySelector('svg').getAttribute('aria-label')).join(' '));console.log(ml);
await p.screenshot({path:process.argv[2]+'/s2.png'});
// lite analysis
await p.click('#btn-new');await p.fill('#pgn-in','1. e4 e5 2. Qh5 Nc6 3. Bc4 Nf6 4. Qxf7#');
await p.check('input[name=eng][value=full]');await p.click('label:has(input[value=fast])');
await p.click('#btn-analyze');
for(let i=0;i<60;i++){await p.waitForTimeout(2000);const t=await p.evaluate(()=>document.querySelector('.prog')?.innerText||'DONE');if(t==='DONE')break;if(i%3==0)console.log(t.replace(/\n/g,' / '));}
console.log(await p.evaluate(()=>document.querySelector('.ctab')?.innerText.replace(/\n/g,' | ')), await p.evaluate(()=>document.querySelector('.chip')?.innerText));
await p.setViewportSize({width:400,height:850});await p.click('#btn-start');await p.click('#c-next');await p.click('#c-next');await p.click('#c-next');await p.click('#c-next');await p.waitForTimeout(400);
await p.screenshot({path:process.argv[2]+'/s3.png',fullPage:true});
console.log('ERRS',errs);await b.close();})();
