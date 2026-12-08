const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1500);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); if(await p.evaluate(()=>!!document.querySelector('.promo'))) await p.click('.promo button'); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')||'');
const page=()=>p.evaluate(()=>document.querySelector('#pbody')?.innerText.replace(/\n+/g,' | ')||'');
const st=()=>p.evaluate(()=>window.__trainState());
const click=async sel=>{ await p.click(sel); await p.waitForTimeout(350); };
const has=sel=>p.evaluate(x=>!!document.querySelector(x),sel);
const {Chess}=await import('../app/chess.js');
const prog=()=>p.evaluate(()=>document.querySelector('.progcard')?.innerText.replace(/\n+/g,' | ')||'NO PROG');
const solveClean=async()=>{ for(let g2=0;g2<8;g2++){ const s=await st(); if(!s||s.state==='solved') return; if(s.state!=='play'){ await p.waitForTimeout(200); continue; } const u=s.moves[s.idx]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(450); } };
const wrongMove=async()=>{ const s=await st(); const g=new Chess(s.fen); const mates=g.moves({verbose:true}).filter(x=>x.san.includes('#')).map(x=>x.from+x.to); const w=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[s.idx].slice(0,4)&&!mates.includes(m.from+m.to)); await tapAt(w.from,s.flipped); await tapAt(w.to,s.flipped); await p.waitForTimeout(500); };
await click('#nav [data-nav=home]'); console.log('PROG 0:', await prog()); await p.screenshot({path:'prog_home.png'});
// 1) Sfida a tempo: 2 risolti poi 3 errori -> finisce
await click('.pstep[data-act="train-rush"]'); await p.waitForTimeout(700);
const rid=[]; for(let k=0;k<2;k++){ const s=await st(); rid.push(s.fen.split(' ')[0].slice(0,12)); await solveClean(); await p.waitForTimeout(700); }
for(let k=0;k<3;k++){ await p.waitForTimeout(400); const s=await st(); if(!s||s.state!=='play') { await p.waitForTimeout(600); } await wrongMove(); await p.waitForTimeout(900); }
console.log('RUSH:', (await coach()).slice(0,100));
// 2) Sopravvivenza: 3 giusti, poi un errore
await click('#nav [data-nav=home]'); await click('#nav [data-nav=tactics]'); await p.waitForTimeout(600);
await click('[data-act="streak-start"]'); await p.waitForTimeout(700); console.log('STREAK strip:', await p.evaluate(()=>document.querySelector('#mcoach .intstrip')?.innerText.replace(/\s+/g,' ')));
const diffs=[]; for(let k=0;k<3;k++){ const f0=(await st()).fen; diffs.push(await p.evaluate(()=>document.querySelector('#mcoach .intstrip')?.innerText.match(/diff (\d+)/)?.[1])); await solveClean(); for(let i=0;i<30;i++){ const s=await st(); if(s&&s.fen!==f0&&s.state==='play') break; await p.waitForTimeout(100); } }
await wrongMove(); console.log('STREAK errore:', (await coach()).slice(0,160)); await click('#mcoach [data-act=train-solution]'); for(let i=0;i<30&&(await st()).state!=='solved';i++) await p.waitForTimeout(200);
await click('#mcoach [data-act=train-next]'); await p.waitForTimeout(700);
console.log('STREAK diff:', diffs.join('→'), '| fine:', (await page()).match(/Sopravvivenza finita:[^|]*/)?.[0]);
// 3) Controllo minacce: una posizione
await click('#nav [data-nav=home]'); await click('.pstep[data-act="train-skill:threat"]'); await p.waitForTimeout(900);
const th=await st(); console.log('MINACCIA task:', th?.task, th?.state); 
await click('#mcoach [data-act=train-solution]').catch(()=>{}); await p.waitForTimeout(800);
// 4) Converti il vantaggio: parte una partita
await click('#nav [data-nav=home]'); await click('.pstep[data-act="train-skill:convert"]'); await p.waitForTimeout(1500);
console.log('CONVERTI:', await p.evaluate(()=>document.querySelector('.playhead')?.innerText.replace(/\n+/g,' | ')||'no playhead'));
await click('#nav [data-nav=home]'); console.log('PROG 1:', await prog());
await click('[data-act="prog-len:60"]'); console.log('PROG 60:', (await prog()).slice(0,200));
console.log('DATI prog:', await p.evaluate(()=>JSON.stringify(JSON.parse(localStorage.getItem('train')).prog)), 'streakBest', await p.evaluate(()=>JSON.parse(localStorage.getItem('train')).streakBest));
console.log('ERRS', errs); await b.close();})();
