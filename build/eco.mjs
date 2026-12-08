import fs from 'fs';import {Chess} from '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/chess.js';
const out={};
for(const x of ['a','b','c','d','e']){const lines=fs.readFileSync('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/eco/'+x+'.tsv','utf8').trim().split('\n').slice(1);
for(const l of lines){const [eco,name,pgn]=l.split('\t');const c=new Chess();
for(const t of pgn.split(/\s+/)){if(/^\d+\./.test(t)||!t)continue;c.move(t);}
const k=c.fen().split(' ').slice(0,2).join(' ');if(!out[k]||out[k][1].length>name.length)out[k]=[eco,name];}}
fs.writeFileSync('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/openings.json',JSON.stringify(out));console.log(Object.keys(out).length);
