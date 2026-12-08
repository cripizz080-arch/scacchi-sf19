const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1000);
const tapAt=async(sq)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; await p.mouse.click(bx.x+(f+.5)*s,bx.y+(8-r+.5)*s); await p.waitForTimeout(90); };
const {Chess}=await import('../app/chess.js'); const {safetyCheck}=await import('../app/src/train/safety.js');
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-play]'); await p.click('label:has(input[value=w])'); await p.click('label:has(input[value=none])'); await p.click('[data-act=play-go]');
const waitMe=async()=>{ for(let i=0;i<80;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>document.querySelector('.pstatus')?.innerText==='Tocca a te')) return; } };
const g=new Chess();
const readMoves=async()=>{ const t=await p.evaluate(()=>[...document.querySelectorAll('#pmoves .mv span')].map(s=>s.textContent).filter(Boolean)); return t.map(s=>s.replace('♞︎','N').replace('♝︎','B').replace('♛︎','Q').replace('♜︎','R').replace('♚︎','K')); };
for(const first of ['e2e4','d2d4']){
  await waitMe(); const sans=await readMoves(); const h=new Chess(); for(const s of sans) h.move(s);
  const bad=h.moves({verbose:true}).find(m=>safetyCheck(h.fen(),m.from+m.to).some(i=>i.type==='hangs'));
  if(bad){ await tapAt(bad.from); await tapAt(bad.to); await p.waitForTimeout(300);
    console.log('mossa',bad.san,'→ avviso:', await p.evaluate(()=>document.querySelector('.warnbox')?.innerText.replace(/\n/g,' / ')));
    await p.screenshot({path:'d_warn.png'}); await p.click('.warnbox [data-w=back]'); await p.waitForTimeout(200);
    console.log('dopo "Ripensaci" la mossa non è stata giocata:', (await readMoves()).length===sans.length); break; }
  await tapAt(first.slice(0,2)); await tapAt(first.slice(2,4));
}
console.log('ERRS',errs);await b.close();})();
