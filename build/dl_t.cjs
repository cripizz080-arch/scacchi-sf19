const {chromium}=require('playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const p=await b.newPage();
const errs=[];p.on('pageerror',e=>errs.push(e.message));
await p.exposeFunction('__saveFile',(name,b64)=>{fs.writeFileSync('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/build/'+name,Buffer.from(b64,'base64'));});
await p.addInitScript(()=>{ window.claude={use:async n=>n==='downloads'?{save:async({filename,data})=>{const u=new Uint8Array(await data.arrayBuffer());let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));await window.__saveFile(filename,btoa(s));return {status:'saved'};}}:null}; });
await p.goto('http://localhost:8767/index.html');await p.waitForTimeout(500);
for(const v of ['leggera','completa']){ await p.click('#dl-'+v); for(let i=0;i<300;i++){ await p.waitForTimeout(300); const m=await p.evaluate(v=>document.getElementById('msg-'+v).innerText,v); if(/Scaricato|non riuscito|danneggiato/.test(m)){console.log(v,'->',m);break;} } }
console.log('ERRS',errs);await b.close();})();
