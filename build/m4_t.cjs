const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')||'');
const page=()=>p.evaluate(()=>document.querySelector('#pbody')?.innerText.replace(/\n+/g,' | ')||'');
const st=()=>p.evaluate(()=>window.__trainState());
const click=async sel=>{ await p.click(sel); await p.waitForTimeout(300); };
await click('#nav [data-nav=games]'); await click('[data-act=games-import]'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 12. Qf7+ Kd6 13. d4 exd4 14. Bf4+ Kc6 15. Nxc7 Qxf2 0-1');
await p.click('#btn-analyze'); for(let i=0;i<800;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; }
await click('#btn-start');
// aggiungo una posizione al laboratorio dalla revisione
await p.evaluate(()=>document.querySelector('.mv[data-ply="20"]').click()); await p.waitForTimeout(300); await click('#mcoach [data-act=lab-add]');
await click('#nav [data-nav=maestro]'); console.log('MAESTRO:', (await page()).slice(0,400));
await click('#pbody [data-act^="m-open:"]'); console.log('DETTAGLIO:', (await page()).slice(0,1600)); await p.screenshot({path:'m4_detail.png',fullPage:true});
await click('#pbody [data-act^="m-retry:"]'); console.log('RIPROVA:', (await coach()).slice(0,200));
await click('#nav [data-nav=maestro]'); await click('[data-act="m-tab:enc"]'); console.log('ENCICLOPEDIA:', (await page()).slice(0,600));
await click('[data-act="m-tab:lab"]'); console.log('LAB:', (await page()).slice(0,400));
await click('#pbody [data-act^="lab-start:"]'); let s=await st(); console.log('LAB 1:', (await coach()).slice(0,200));
const {Chess}=await import('../app/chess.js'); const g=new Chess(s.fen); const m=g.moves({verbose:true})[0];
await tapAt(m.from,s.flipped); await tapAt(m.to,s.flipped); if(s.moves[0]){ await tapAt(s.moves[0].slice(0,2),s.flipped); await tapAt(s.moves[0].slice(2,4),s.flipped); }
await click('#mcoach [data-act=train-think-cands]'); console.log('LAB 2:', (await coach()).slice(0,200));
await click('#mcoach [data-act=lab-nothreat]'); s=await st();
for(const u of s.moves.slice(0,3)){ await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); }
await click('#mcoach [data-act=train-think-line]'); await click('#mcoach [data-act="train-think-eval:2"]');
for(let i=0;i<80&&(await st()).state!=='solved';i++) await p.waitForTimeout(250);
console.log('LAB FINE:', await coach()); await p.screenshot({path:'m4_lab.png'});
await click('#mcoach [data-act=train-next]'); await click('[data-act="m-tab:lab"]'); console.log('LAB custom:', (await page()).includes('Aggiunta dalla revisione'));
console.log('ERRS', errs); await b.close();})();
