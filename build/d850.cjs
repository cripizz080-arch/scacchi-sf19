const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
const box=async()=>p.locator('#board').boundingBox();
const tapAt=async(sq,fl)=>{ const bx=await box(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(90); };
// 1) livello di partenza
await p.click('#nav [data-nav=train]'); await p.waitForTimeout(200);
console.log('livelli:', await p.evaluate(()=>[...document.querySelectorAll('.levels button')].map(b=>b.innerText).join(' | ')));
await p.click('[data-act="train-level:850"]'); await p.waitForTimeout(150);
console.log('profilo:', await p.evaluate(()=>document.querySelector('.prof').innerText.replace(/\n/g,' ')), '|', await p.evaluate(()=>document.querySelector('.smart p').innerText.slice(0,160)));
await p.screenshot({path:'d_hub.png'});
// 3) controllo di sicurezza in Gioca: 1.e4 e poi una mossa che regala il cavallo
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-play]'); await p.waitForTimeout(200);
console.log('toggle:', await p.evaluate(()=>document.getElementById('safety-in').checked));
await p.click('label:has(input[value=w])'); await p.click('label:has(input[value=none])'); await p.click('[data-act=play-go]');
for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) break; }
await tapAt('b1',false); await tapAt('c3',false);
for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) break; }
const hist=await p.evaluate(()=>document.getElementById('pmoves')?.innerText.replace(/\n/g,' '));
console.log('mosse:', hist);
// trova una mossa del cavallo c3 che va su una casa attaccata da un pedone
const {Chess}=await import('../app/chess.js');
const sans=hist.replace(/\d+\./g,' ').replace(/[♞︎]/g,'N').replace(/♝︎/g,'B').replace(/♛︎/g,'Q').replace(/♜︎/g,'R').replace(/♚︎/g,'K').trim().split(/\s+/);
const g=new Chess(); for(const s of sans){ try{ g.move(s); }catch{} }
const {safetyCheck}=await import('../app/src/train/safety.js');
const bad=g.moves({verbose:true}).find(m=>safetyCheck(g.fen(),m.from+m.to).some(i=>i.type==='hangs'));
if(bad){ await tapAt(bad.from,false); await tapAt(bad.to,false); await p.waitForTimeout(300);
  console.log('avviso:', await p.evaluate(()=>document.querySelector('.warnbox')?.innerText.replace(/\n/g,' / ')));
  await p.screenshot({path:'d_warn.png'});
  await p.click('.warnbox [data-w=back]'); await p.waitForTimeout(200);
  console.log('dopo Ripensaci, mosse invariate:', await p.evaluate(()=>document.getElementById('pmoves')?.innerText.replace(/\n/g,' '))===hist); }
else console.log('nessuna mossa che regala un pezzo in questa posizione');
// 4) partita del circolo
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]'); await p.click('[data-act=enter-start]'); await p.waitForTimeout(200);
for(const [a,c] of [['e2','e4'],['e7','e5'],['g1','f3'],['b8','c6'],['f1','c4'],['g8','f6']]) await tapAt(a,false), await tapAt(c,false);
await p.fill('#en-opp','Mario'); await p.selectOption('#en-res','1-0');
console.log('inserite:', await p.evaluate(()=>document.getElementById('pmoves')?.innerText.replace(/\n/g,' ')));
await p.screenshot({path:'d_enter.png'});
await p.click('[data-act=enter-go]');
for(let i=0;i<300;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>!!document.getElementById('btn-start'))) break; }
console.log('analizzata:', await p.evaluate(()=>document.querySelector('.accrow')?.innerText.replace(/\n/g,' ')));
console.log('ERRS',errs);await b.close();})();
