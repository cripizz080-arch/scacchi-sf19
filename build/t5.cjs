const {chromium}=require('playwright');
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:1280,height:900}});
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.addInitScript(()=>{
  const sample=async(input,opts)=>{ window.__prompt=input; const r=await opts.tools[0].execute({mosse:'Na6'}); window.__tool=r;
    let t='Prova di risposta del coach. Linea verificata: '+r.linea; opts.onText?.({text:t.slice(0,20),delta:''}); await new Promise(r=>setTimeout(r,200)); opts.onText?.({text:t,delta:''}); return {text:t,truncated:false}; };
  window.claude={use:async n=>n==='sample'?sample:n==='downloads'?{save:async()=>({status:'saved'})}:null};
});
await p.goto('http://localhost:8765/index.html');await p.waitForTimeout(1200);
await p.click('#nav [data-nav=games]'); await p.click('[data-act=games-review]'); await p.waitForTimeout(300); await p.click('#btn-start');
for(let k=0;k<2;k++) await p.click('[data-act=key]');
console.log('coach:', await p.evaluate(()=>document.querySelector('.bubble').innerText.replace(/\n/g,' / ')));
await p.click('[data-act=explain]');
for(let i=0;i<40;i++){ await p.waitForTimeout(500); const t=await p.evaluate(()=>document.getElementById('xp-text')?.innerText||''); if(t.startsWith('Prova di risposta del coach. Linea')) {console.log('explain:',t);break;} }
console.log('tool:', JSON.stringify(await p.evaluate(()=>window.__tool)));
console.log('prompt has board:', await p.evaluate(()=>window.__prompt.includes('Mossa giocata: b5')));
await p.screenshot({path:process.argv[2]+'/v1.png'});
// motivi su tutte le mosse
const all=await p.evaluate(()=>{const out=[];document.querySelectorAll('.mv');return out;});
for(let k=1;k<=33;k++){ await p.evaluate(k=>document.querySelector(`.mv[data-ply="${k}"]`)?.click(),k); const d=await p.evaluate(()=>document.querySelector('.cdesc')?.innerText||''); const t=await p.evaluate(()=>document.querySelector('.ctitle .t')?.innerText); if(d) console.log(k,t,'->',d); }
await p.click('.tab[data-tab=sum]'); await p.click('[data-act=copy-pgn]').catch(()=>{}); await p.waitForTimeout(300);
const pgn=await p.evaluate(()=>document.querySelector('.pastebox')?.value||'(copiato negli appunti)'); console.log('PGN:',pgn.slice(0,400));
await p.click('#c-theme'); await p.click('#btn-new'); await p.waitForTimeout(200);
await p.screenshot({path:process.argv[2]+'/v2.png'});
console.log('ERRS',errs);await b.close();})();
