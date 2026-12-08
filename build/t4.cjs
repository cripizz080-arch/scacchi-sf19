const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1280,height:860}});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(800);
console.log('cores', await p.evaluate(()=>navigator.hardwareConcurrency));
for(const dep of ['std','fast']){
await p.click('#btn-new');
console.log('default engine', await p.evaluate(()=>document.querySelector('input[name=eng]:checked').value));
await p.fill('#pgn-in','1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0');
await p.click(`label:has(input[value=${dep}])`);
const t0=Date.now(); await p.click('#btn-analyze'); let last='';
for(let i=0;i<400;i++){await p.waitForTimeout(250);const t=await p.evaluate(()=>document.querySelector('.prog')?.innerText||'DONE');if(t==='DONE')break;last=t;}
console.log(dep,'secs',(Date.now()-t0)/1000, '|', await p.evaluate(()=>document.querySelector('.chip')?.innerText));
console.log(await p.evaluate(()=>document.querySelector('.ctab').innerText.replace(/\n/g,' ')));
}
console.log('ERRS',errs);await b.close();})();
