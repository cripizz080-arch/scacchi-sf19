const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});

await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:850,levelSet:true})); });
await p.goto('http://localhost:8766/index.html'); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(90); };
const st=()=>p.evaluate(()=>window.__trainState());
await p.click('#modes [data-mode=train]'); await p.waitForTimeout(300); await p.click('[data-act=train-smart]');
const seq=[];
for(let n=0;n<14;n++){
  let s; for(let i=0;i<100;i++){ s=await st(); if(s&&['play','memo','guess','choice','tap'].includes(s.state)) break; if(await p.evaluate(()=>!!document.querySelector('.pstatus'))) break; await p.waitForTimeout(100); }
  if(await p.evaluate(()=>!!document.querySelector('.pstatus'))){ seq.push('CONVERSIONE'); break; }
  const title=await p.evaluate(()=>document.querySelector('#mcoach .ctitle')?.innerText);
  seq.push((s.lesson?'LEZIONE '+s.lesson:s.task?('ABILITÀ '+s.task):s.smart)+' → '+title); console.log(seq[seq.length-1]);
  if(s.task==='exchange'){ await p.click(`#mcoach [data-act="train-ans:${s.answer}"]`); }
  else if(s.task==='hawk'){ for(const q of s.answer) await tapAt(q,s.flipped); await p.click('#mcoach [data-act=train-hawk-done]'); }
  else {
    for(let k=0;k<60;k++){ s=await st(); if(s.state==="solved") break;
      if(s.state==='memo'||s.state==='wait'||s.state==='guessed'||s.state==='wrong'){ await p.waitForTimeout(300); continue; }
      const u = s.state==='guess' ? s.threat : s.moves[s.idx]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(700); }
  }
  await p.waitForTimeout(300);
  if(!(await p.evaluate(()=>!!document.querySelector('#mcoach [data-act=train-next]')))){ console.log('BLOCCATO:', JSON.stringify(await st()), await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | '))); break; }
  await p.click('#mcoach [data-act=train-next]');
}

const tr=JSON.parse(await p.evaluate(()=>localStorage.getItem('train')));
console.log('lezioni:', Object.keys(tr.lessons||{}).join(','), '| abilità:', JSON.stringify(tr.skills), '| oggi:', JSON.stringify(Object.values(tr.days||{})));
console.log('ERRS',errs);await b.close();})();
