const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:850,levelSet:true})); });
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(90); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | '));
const st=()=>p.evaluate(()=>window.__trainState());
const fl=()=>p.evaluate(()=>document.querySelector('#squares .sq').dataset.sq==='h1');
await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300);
console.log('PALESTRA:', await p.evaluate(()=>document.querySelector('.skills').innerText.replace(/\n/g,' ')));
// 1) cosa minaccia
await p.click('[data-act="train-skill:threat"]'); await p.waitForTimeout(1200);
console.log('MINACCIA 1:', await coach());
const th=JSON.parse(fs.readFileSync('../app/threats.json'));
// trova l'esercizio corrente confrontando la posizione realFen: uso la soluzione accettata dall'item che combacia con la scacchiera
const cur=await p.evaluate(()=>window.__trainState()); const it=th.find(x=>x.fen===cur.fen);
await tapAt(it.threat.slice(0,2),await fl()); await tapAt(it.threat.slice(2,4),await fl()); await p.waitForTimeout(300);
console.log('MINACCIA 2:', await coach()); await p.waitForTimeout(1200);
console.log('MINACCIA 3:', await coach());
await tapAt(it.moves[0].slice(0,2),await fl()); await tapAt(it.moves[0].slice(2,4),await fl()); await p.waitForTimeout(500);
console.log('MINACCIA 4:', await coach());
await p.screenshot({path:'s_threat.png'});
// 2) scambi
await p.click('[data-act=train-hub]'); await p.click('[data-act="train-skill:exchange"]'); await p.waitForTimeout(500);
console.log('SCAMBIO 1:', await coach());
await p.screenshot({path:'s_exch.png'});
await p.click('#mcoach [data-act="train-ans:win"]'); await p.waitForTimeout(200);
console.log('SCAMBIO 2:', await coach());
// 3) occhio di falco: segno tutto giusto leggendo la risposta
await p.click('[data-act=train-hub]'); await p.click('[data-act="train-skill:hawk"]'); await p.waitForTimeout(500);
console.log('FALCO 1:', await coach());
const {hangingAll}=await import('../app/src/train/skills.js');
const fenH=(await st()).fen; for(const s of hangingAll(fenH)) await tapAt(s,await fl());
await p.click('#mcoach [data-act=train-hawk-done]'); await p.waitForTimeout(200);
console.log('FALCO 2:', await coach());
await p.screenshot({path:'s_hawk.png'});
// 4) calcolo a mente
await p.click('[data-act=train-hub]'); await p.click('[data-act="train-skill:calc"]'); await p.waitForTimeout(500);
console.log('CALCOLO 1:', await coach(), '| pezzi visibili:', await p.evaluate(()=>document.getElementById('pieces').style.visibility!=='hidden'));
await p.screenshot({path:'s_calc1.png'});
for(let i=0;i<150;i++){ const s=await st(); if(s.state==='play') break; await p.waitForTimeout(100); }
console.log('CALCOLO 2:', await coach(), '| pezzi nascosti:', await p.evaluate(()=>document.getElementById('pieces').style.visibility==='hidden'));
const s2=await st(); await tapAt(s2.moves[0].slice(0,2),s2.flipped); await tapAt(s2.moves[0].slice(2,4),s2.flipped); await p.waitForTimeout(400);
console.log('CALCOLO 3:', await coach());
// 5) lezione
await p.click('[data-act=train-hub]'); await p.click('[data-act=train-lessons]'); await p.waitForTimeout(200);
await p.click('[data-act="train-lesson:fork"]'); await p.waitForTimeout(300);
console.log('LEZIONE 1:', await coach());
await tapAt('b5',false); await tapAt('c7',false); await p.waitForTimeout(400);
console.log('LEZIONE 2:', await coach());
// 6) conversione
await p.click('#mcoach [data-act=train-hub]').catch(()=>{}); await p.click('[data-act=train-hub]').catch(()=>{});
await p.click('[data-act="train-skill:convert"]'); for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>/Tocca a te/.test(document.querySelector('.pstatus')?.innerText||''))) break; }
console.log('CONVERTI:', await p.evaluate(()=>document.querySelector('.playhead')?.innerText.replace(/\n/g,' / ')), '|', await p.evaluate(()=>document.querySelector('.pstatus')?.innerText));
console.log('STATS:', await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('train')).skills)));
console.log('ERRS',errs);await b.close();})();
