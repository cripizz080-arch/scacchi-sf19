const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:850,levelSet:true,lessons:{hanging:1,mate1:1,count:1,threat:1}})); });
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1200);
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')||'');
const st=()=>p.evaluate(()=>window.__trainState());
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); };
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-import]'); await p.click('label:has(input[value=fast])');
await p.fill('#pgn-in','[White "Tu"]\n[Black "Avversario"]\n\n1. e4 e5 2. Nf3 Nc6 3. Bc4 Nf6 4. Ng5 d5 5. exd5 Nxd5 6. Nxf7 Kxf7 7. Qf3+ Ke6 8. Nc3 Nb4 9. a3 Nxc2+ 10. Kd1 Nxa1 11. Nxd5 Qh4 12. Qf7+ Kd6 13. d4 exd4 14. Bf4+ Kc6 15. Nxc7 Qxf2 0-1');
await p.click('#btn-analyze'); for(let i=0;i<800;i++){ await p.waitForTimeout(250); if(await p.evaluate(()=>!!document.getElementById('btn-start')&&!document.querySelector('.refine'))) break; }
await p.click('#btn-start');
const marks=await p.evaluate(()=>[...document.querySelectorAll('.mv[data-ply]')].filter(e=>/mistake|blunder|miss/.test(e.innerHTML)).map(e=>e.dataset.ply));
for(const ply of [17, 25, 27]){ await p.evaluate(n=>document.querySelector(`.mv[data-ply="${n}"]`)?.click(), ply); await p.waitForTimeout(250); const c=await coach(); const m=c.match(/(Errore[^|]*|Minaccia non vista[^|]*|Scelta delle candidate[^|]*|Valutazione sbagliata[^|]*)·\s*causa probabile \|([^|]*)/i); console.log('REV',ply, c.split(' | ').slice(0,2).join(' '), '=>', m?m[0].slice(0,220):'(nessuna causa)'); }
await p.click('#nav [data-nav=train]'); await p.waitForTimeout(500);
console.log('HUB:', (await p.evaluate(()=>document.querySelector('.smart').innerText.replace(/\n+/g,' | '))).slice(0,300));
await p.click('[data-act="train-sess:media"]'); 
const types=[];
for(let k=0;k<6;k++){ await p.waitForTimeout(700); const s=await st(); if(!s) break; types.push(s.sess); 
  if(s.sess==='game'||s.sess==='gthreat'){ console.log('ESERCIZIO DALLA PARTITA', s.sess, ':', (await coach()).slice(0,160), '|', await p.evaluate(()=>document.querySelector('.sesshud span')?.innerText));
    const u=s.moves[0]; await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); await p.waitForTimeout(500); console.log('   risolto:', (await coach()).slice(0,260)); }
  await p.click('[data-act=train-sess-end]'); break; }
const t=await p.evaluate(()=>JSON.parse(localStorage.getItem('train')));
console.log('primo esercizio della sessione:', types.join(','), '| errori di partita registrati nel profilo:', Object.keys(t.gseen||{}).length);
await p.click('#nav [data-nav=train]'); await p.waitForTimeout(300); await p.click('[data-act="train-progress"]'); await p.waitForTimeout(300);
console.log('PERCHÉ:', await p.evaluate(()=>[...document.querySelectorAll('#pbody .hint')].map(h=>h.innerText).find(x=>/Cause probabili/.test(x))));
console.log('ERRS', errs); await b.close();})();
