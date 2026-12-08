const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:850,levelSet:true})); });
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(90); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | '));
const st=()=>p.evaluate(()=>window.__trainState());
const hub=async()=>{ await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300); };
// 0) analizzo una mia partita per avere errori (diario, momenti critici, gemelli)
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 0-1');
await p.click('#btn-analyze'); for(let i=0;i<600;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; }
await p.click('#btn-start'); await p.evaluate(()=>document.querySelector('.mv[data-ply="17"]').click()); await p.waitForTimeout(300);
console.log('REVISIONE a3:', await coach());
await p.click('#mcoach [data-act^="cause:threat"]'); await p.waitForTimeout(200);
await hub();
console.log('HUB GM:', await p.evaluate(()=>[...document.querySelectorAll('.tcard b')].slice(0,8).map(b=>b.innerText).join(' | ')));
await p.click('[data-act=train-causes]'); await p.waitForTimeout(200);
console.log('DIARIO:', await p.evaluate(()=>document.querySelector('.section').innerText.replace(/\n+/g,' | ').slice(0,300)));
// 1) momento critico
await hub(); await p.click('[data-act="train-gm:replay"]'); for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>/Tocca a te|pensando/.test(document.querySelector('.pstatus')?.innerText||''))) break; }
console.log('RIGIOCA:', await p.evaluate(()=>document.querySelector('.playhead')?.innerText.replace(/\n/g,' / ')), '|', await p.evaluate(()=>document.querySelector('.hint')?.innerText));
// 2) partite dei maestri: due mosse (una giusta, una diversa)
await hub(); await p.click('[data-act=train-masters]'); await p.click('[data-act="train-master:reti"]'); await p.waitForTimeout(400);
console.log('MAESTRO 1:', await coach());
await tapAt('e2',false); await tapAt('e4',false); for(let i=0;i<40;i++){ await p.waitForTimeout(200); if((await st()).state==='play') break; }
console.log('MAESTRO 2:', await coach());
await tapAt('g1',false); await tapAt('f3',false); for(let i=0;i<60;i++){ await p.waitForTimeout(200); if((await st()).state==='play') break; }
console.log('MAESTRO 3:', await coach());
// 3) mosse candidate
await hub(); await p.click('[data-act="train-skill:cands"]'); await p.waitForTimeout(400);
const {Chess}=await import('../app/chess.js'); let s=await st(); const lg=new Chess(s.fen).moves({verbose:true});
for(const m of lg.slice(0,3)){ await tapAt(m.from,s.flipped); await tapAt(m.to,s.flipped); await p.waitForTimeout(150); }
for(let i=0;i<60;i++){ await p.waitForTimeout(200); if((await st()).state==='solved') break; }
console.log('CANDIDATE:', await coach());
// 4) valuta
await hub(); await p.click('[data-act="train-skill:eval"]'); for(let i=0;i<60;i++){ await p.waitForTimeout(200); if(await p.evaluate(()=>!!document.querySelector('[data-act^="train-evalans"]'))) break; }
console.log('VALUTA 1:', await coach()); await p.click('#mcoach [data-act="train-evalans:2"]'); await p.waitForTimeout(200);
console.log('VALUTA 2:', await coach());
// 5) ricostruisci
await hub(); await p.click('[data-act="train-skill:recall"]'); await p.waitForTimeout(300);
console.log('RICOSTRUISCI 1:', await coach());
for(let i=0;i<90;i++){ await p.waitForTimeout(100); if((await st()).state==='place') break; }
s=await st(); const pcs=new Chess(s.fen).board().flat().filter(Boolean);
for(const pc of pcs.slice(0,Math.ceil(pcs.length*0.9))){ await p.click(`#mcoach [data-act="train-pick:${pc.color+pc.type}"]`); await tapAt(pc.square,false); }
await p.click('#mcoach [data-act=train-recall-done]'); await p.waitForTimeout(200);
console.log('RICOSTRUISCI 2:', await coach());
await p.screenshot({path:'gm_recall.png'});
// 6) riscaldamento
await hub(); await p.click('[data-act=train-warmup]'); await p.waitForTimeout(600);
console.log('RISCALDAMENTO:', await coach());
// 7) Allenati ora: dopo un mio errore arrivano i gemelli
await hub(); await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('train')); t.lessons={hanging:1,mate1:1,count:1,threat:1}; localStorage.setItem('train',JSON.stringify(t)); });
await hub(); await p.click('[data-act="train-sess:breve"]'); const seq=[];
for(let n=0;n<4;n++){ let x; for(let i=0;i<80;i++){ x=await st(); if(x&&['play','memo','guess','choice','tap'].includes(x.state)) break; await p.waitForTimeout(100); }
  seq.push((x.sess||x.smart||x.task)+': '+(await p.evaluate(()=>document.querySelector('#mcoach .ctitle')?.innerText)) + ' / ' + (await p.evaluate(()=>document.querySelector('#mcoach .cdesc')?.innerText||'')).slice(0,60));
  await p.click('#mcoach [data-act=train-solution]').catch(()=>{}); await p.waitForTimeout(1500);
  if(x.task==='exchange') await p.click(`#mcoach [data-act="train-ans:${x.answer}"]`); if(x.task==='hawk') await p.click('#mcoach [data-act=train-hawk-done]');
  await p.waitForTimeout(300); await p.click('#mcoach [data-act=train-next]').catch(()=>{}); }
console.log('SESSIONE:\n  '+seq.join('\n  '));
console.log('ERRS',errs);await b.close();})();
