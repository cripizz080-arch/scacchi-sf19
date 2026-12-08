const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});

await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(1200);
await p.click('#modes [data-mode=train]'); await p.waitForTimeout(300);
console.log('HUB:', await p.evaluate(()=>document.querySelector('.smart').innerText.replace(/\n/g,' / ')), '|', await p.evaluate(()=>document.querySelector('.prof').innerText.replace(/\n/g,' ')));
await p.screenshot({path:'sm_hub.png'});
const tap=async (sq)=>{ const st=await p.evaluate(()=>window.__trainState()); const box=await p.locator('#board').boundingBox(); const s=box.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=st.flipped?7-f:f, y=st.flipped?r-1:8-r; await p.mouse.click(box.x+(x+.5)*s,box.y+(y+.5)*s); await p.waitForTimeout(80); };
async function waitState(...ok){ for(let i=0;i<200;i++){ const st=await p.evaluate(()=>window.__trainState()); if(st&&ok.includes(st.state)) return st; await p.waitForTimeout(100);} return p.evaluate(()=>window.__trainState()); }
const {Chess}=await import('../app/chess.js');
await p.click('[data-act=train-smart]');
for(let n=0;n<6;n++){
  let st=await waitState('play','memo');
  const title=await p.evaluate(()=>document.querySelector('#mcoach .ctitle')?.innerText);
  if(st.state==='memo'){ console.log(n,'MEMO:',title); st=await waitState('play'); console.log('   pezzi nascosti:', await p.evaluate(()=>document.getElementById('pieces').style.visibility)); }
  else console.log(n,'compito:',title);
  if(n===1){ // sbaglio apposta questo
    const g=new Chess(st.fen); if(st.idx===1) g.move({from:st.moves[0].slice(0,2),to:st.moves[0].slice(2,4),promotion:st.moves[0][4]});
    const w=g.moves({verbose:true}).find(m=>m.from+m.to!==st.moves[st.idx].slice(0,4)); await tap(w.from); await tap(w.to); await p.waitForTimeout(1000); st=await waitState('play');
  }
  for(let g2=0; g2<6; g2++){ st=await waitState('play','solved'); if(st.state==='solved') break; const u=st.moves[st.idx]; await tap(u.slice(0,2)); await tap(u.slice(2,4)); await p.waitForTimeout(650); }
  console.log('   esito:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')));
  await p.click('#mcoach [data-act=train-next]');
}
const tr=JSON.parse(await p.evaluate(()=>localStorage.getItem('train')));
console.log('ripassi:', Object.keys(tr.srs).length, 'recent:', tr.recent.join(''), 'temi:', JSON.stringify(tr.th), 'blindMs:', tr.blindMs);
// simulo che il ripasso sia scaduto
await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('train')); for(const k in t.srs) t.srs[k].due=Date.now()-1000; localStorage.setItem('train',JSON.stringify(t)); });
await p.click('[data-act=train-hub]'); await p.waitForTimeout(200);
console.log('HUB dopo:', await p.evaluate(()=>document.querySelector('.smart p').innerText), '|', await p.evaluate(()=>document.querySelector('.prof').innerText.replace(/\n/g,' ')));
await p.click('[data-act=train-smart]'); await waitState('play','memo');
console.log('primo compito:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')));
await p.screenshot({path:'sm_review.png'});
console.log('ERRS',errs);await b.close();})();
