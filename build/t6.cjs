const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(800);
await p.click('#btn-new');
await p.fill('#pgn-in','1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 12. Nxc7+ Kd7 13. Qf7+ Qe7 14. Nxa8 Qxf7 15. Bxf7 Bd6 16. d3 Rf8 17. Bc4 Kc6 18. b4 b5 19. Bd5+ Kxd5 0-1');
await p.click('label:has(input[value=fast])'); await p.click('#btn-analyze');
for(let i=0;i<400;i++){await p.waitForTimeout(300);if(await p.evaluate(()=>!document.querySelector('.prog')))break;}
await p.click('#btn-start');
const n=await p.evaluate(()=>document.querySelectorAll('.mv').length);
for(let k=1;k<=n;k++){ await p.evaluate(k=>document.querySelector(`.mv[data-ply="${k}"]`)?.click(),k); const d=await p.evaluate(()=>document.querySelector('.cdesc')?.innerText||''); const t=await p.evaluate(()=>document.querySelector('.ctitle .t')?.innerText); if(d&&!/teoria/.test(t)) console.log(k,t,'->',d); }
await p.click('#btn-new'); await p.waitForTimeout(300);
console.log('lib:', await p.evaluate(()=>[...document.querySelectorAll('.libi b')].map(b=>b.innerText).join(' | ')));
console.log('ERRS',errs);await b.close();})();
