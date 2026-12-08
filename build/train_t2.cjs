const {chromium,devices}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({...devices['Pixel 7'],deviceScaleFactor:1});const p=await ctx.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.route('**/index.html',r=>r.fulfill({body:'<!doctype html><meta charset=utf-8><meta name=viewport content="width=device-width,initial-scale=1"><style>[hidden]{display:none!important}</style>'+fs.readFileSync('../app/index.html'),headers:{'content-type':'text/html; charset=utf-8'}}));
await p.goto('http://localhost:8765/index.html'); await p.waitForTimeout(1200);
const box0=async()=>p.locator('#board').boundingBox();
async function tap(sq){ const st=await p.evaluate(()=>window.__trainState()); const box=await box0(); const s=box.width/8; const f="abcdefgh".indexOf(sq[0]),r=+sq[1]; const x=st.flipped?7-f:f, y=st.flipped?r-1:8-r; await p.mouse.click(box.x+(x+.5)*s,box.y+(y+.5)*s); await p.waitForTimeout(80); }
async function waitPlay(){ for(let i=0;i<40;i++){ const st=await p.evaluate(()=>window.__trainState()); if(st&&st.state==='play') return st; if(st&&st.state==='solved') return st; await p.waitForTimeout(100);} }
await p.click('#nav [data-nav=train]'); await p.click('[data-act=train-puzzle]');
// 1) sbaglio apposta, poi risolvo
let st=await waitPlay();
const {Chess}=await import('../app/chess.js');
const g=new Chess(st.fen); g.move({from:st.moves[0].slice(0,2),to:st.moves[0].slice(2,4),promotion:st.moves[0][4]});
const wrong=g.moves({verbose:true}).find(m=>m.from+m.to!==st.moves[1].slice(0,4));
await tap(wrong.from); await tap(wrong.to); await p.waitForTimeout(200);
console.log('sbagliata:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n+/g,' | ')));
await p.waitForTimeout(1500); await p.click('#mcoach [data-act=train-retry]');
await p.waitForTimeout(900);
st=await waitPlay();
for(let k=st.idx;k<st.moves.length;k+=2){ st=await waitPlay(); const u=st.moves[st.idx]; await tap(u.slice(0,2)); await tap(u.slice(2,4)); await p.waitForTimeout(700); }
console.log('dopo soluzione:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')));
// 2) puzzle successivo risolto al primo colpo
await p.click('#mcoach [data-act=train-next]'); st=await waitPlay();
for(let guard=0; guard<6; guard++){ st=await waitPlay(); if(st.state==='solved') break; const u=st.moves[st.idx]; await tap(u.slice(0,2)); await tap(u.slice(2,4)); await p.waitForTimeout(700); }
console.log('al primo colpo:', await p.evaluate(()=>document.querySelector('#mcoach .bubble')?.innerText.replace(/\n/g,' / ')));
console.log('stats:', await p.evaluate(()=>localStorage.getItem('train')));
await p.screenshot({path:'tr_solved.png'});
console.log('ERRS',errs);await b.close();})();
