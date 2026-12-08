const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
const PORT=process.env.PORT||8765;
if(PORT==8765) await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
// dati v2 come li avrebbe un utente che aggiorna l'app
await p.addInitScript(()=>{ if(!localStorage.getItem('train')) localStorage.setItem('train',JSON.stringify({rating:900,levelSet:true,played:30,
  srs:{'ba62cc04':{box:1,due:Date.now()-1000}}, th:{fork:{ok:7,n:10},mate1:{ok:9,n:10},hanging:{ok:5,n:8}}, skills:{threat:{ok:3,n:6},vis:{ok:4,n:5}}, belt:0, seen:[]})); });
await p.goto(`http://localhost:${PORT}/index.html`); await p.waitForTimeout(1500);
const tr=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('train')));
let t=await tr(); console.log('MIGRAZIONE: v', t.v, 'schede', Object.keys(t.cards).length, 'S', t.cards.ba62cc04?.S, 'competenze', Object.keys(t.model).join(','), 'backup', !!(await p.evaluate(()=>localStorage.getItem('train_backup_v2'))));
const tapAt=async(sq,fl)=>{ const bx=await p.locator('#board').boundingBox(); const s=bx.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=fl?7-f:f, y=fl?r-1:8-r; await p.mouse.click(bx.x+(x+.5)*s,bx.y+(y+.5)*s); await p.waitForTimeout(80); if(await p.evaluate(()=>!!document.querySelector('.promo'))) await p.click('.promo button'); };
const coach=()=>p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')||'');
const st=()=>p.evaluate(()=>window.__trainState());
const hub=async()=>{ await p.click('#nav [data-nav=train]'); await p.waitForTimeout(400); };
const has=sel=>p.evaluate(s=>!!document.querySelector(s),sel);
const click=async sel=>{ await p.click(sel); await p.waitForTimeout(250); };
const {Chess}=await import('../app/chess.js');
await hub();
console.log('HUB:', await p.evaluate(()=>document.querySelector('.smart')?.innerText.replace(/\n+/g,' | ')));
console.log('CINTURA:', await p.evaluate(()=>document.querySelector('.beltcard')?.innerText.replace(/\n+/g,' | ').slice(0,400)));
// sessione breve, risolvo tutto quello che so risolvere
await click('[data-act="train-sess:breve"]');
const seen=[];
for(let k=0;k<30;k++){
  await p.waitForTimeout(600);
  if(await has('[data-act="train-progress"]')&&!(await st())) break;
  const s=await st(); const title=(await coach()).slice(0,70);
  if(!s){ // partita (finale/conversione) o altro: avanti
    if(await has('[data-go="train-sess-next"]')){ await click('[data-go="train-sess-next"]'); continue; }
    if(await p.evaluate(()=>/Sessione finita/.test(document.body.innerText))) break;
    if(await has('[data-act="play-resign"]')){ seen.push('partita'); await click('[data-act="play-resign"]'); await click('[data-act="play-resign"]'); await p.waitForTimeout(500); if(await has('[data-go="train-sess-next"]')) await click('[data-go="train-sess-next"]'); continue; }
    break; }
  seen.push((s.sess||'?')+'/'+(s.task||'puzzle'));
  try{
    if(s.task==='vis'){ if(s.q.kind==='where') await tapAt(s.q.answer,false); else await click(`#mcoach [data-act="train-visans:${s.q.answer}"]`); }
    else if(s.task==='eval'){ for(let i=0;i<40&&!(await has('[data-act^="train-evalans"]'));i++) await p.waitForTimeout(200); await click('#mcoach [data-act="train-evalans:2"]'); }
    else if(s.task==='exchange'){ await click(`#mcoach [data-act="train-ans:${s.answer||'win'}"]`); }
    else if(s.task==='hawk'){ for(const q of (s.answer||[])) await tapAt(q,s.flipped); await click('#mcoach [data-act=train-hawk-done]'); }
    else if(s.task==='pick'){ for(let i=0;i<60;i++){ const x=await st(); if(x?.pair) break; await p.waitForTimeout(250);} const x=await st(); if(x.pair) await click(`#mcoach [data-act="train-lp:${x.pair.better}"]`); }
    else if(s.task==='cands'){ const g=new Chess(s.fen); for(const m of g.moves({verbose:true}).slice(0,3)){ await tapAt(m.from,s.flipped); await tapAt(m.to,s.flipped); } for(let i=0;i<60&&(await st()).state!=='solved';i++) await p.waitForTimeout(200); }
    else if(s.task==='line'){ for(const u of s.moves){ await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); } await click('#mcoach [data-act=train-line-go]'); for(let i=0;i<60&&(await st()).state!=='solved';i++) await p.waitForTimeout(200); }
    else if(s.task==='threat'){ for(let i=0;i<20&&(await st()).state!=='guess';i++) await p.waitForTimeout(150); const x=await st(); const g=new Chess((()=>{ const f=new Chess(x.fen); f.move({from:x.moves[0].slice(0,2),to:x.moves[0].slice(2,4)}); const a=f.fen().split(' '); a[1]=a[1]==='w'?'b':'w'; a[3]='-'; return a.join(' '); })()); await tapAt(x.threat.slice(0,2),x.flipped); await tapAt(x.threat.slice(2,4),x.flipped); for(let i=0;i<20&&(await st()).state!=='play';i++) await p.waitForTimeout(150); const y=await st(); await tapAt(y.moves[y.idx].slice(0,2),y.flipped); await tapAt(y.moves[y.idx].slice(2,4),y.flipped); }
    else if(s.task==='think'){ await click('#mcoach [data-act=train-skill:think]').catch(()=>{}); }
    else if(s.task==='recall'){ for(let i=0;i<90&&(await st()).state!=='place';i++) await p.waitForTimeout(100); await click('#mcoach [data-act=train-recall-done]'); }
    else if(s.task==='calc'){ for(let i=0;i<120&&(await st()).state!=='play';i++) await p.waitForTimeout(150); const y=await st(); await tapAt(y.moves[0].slice(0,2),y.flipped); await tapAt(y.moves[0].slice(2,4),y.flipped); }
    else { // esercizio con soluzione: risolvo
      for(let g2=0; g2<8; g2++){ let x=await st(); for(let i=0;i<40&&x.state!=='play'&&x.state!=='solved';i++){ await p.waitForTimeout(150); x=await st(); } if(x.state==='solved') break; const u=x.moves[x.idx]; await tapAt(u.slice(0,2),x.flipped); await tapAt(u.slice(2,4),x.flipped); await p.waitForTimeout(650); }
    }
  }catch(e){ console.log('  !', s.task, e.message.slice(0,80)); }
  await p.waitForTimeout(300);
  const after=await st();
  if(after?.askConf){ seen[seen.length-1]+='(conf)'; await click('#mcoach [data-act="train-conf:sure"]'); }
  else if(await has('#mcoach [data-act=train-next]')) await click('#mcoach [data-act=train-next]');
  else if(await has('[data-act="train-sess-next"]')) await click('[data-act="train-sess-next"]');
  else { console.log('  bloccato su', title); await click('[data-act=train-sess-end]').catch(()=>{}); break; }
}
console.log('SESSIONE:', seen.join(' '));
await p.waitForTimeout(500);
console.log('FINE:', await p.evaluate(()=>document.querySelector('#pbody .section')?.innerText.replace(/\n+/g,' | ').slice(0,500)));
t=await tr(); console.log('DOPO: schede', Object.keys(t.cards).length, 'con cronologia', Object.values(t.cards).filter(c=>c.h?.length).length, 'sessioni', t.sessions?.length, 'competenze', Object.entries(t.model).map(([k,v])=>k+':'+Math.round(v.mu)+'±'+Math.round(v.rd)).join(' '));
await p.screenshot({path:'v3_end.png'});
// progressi
await hub(); await click('[data-act="train-progress"]');
console.log('PROGRESSI:', await p.evaluate(()=>[...document.querySelectorAll('.q5')].map(x=>x.innerText).join(' | ')), '|', (await p.evaluate(()=>document.querySelector('#pbody .section').innerText.replace(/\n+/g,' | '))).slice(0,600));
await p.screenshot({path:'v3_prog.png',fullPage:true});
// backup
await click('[data-act=train-backup-copy]'); const bk=await p.evaluate(()=>document.getElementById('bk-in').value.length); console.log('BACKUP caratteri', bk);
await click('[data-act=train-backup-restore]'); console.log('RIPRISTINO ok:', !!(await p.evaluate(()=>localStorage.getItem('train_backup_before_restore'))));
// processo completo
await hub(); await click('[data-act="train-skill:think"]'); await p.waitForTimeout(400);
let s=await st(); console.log('THINK 1:', (await coach()).slice(0,160));
await tapAt(s.moves[0].slice(0,2),s.flipped); await tapAt(s.moves[0].slice(2,4),s.flipped);
const g=new Chess(s.fen); const other=g.moves({verbose:true}).find(m=>m.from+m.to!==s.moves[0].slice(0,4)); await tapAt(other.from,s.flipped); await tapAt(other.to,s.flipped);
await click('#mcoach [data-act=train-think-cands]'); s=await st();
for(const u of s.moves){ await tapAt(u.slice(0,2),s.flipped); await tapAt(u.slice(2,4),s.flipped); }
await click('#mcoach [data-act=train-think-line]'); await click('#mcoach [data-act="train-think-eval:4"]');
for(let i=0;i<80&&(await st()).state!=='solved';i++) await p.waitForTimeout(250);
console.log('THINK fine:', await coach()); await p.screenshot({path:'v3_think.png'});
// esame: competenze sopra soglia -> esame con esercizi mai visti
await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('train')); const now=Date.now(); for(const k of ['patterns','threats','defense']) t.model[k]={...(t.model[k]||{}), mu:900, rd:70, n:20, ok:18, recent:Array(12).fill(1), last:now, days:[1,2,3], solvedD:[], errs:{}}; localStorage.setItem('train',JSON.stringify(t)); });
await hub(); console.log('CINTURA pronta:', await p.evaluate(()=>document.querySelector('.beltcard').innerText.replace(/\n+/g,' | ').slice(0,300)));
await click('[data-act=train-exam]');
for(let k=0;k<20;k++){ let x=await st(); for(let i=0;i<30&&x&&!['play','solved'].includes(x.state);i++){ await p.waitForTimeout(150); x=await st(); } if(!x||!x.exam) break;
  for(let g2=0;g2<6;g2++){ x=await st(); if(!x?.exam||x.state==='solved') break; if(x.state!=='play'){ await p.waitForTimeout(200); continue; } const u=x.moves[x.idx]; await tapAt(u.slice(0,2),x.flipped); await tapAt(u.slice(2,4),x.flipped); await p.waitForTimeout(700); }
  await p.waitForTimeout(700); }
await p.waitForTimeout(800); console.log('ESAME:', await coach());
t=await tr(); console.log('cintura ora', t.belt, 'esami', JSON.stringify(t.exams));
// verifica di mantenimento dopo 31 giorni
await p.evaluate(()=>{ const t=JSON.parse(localStorage.getItem('train')); t.exams=t.exams.map(e=>({...e, at:e.at-31*864e5})); localStorage.setItem('train',JSON.stringify(t)); });
await hub(); console.log('MANTENIMENTO visibile:', await has('[data-act=train-recheck]'));
console.log('ERRS', errs); await b.close();})();
