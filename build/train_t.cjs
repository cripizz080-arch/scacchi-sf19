const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>{errs.push(e.message);console.log('PAGEERR',e.stack)});p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1500);
await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300);
console.log('HUB:', await p.evaluate(()=>[...document.querySelectorAll('.tcard')].map(c=>c.innerText.replace(/\n/g,' — ')+(c.disabled?' [off]':'')).join(' || ')));
await p.screenshot({path:'tr_hub.png'});
// puzzle: risolvi con la soluzione nota
await p.click('[data-act=train-puzzle]'); await p.waitForTimeout(1200);
const P=JSON.parse(fs.readFileSync('../app/puzzles.json'));
const info=await p.evaluate(()=>({fen:document.querySelector('#squares .sq')?.dataset.sq}));
const box=await p.locator('#board').boundingBox(); const s=box.width/8;
async function tap(sq){ const fl=await p.evaluate(()=>document.querySelector('#squares .sq').dataset.sq==='h1'); const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(box.x+(x+.5)*s,box.y+(y+.5)*s); await p.waitForTimeout(60); }
// trovo il puzzle corrente confrontando la posizione
async function current(){ return p.evaluate(()=>{ const c=[...document.querySelectorAll('#pieces .pc')].length; return c; }); }
console.log('coach:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')));
// prova una mossa sbagliata qualsiasi: tocca un pezzo e una sua casa
const legal = await p.evaluate(()=>0);
// usa la soluzione: cerca nei puzzle quello con il fen visualizzato (tramite stato esposto per test)
const fenNow = await p.evaluate(()=>{ const pcs=[...document.querySelectorAll('#pieces .pc')].length; return pcs; });
const candidates=P.filter(x=>true);
// sbaglio apposta: suggerimento -> soluzione
await p.click('#mcoach [data-act=train-solution]'); await p.waitForTimeout(3500);
console.log('dopo soluzione:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')));
console.log('stats:', await p.evaluate(()=>localStorage.getItem('train')));
await p.screenshot({path:'tr_puzzle.png'});
// sfida a tempo
await p.click('[data-act=train-hub]'); await p.click('[data-act=train-rush]'); await p.waitForTimeout(1200);
console.log('rush:', await p.evaluate(()=>document.querySelector('.tstats')?.innerText.replace(/\n/g,' ')));
// coordinate
await p.click('[data-act=train-hub]'); await p.click('[data-act=train-coords]'); await p.waitForTimeout(300);
await p.click('#mcoach [data-act=train-coords-go]'); await p.waitForTimeout(200);
for(let i=0;i<5;i++){ const t=await p.evaluate(()=>document.getElementById('bprompt').textContent); await tap(t); }
await tap('a1');
console.log('coords:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')), '| etichette nascoste:', await p.evaluate(()=>getComputedStyle(document.querySelector('.co')).display));
await p.screenshot({path:'tr_coords.png'});
// finali
await p.click('[data-act=train-hub]'); await p.click('[data-act=train-ends]'); await p.waitForTimeout(200);
console.log('finali:', await p.evaluate(()=>[...document.querySelectorAll('.end-row')].map(r=>r.innerText.replace(/\n/g,' ')).join(' | ')));
await p.click('[data-act="train-end:kq"]');
for(let i=0;i<40;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) break; }
console.log('finale KQ:', await p.evaluate(()=>document.querySelector('.playhead')?.innerText.replace(/\n/g,' / ')), '|', await p.evaluate(()=>document.querySelector('.pstatus')?.innerText));
await p.screenshot({path:'tr_end.png'});
// torna e controlla Indietro
console.log('back:', await p.evaluate(()=>window.__back()), await p.evaluate(()=>document.querySelector('#ptitle')?.innerText));
console.log('ERRS',errs);await b.close();})();
