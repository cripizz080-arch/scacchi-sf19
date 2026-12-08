const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.stack||e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
// utente che aveva solo la Caro-Kann, modificata
await p.addInitScript(()=>{ if(!localStorage.getItem('rep2')) localStorage.setItem('rep2', JSON.stringify({list:[{id:'caro-kann',name:'Caro-Kann (mia)',color:'b',tree:{san:null,uci:null,note:'',children:[{san:'e4',uci:'e2e4',note:'',children:[{san:'c6',uci:'c7c6',note:'mia nota',children:[]}]}]}}]})); });
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1200);
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')||'');
await p.click('#nav [data-nav=rep]'); await p.waitForTimeout(400);
console.log('REPERTORI:', await p.evaluate(()=>[...document.querySelectorAll('#pbody .cardx h2')].map(h=>h.innerText.replace(/\n/g,' ')).join(' || ')));
const kept=await p.evaluate(()=>JSON.parse(localStorage.getItem('rep2')).list.find(x=>x.id==='caro-kann').name); console.log('MODIFICHE CONSERVATE:', kept);
await p.click('#pbody [data-act="rep-drill:bianco-e4"]'); await p.waitForTimeout(500); console.log('BIANCO 1:', (await coach()).slice(0,160));
await tapAt('e2',false); await tapAt('e4',false); await p.waitForTimeout(1200); console.log('BIANCO 2:', (await coach()).slice(0,260));
await p.click('#nav [data-nav=rep]'); await p.waitForTimeout(300); await p.click('#pbody [data-act="rep-del:nero-d4"]'); await p.waitForTimeout(300); await p.reload(); await p.waitForTimeout(1200);
await p.click('#nav [data-nav=rep]'); await p.waitForTimeout(400); console.log('DOPO ELIMINAZIONE E RICARICA:', await p.evaluate(()=>[...document.querySelectorAll('#pbody .cardx h2')].map(h=>h.innerText.split('\n')[0]).join(' || ')));
console.log('ERRS', errs); await b.close();})();
