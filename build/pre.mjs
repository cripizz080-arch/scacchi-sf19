import {Chess} from '/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/chess.js';import {spawn} from 'child_process';import fs from 'fs';
const eng=spawn(process.execPath,['/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/pkg/stockfish-19.0.1/package/bin/stockfish-19-single.js']);
let buf='',waiter=null,lines={};
eng.stdout.on('data',d=>{buf+=d;let i;while((i=buf.indexOf('\n'))>=0){const l=buf.slice(0,i).trim();buf=buf.slice(i+1);onLine(l);}});
function onLine(l){ if(l.startsWith('info')&&l.includes(' pv ')){const mp=+(l.match(/multipv (\d+)/)||[0,1])[1];const sc=l.match(/score (cp|mate) (-?\d+)/);const d=+l.match(/ depth (\d+)/)[1];
 if(/(lowerbound|upperbound)/.test(l))return; lines[mp]={d,s:sc[1]==='cp'?{cp:+sc[2]}:{mate:+sc[2]},pv:l.split(' pv ')[1].split(' ').slice(0,10)};}
 if(waiter&&waiter.test(l)){const w=waiter;waiter=null;w.res(l);} }
const send=c=>eng.stdin.write(c+'\n');const wait=re=>new Promise(res=>{waiter={test:l=>re.test(l),res}});
const pgn='1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8#';
const c=new Chess();c.loadPgn(pgn);const hist=c.history({verbose:true});const fens=[hist[0].before,...hist.map(h=>h.after)];
send('uci');await wait(/uciok/);send('setoption name MultiPV value 2');send('setoption name Hash value 64');send('isready');await wait(/readyok/);
const out=[];for(const f of fens){const g=new Chess(f);if(g.isGameOver()){out.push(null);continue;}lines={};send('position fen '+f);send('go depth 22');await wait(/^bestmove/);
out.push(Object.keys(lines).sort().map(k=>lines[k]));process.stderr.write('.');}
fs.writeFileSync('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/build/sample.json',JSON.stringify({pgn,depth:22,an:out}));send('quit');process.exit(0);
