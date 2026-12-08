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
console.log('PROG threat:', await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('train')).prog)));
console.log('ERRS', errs); await b.close();})();
