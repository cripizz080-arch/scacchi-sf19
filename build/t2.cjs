const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:860}});
const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});p.on('pageerror',e=>errs.push(e.message));
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1200);
console.log('MOVES', await p.evaluate(()=>{return null}));
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-review]'); await p.waitForTimeout(300); await p.click('#btn-start');
// vai alla mossa 9...b5 (ply 18) con "momento chiave"
for(let k=0;k<2;k++){ await p.click('[data-act=key]'); await p.waitForTimeout(150); console.log('key ->', await p.evaluate(()=>document.querySelector('.ctitle .t').innerText)); }
await p.screenshot({path:process.argv[2]+'/u1.png'});
// Riprova
await p.click('[data-act=retry]'); await p.waitForTimeout(200);
console.log('retry:', await p.evaluate(()=>document.querySelector('.ctitle .t').innerText));
// trova la mossa migliore dal suggerimento e giocala con clic-clic
const best = await p.evaluate(()=>document.querySelector('[data-act=hint]')&&1);
await p.click('[data-act=hint]');
const box=await p.locator('#board').boundingBox(); const s=box.width/8;
const sqc=(sq)=>({x:box.x+("abcdefgh".indexOf(sq[0])+.5)*s, y:box.y+(8-+sq[1]+.5)*s});
const hint=await p.evaluate(()=>[...document.querySelectorAll('#squares .sq')].find(d=>d.querySelector('.hl').style.background.includes('92, 139'))?.dataset.sq);
console.log('hint square', hint);
// gioca una mossa sbagliata via drag: prova prima una mossa qualsiasi
const legal = await p.evaluate(()=>0);
await p.mouse.click(sqc(hint).x,sqc(hint).y); await p.waitForTimeout(100);
const targets=await p.evaluate(()=>[...document.querySelectorAll('#squares .mk')].map(m=>m.parentElement.dataset.sq));
console.log('targets',targets.join(','));
const t0=targets[0]; const a=sqc(hint), c=sqc(t0);
await p.mouse.move(a.x,a.y); await p.mouse.down(); await p.mouse.move((a.x+c.x)/2,(a.y+c.y)/2,{steps:5}); await p.mouse.move(c.x,c.y,{steps:5}); await p.mouse.up();
for(let i=0;i<40;i++){ await p.waitForTimeout(1000); const t=await p.evaluate(()=>document.querySelector('.ctitle .t').innerText); if(!t.startsWith('Valuto')){console.log('verdetto:',t, '|', await p.evaluate(()=>document.querySelector('.cdesc')?.innerText));break;} }
await p.waitForTimeout(3000);
console.log('live:', await p.evaluate(()=>document.getElementById('live')?.innerText.replace(/\n/g,' / ')));
await p.screenshot({path:process.argv[2]+'/u2.png'});
// soluzione
const sol=await p.$('[data-act=solution]'); if(sol){await sol.click(); await p.waitForTimeout(2500); console.log('solution:', await p.evaluate(()=>document.querySelector('.ctitle .t').innerText+' | '+document.querySelector('.cdesc')?.innerText));}
await p.click('[data-act=exit]');
console.log('after exit:', await p.evaluate(()=>document.querySelector('.ctitle .t').innerText));
await p.click('.tab[data-tab=sum]'); await p.waitForTimeout(200);
console.log('phases:', await p.evaluate(()=>document.querySelector('.ctab.ph').innerText.replace(/\n/g,' ')));
await p.screenshot({path:process.argv[2]+'/u3.png'});
// PGN con orologi
await p.click('#btn-new');
await p.fill('#pgn-in',`[White "Anna"]\n[Black "Bruno"]\n[WhiteElo "1500"]\n[BlackElo "1480"]\n[TimeControl "180+2"]\n[Result "0-1"]\n\n1. e4 {[%clk 0:03:01.5]} e5 {[%clk 0:03:00.9]} 2. Bc4 {[%clk 0:02:58]} Nc6 {[%clk 0:02:59]} 3. Qh5 {[%clk 0:02:55]} Nf6 {[%clk 0:02:50]} 4. Qxf7+ {[%clk 0:02:40]} 0-1`);
await p.click('label:has(input[value=fast])');
await p.click('#btn-analyze');
for(let i=0;i<60;i++){await p.waitForTimeout(1500);const t=await p.evaluate(()=>document.querySelector('.prog')?.innerText||'DONE');if(t==='DONE')break;}
await p.setViewportSize({width:400,height:860});
await p.$eval('#btn-start',e=>e.click()); for(let i=0;i<5;i++) await p.click('#c-next'); await p.waitForTimeout(400);
console.log('clocks', await p.evaluate(()=>[...document.querySelectorAll('.pclock')].map(e=>e.innerText+(e.classList.contains('on')?'*':'')).join(' ')));
console.log('coach', await p.evaluate(()=>document.querySelector('.ctitle').innerText));
await p.screenshot({path:process.argv[2]+'/u4.png'});
console.log('ERRS',errs);await b.close();})();
