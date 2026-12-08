const {chromium,devices}=require('playwright');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto('http://localhost:8766/index.html');await p.waitForTimeout(1500);
await p.screenshot({path:'apk1.png'});
await p.click('#btn-new'); console.log('motori offerti:', await p.evaluate(()=>[...document.querySelectorAll('input[name=eng]')].map(i=>i.value).join(',')));
console.log('back nuova->rev:', await p.evaluate(()=>window.__back()), await p.evaluate(()=>!!document.getElementById('btn-start')));
await p.click('#btn-play'); await p.click('label:has(input[value=none])'); await p.click('[data-act=play-go]');
for(let i=0;i<60;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>/Tocca a te|Stockfish/.test(document.querySelector('.pstatus')?.innerText||''))&&await p.evaluate(()=>document.querySelector('.pstatus').innerText==='Tocca a te')) break; }
const box=await p.locator('#board').boundingBox(); const s=box.width/8;
const flipped=await p.evaluate(()=>document.querySelector('#squares .sq').dataset.sq==='h1');
const at=sq=>{let f="abcdefgh".indexOf(sq[0]),r=+sq[1];let x=flipped?7-f:f,y=flipped?r-1:8-r;return {x:box.x+(x+.5)*s,y:box.y+(y+.5)*s};};
const me=flipped?'b':'w'; const mv=me==='w'?[['e2','e4'],['d2','d4']]:[['e7','e5'],['d7','d6']];
for(const [a,c] of mv){ for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) break; }
  await p.mouse.click(at(a).x,at(a).y); await p.waitForTimeout(80); await p.mouse.click(at(c).x,at(c).y); await p.waitForTimeout(200); }
await p.waitForTimeout(2500);
console.log('colore:',me,'mosse:', await p.evaluate(()=>document.getElementById('pmoves')?.innerText.replace(/\n/g,' ')));
console.log('back in partita (resta):', await p.evaluate(()=>window.__back()), await p.evaluate(()=>!!document.querySelector('.pstatus')));
await p.click('[data-act=play-undo]'); await p.waitForTimeout(1500);
console.log('dopo annulla:', await p.evaluate(()=>document.getElementById('pmoves')?.innerText.replace(/\n/g,' ')));
await p.screenshot({path:'apk2.png'});
console.log('ERRS',errs);await b.close();})();
