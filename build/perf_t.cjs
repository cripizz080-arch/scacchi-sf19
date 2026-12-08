const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1500);
if(!process.env.NOGAME){ await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 12. Qf7+ Kd6 13. d4 exd4 14. Bf4+ Kc6 15. Nxc7 Qxf2 0-1');
await p.click('#btn-analyze'); for(let i=0;i<800;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; } }
const res={};
for(let round=0;round<3;round++) for(const k of ['home','train','tactics','maestro','games','progress','rep']){
  const ms=await p.evaluate(k=>{ const t0=performance.now(); document.querySelector(`#nav [data-nav=${k}]`).click(); return performance.now()-t0; }, k);
  await p.waitForTimeout(150); (res[k] ??= []).push(Math.round(ms)); }
console.log('TEMPI ms (3 giri):', JSON.stringify(res));
await b.close();})();
