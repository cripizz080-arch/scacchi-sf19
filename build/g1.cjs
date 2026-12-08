const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1000);
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-play]'); await p.waitForTimeout(200);
await p.$eval('#elo-in',e=>{e.value='800';e.dispatchEvent(new Event('input'));e.dispatchEvent(new Event('change'));});
await p.click('label:has(input[value=w])'); await p.click('label:has(input[value=blitz])');
await p.click('[data-act=play-go]');
for(let i=0;i<40;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) break; }
const box=await p.locator('#board').boundingBox(); const s=box.width/8; const at=sq=>({x:box.x+("abcdefgh".indexOf(sq[0])+.5)*s,y:box.y+(8-+sq[1]+.5)*s});
async function mv(a,b){ await p.mouse.click(at(a).x,at(a).y); await p.waitForTimeout(80); await p.mouse.click(at(b).x,at(b).y); }
const moves=[['e2','e4'],['g1','f3'],['f1','c4'],['b1','c3'],['d2','d3']];
for(const [a,b2] of moves){
  for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText.startsWith('Tocca a te')||document.querySelector('.pstatus')?.innerText.startsWith('Sei sotto'))) break; }
  await mv(a,b2); await p.waitForTimeout(150);
}
for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText.startsWith('Tocca'))) break; }
console.log('mosse:', await p.evaluate(()=>document.getElementById('pmoves')?.innerText.replace(/\n/g,' ')));
console.log('orologi:', await p.evaluate(()=>[...document.querySelectorAll('.pclock')].map(e=>e.innerText+(e.classList.contains('on')?'*':'')).join(' ')));
await p.screenshot({path:'g1.png'});
await p.click('[data-act=play-draw]'); await p.waitForTimeout(200); console.log('patta:', await p.evaluate(()=>document.querySelector('.pstatus').innerText));
await p.click('[data-act=play-resign]'); await p.click('[data-act=play-resign]'); await p.waitForTimeout(300);
console.log('fine:', await p.evaluate(()=>document.querySelector('.gameover .card')?.innerText.replace(/\n/g,' | ')));
await p.screenshot({path:'g2.png'});
await p.click('.gameover [data-go=play-analyze]');
for(let i=0;i<300;i++){ await p.waitForTimeout(300); if(await p.evaluate(()=>!!document.getElementById('btn-start'))) break; }
console.log('revisione:', await p.evaluate(()=>document.querySelector('.accrow')?.innerText.replace(/\n/g,' ')));
console.log('orologi in revisione:', await p.evaluate(()=>[...document.querySelectorAll('.pclock')].map(e=>e.innerText).join(' ')));
console.log('ERRS',errs);await b.close();})();
