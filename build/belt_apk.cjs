const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});

// stato iniziale: 850, cintura bianca quasi completa, qualche giorno di storia
await p.addInitScript(()=>{ if(localStorage.getItem('seeded')) return; const d={}; const now=Date.now(); for(let i=5;i>=1;i--){ const t=new Date(now-i*864e5); d[`${t.getFullYear()}-${String(t.getMonth()+1).padStart(2,'0')}-${String(t.getDate()).padStart(2,'0')}`]={n:22,r:850+(5-i)*12}; }
  localStorage.setItem('train',JSON.stringify({rating:910,levelSet:true,played:40,th:{mate1:{ok:20,n:22},hanging:{ok:22,n:24},defend:{ok:18,n:21}},days:d})); localStorage.setItem('seeded','1'); });
await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(1200);
await p.click('#modes [data-mode=train]'); await p.waitForTimeout(300);
console.log('PERCORSO:', await p.evaluate(()=>document.querySelector('.beltcard').innerText.replace(/\n/g,' / ')));
console.log('GIORNO:', await p.evaluate(()=>document.querySelector('.daily').innerText.replace(/\n/g,' / ')));
console.log('CRESCITA:', await p.evaluate(()=>document.querySelector('.growth').innerText.replace(/\n/g,' / ')));
await p.screenshot({path:'b_hub.png',fullPage:true});
// esame
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); };
await p.click('[data-act=train-exam]');
const {Chess}=await import('../app/chess.js');
for(let n=0;n<15;n++){
  let st; for(let i=0;i<60;i++){ st=await p.evaluate(()=>window.__trainState()); if(st&&st.state==='play') break; await p.waitForTimeout(100); }
  if(n===0) console.log('esame:', await p.evaluate(()=>document.querySelector('#mcoach .bubble').innerText.replace(/\n/g,' | ')));
  if(n===3){ const g=new Chess(st.fen); const w=g.moves({verbose:true}).find(m=>m.from+m.to!==st.moves[st.idx].slice(0,4)); await tapAt(w.from,st.flipped); await tapAt(w.to,st.flipped); await p.waitForTimeout(1300); continue; }
  for(let k=0;k<4;k++){ st=await p.evaluate(()=>window.__trainState()); if(!st||st.state!=='play') break; const u=st.moves[st.idx]; await tapAt(u.slice(0,2),st.flipped); await tapAt(u.slice(2,4),st.flipped); await p.waitForTimeout(700); }
  await p.waitForTimeout(500);
}
for(let i=0;i<40;i++){ if(await p.evaluate(()=>!!document.querySelector('#mcoach [data-act=train-hub]'))) break; const st=await p.evaluate(()=>window.__trainState()); if(i%10===0) console.log('attesa, stato:', JSON.stringify(st&&{s:st.state,idx:st.idx,n:st.moves.length})); if(st&&st.state==='play'){ const u=st.moves[st.idx]; await tapAt(u.slice(0,2),st.flipped); await tapAt(u.slice(2,4),st.flipped); } await p.waitForTimeout(400); }
console.log('ESITO:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' | ')));
await p.click('#mcoach [data-act=train-hub]'); await p.waitForTimeout(300);
console.log('NUOVA CINTURA:', await p.evaluate(()=>document.querySelector('.beltcard').innerText.replace(/\n/g,' / ')));
// allenati ora sulla cintura gialla
await p.click('[data-act=train-smart]'); const titles=[];
for(let n=0;n<4;n++){ let st; for(let i=0;i<80;i++){ st=await p.evaluate(()=>window.__trainState()); if(st&&['play','memo'].includes(st.state)) break; await p.waitForTimeout(100); }
  titles.push(await p.evaluate(()=>document.querySelector('#mcoach .ctitle').innerText));
  for(let k=0;k<4;k++){ st=await p.evaluate(()=>window.__trainState()); if(st.state==='memo'){ await p.waitForTimeout(500); k--; continue; } if(st.state!=='play') break; const u=st.moves[st.idx]; await tapAt(u.slice(0,2),st.flipped); await tapAt(u.slice(2,4),st.flipped); await p.waitForTimeout(700); }
  await p.click('#mcoach [data-act=train-next]'); }
console.log('SESSIONE GIALLA:', titles.join(' | '));
// la Scala
await p.click('#modes [data-mode=play]'); await p.waitForTimeout(200);
console.log('SCALA:', await p.evaluate(()=>document.querySelector('.ladder').innerText.replace(/\n/g,' / ')));
await p.click('[data-act=play-ladder]'); for(let i=0;i<50;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>/Tocca a te|pensando/.test(document.querySelector('.pstatus')?.innerText||''))) break; }
console.log('partita scala:', await p.evaluate(()=>document.querySelector('.playhead').innerText.replace(/\n/g,' / ')));
await p.click('[data-act=play-resign]'); await p.click('[data-act=play-resign]'); await p.waitForTimeout(300);
console.log('fine scala:', await p.evaluate(()=>document.querySelector('.gameover .card')?.innerText.replace(/\n/g,' | ')));
console.log('ERRS',errs);await b.close();})();
