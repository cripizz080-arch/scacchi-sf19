const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:850,levelSet:true})); });
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(90); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | '));
const st=()=>p.evaluate(()=>window.__trainState());
const pieces=()=>p.evaluate(()=>document.querySelectorAll('#pieces .pc').length);
const hub=async()=>{ await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300); };
const enter=async(ucis,fl)=>{ for(const u of ucis){ await tapAt(u.slice(0,2),fl); await tapAt(u.slice(2,4),fl); const pr=p.locator('.promo button').first(); if(await pr.count()) await pr.click(); await p.waitForTimeout(120); } };
await hub();
console.log('HUB:', await p.evaluate(()=>[...document.querySelectorAll('.subh')].map(x=>x.innerText).join(' | ')));
// 1) calcola fino in fondo: soluzione giusta
await p.click('[data-act="train-skill:line"]'); await p.waitForTimeout(400);
let s=await st(); console.log('LINEA 1:', await coach());
const fen0=s.fen, before=await p.evaluate(()=>[...document.querySelectorAll('#pieces .pc')].map(e=>e.style.transform).join());
await enter(s.moves, s.flipped);
const after=await p.evaluate(()=>[...document.querySelectorAll('#pieces .pc')].map(e=>e.style.transform).join());
console.log('DIAGRAMMA FERMO:', before===after, 'frecce', await p.evaluate(()=>document.querySelectorAll('#arrows polygon').length), 'entered', (await st()).entered.length, '/', s.moves.length);
await p.screenshot({path:'calc1.png'});
await p.click('#mcoach [data-act=train-line-go]'); for(let i=0;i<80;i++){ await p.waitForTimeout(200); if((await st()).state==='solved') break; }
console.log('LINEA OK:', await coach());
if(await p.locator('#mcoach [data-act="train-conf:sure"]').count()){ console.log('SICUREZZA chiesta:', true); await p.click('#mcoach [data-act="train-conf:sure"]'); await p.waitForTimeout(500); } else { await p.click('#mcoach [data-act=train-line-show]'); await p.waitForTimeout(800*s.moves.length+800); }
console.log('ANIMATA:', (await st()).state, await pieces());
// 2) linea con errore: prima mossa sbagliata
if(await p.locator('#mcoach [data-act=train-next]').count()) await p.click('#mcoach [data-act=train-next]'); await p.waitForTimeout(400); s=await st();
const {Chess}=await import('../app/chess.js'); const g=new Chess(s.fen); const wrong=g.moves({verbose:true}).map(m=>m.from+m.to+(m.promotion||'')).find(u=>u!==s.moves[0]);
const g2=new Chess(s.fen); g2.move({from:wrong.slice(0,2),to:wrong.slice(2,4),promotion:wrong[4]}); const rep=g2.moves({verbose:true})[0]; 
await enter([wrong, rep.from+rep.to+(rep.promotion||'')], s.flipped);
await p.click('#mcoach [data-act=train-line-go]'); for(let i=0;i<100;i++){ await p.waitForTimeout(200); if((await st()).state==='solved') break; }
console.log('LINEA ERR:', await coach());
await p.screenshot({path:'calc2.png'});
// 3) incompleta: solo la prima mossa giusta
await p.click('#mcoach [data-act=train-next]'); await p.waitForTimeout(400); s=await st();
await enter([s.moves[0]], s.flipped); await p.click('#mcoach [data-act=train-line-go]'); for(let i=0;i<60;i++){ await p.waitForTimeout(200); if((await st()).state==='solved') break; }
console.log('LINEA CORTA:', await coach());
// 4) visualizza: 6 domande, rispondo giusto
await hub(); await p.click('[data-act="train-skill:vis"]'); await p.waitForTimeout(500);
for(let k=0;k<6;k++){ s=await st(); const q=s.q; console.log('VIS', k, q.kind, '|', (await coach()).slice(0,230));
  if(q.kind==='where') await tapAt(q.answer,false); else await p.click(`#mcoach [data-act="train-visans:${q.answer}"]`);
  await p.waitForTimeout(250); console.log('  ->', (await coach()).slice(0,90));
  if(k===0){ await p.screenshot({path:'calc3.png'}); }
  await p.click('#mcoach [data-act=train-next]'); await p.waitForTimeout(400); }
console.log('VIS LIVELLO:', await p.evaluate(()=>JSON.parse(localStorage.getItem('train')).visLvl));
// risposta sbagliata
s=await st(); if(s.q.kind==='where') await tapAt(s.q.answer==='a1'?'h8':'a1',false); else await p.click(`#mcoach [data-act="train-visans:${(s.q.answer+1)%s.q.choices.length}"]`);
await p.waitForTimeout(250); console.log('VIS ERR:', (await coach()).slice(0,120), 'liv', await p.evaluate(()=>JSON.parse(localStorage.getItem('train')).visLvl));
await p.click('#mcoach [data-act=train-vis-show]'); await p.waitForTimeout(500);
// 5) scegli la linea
await hub(); await p.click('[data-act="train-skill:pick"]'); for(let i=0;i<120;i++){ await p.waitForTimeout(250); const x=await st(); if(x&&['choice','noengine'].includes(x.state)) break; }
console.log('PICK:', await coach()); await p.screenshot({path:'calc4.png'});
s=await st(); if(s.pair){ await p.click(`#mcoach [data-act="train-lp:${s.pair.better}"]`); await p.waitForTimeout(200); console.log('PICK OK:', await coach()); }
console.log('STATS:', await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('train')).skills)));
console.log('ERRS', errs); await b.close();})();
