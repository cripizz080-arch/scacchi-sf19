const {chromium}=require('playwright');const fs=require('fs');
global.window={};eval(fs.readFileSync('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/pieces.js','utf8'));const wn=window.PIECES.wn;
(async()=>{const b=await chromium.launch();const p=await b.newPage({viewport:{width:512,height:512}});
await p.setContent('<body style="margin:0;background:transparent"><div style="width:512px;height:512px;border-radius:112px;background:linear-gradient(160deg,#95c45c,#6a9a3c);display:grid;place-items:center;box-shadow:inset 0 -18px 0 rgba(0,0,0,.18)"><img src="'+wn+'" style="width:380px;height:380px;filter:drop-shadow(0 10px 10px rgba(0,0,0,.35))"></div></body>');
await p.waitForTimeout(300);await p.screenshot({path:'icon512.png',omitBackground:true});await b.close();})();
