const fs=require('fs');const css=fs.readFileSync(process.argv[2],'utf8');
const re=/piece\.(\w+)\.(white|black)\s*\{\s*background-image:\s*url\('([^']+)'\)/g;let m,o={};
const L={pawn:'p',knight:'n',bishop:'b',rook:'r',queen:'q',king:'k'};
while((m=re.exec(css))){o[(m[2]==='white'?'w':'b')+L[m[1]]]=m[3];}
fs.writeFileSync(process.argv[3],'window.PIECES='+JSON.stringify(o)+';');console.log(Object.keys(o).length);
