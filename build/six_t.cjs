const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:850,levelSet:true})); });
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(90); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | '));
const st=()=>p.evaluate(()=>window.__trainState());
const sect=()=>p.evaluate(()=>document.querySelector('#pbody .section')?.innerText.replace(/\n+/g,' | ').slice(0,700));
const hub=async()=>{ await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300); };
// partita con errori: analisi
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 0-1');
await p.click('#btn-analyze'); for(let i=0;i<600;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; }
await p.click('#btn-start');
for(const ply of [17,19,21]){ await p.evaluate(n=>document.querySelector(`.mv[data-ply="${n}"]`).click(), ply); await p.waitForTimeout(250); console.log('REV',ply,':', (await coach()).slice(0,330)); }
await p.screenshot({path:'six1.png'});
// brillante: Légal
await p.click('#btn-new'); await p.fill('#pgn-in','1. e4 e5 2. Nf3 d6 3. Bc4 Bg4 4. Nc3 g6 5. Nxe5 Bxd1 6. Bxf7+ Ke7 7. Nd5#');
await p.click('#btn-analyze'); for(let i=0;i<600;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; }
await p.click('#btn-start'); await p.evaluate(()=>document.querySelector('.mv[data-ply="9"]').click()); await p.waitForTimeout(250);
console.log('LEGAL Cxe5:', (await coach()).slice(0,260));
// hub
await hub(); console.log('HUB:', await p.evaluate(()=>[...document.querySelectorAll('.tcard b')].slice(1,4).map(b=>b.parentElement.innerText.replace(/\n/g,' / ')).join(' || ')));
await p.click('[data-act=train-profile]'); await p.waitForTimeout(300); console.log('PROFILO:', await sect()); await p.screenshot({path:'six2.png',fullPage:true});
// puzzle sbagliato apposta
await hub(); await p.click('[data-act=train-drills]'); await p.waitForTimeout(500);
let s=await st(); const {Chess}=await import('../app/chess.js'); const g=new Chess(s.fen); if(s.idx===1) g.move({from:s.moves[0].slice(0,2),to:s.moves[0].slice(2,4)});
const w=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[s.idx].slice(0,4)&&!m.promotion); await tapAt(w.from,s.flipped); await tapAt(w.to,s.flipped);
await p.waitForTimeout(300); console.log('SBAGLIATO subito:', await coach());
for(let i=0;i<30;i++){ await p.waitForTimeout(200); if(/risponde/.test(await coach())) break; }
console.log('SBAGLIATO motore:', await coach()); await p.screenshot({path:'six3.png'});
await p.click('#mcoach [data-act=train-retry]'); await p.waitForTimeout(200); s=await st(); console.log('dopo riprova:', s.state);
const u=s.moves[s.idx]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(400);
console.log('RISOLTO:', await coach());
// puzzle normale fino alla soluzione con "Soluzione"
await hub(); await p.click('[data-act=train-puzzle]'); await p.waitForTimeout(1200); await p.click('#mcoach [data-act=train-solution]'); for(let i=0;i<40;i++){ await p.waitForTimeout(200); if((await st()).state==='solved') break; }
console.log('SOLUZIONE:', await coach());
// settimanali
await hub(); await p.click('[data-act=train-weekly]'); await p.waitForTimeout(300); console.log('SETTIMANA:', await sect()); await p.screenshot({path:'six4.png',fullPage:true});
// torneo
await hub(); await p.click('[data-act=train-tourney]'); await p.waitForTimeout(300); console.log('TORNEO form:', await sect());
await p.click('[data-act=tour-save]'); await p.waitForTimeout(300); console.log('TORNEO:', await sect()); await p.screenshot({path:'six5.png',fullPage:true});
const first=await p.evaluate(()=>document.querySelector('[data-act^="tour-done:"]')?.dataset.act); if(first){ await p.click(`[data-act="${first}"]`); await p.waitForTimeout(150); }
console.log('FATTO:', await p.evaluate(()=>document.querySelectorAll('.chk.on').length));
await p.click('[data-act=tour-routine]'); await p.waitForTimeout(200); console.log('ROUTINE:', (await sect()).slice(0,300));
await p.click('[data-act=train-tourney]'); await p.waitForTimeout(200);
await p.click('[data-act="tour-go:train-smart"]').catch(()=>{}); await p.waitForTimeout(800); console.log('VAI ->', (await coach()||'').slice(0,80));
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-play]'); await p.waitForTimeout(300); console.log('PRESET:', await p.evaluate(()=>[...document.querySelectorAll('input[name=ptc]')].map(i=>i.value).join(',')));
console.log('ERRS', errs); await b.close();})();
