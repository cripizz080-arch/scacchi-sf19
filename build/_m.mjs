
import { Chess } from './chess.js';
import { gameStatus } from './src/core/rules.js';
import { Clock, PRESETS, fmt } from './src/core/clock.js';
import { engineSetup, goCommand, thinkTime, pickMove, levelName, SF_MIN, SF_MAX } from './src/engine/strength.js';
import { moveIdeas, evalShift, LESSONS } from './src/review/explain.js';
import { judge, updateRating, pickPuzzle, solverColor, randomSquare, ENDGAMES, puzzleId } from './src/train/puzzles.js';
import { nextTask, schedule, successRate, weakThemes, nextBlindMs, mainTheme, TARGET_RATE, drillEvery } from './src/train/coach.js';
import { safetyCheck } from './src/train/safety.js';
import { see, materialDiff, exchangeQuestion, hangingAll, conversionFen, skillPlan, LESSONS as TLESSONS, BELT_LESSONS, BELT_SKILLS } from './src/train/skills.js';
import { brilliantCheck } from './src/review/brilliant.js';
import { SUBJECTS, LESSONS as ALESSONS, TRAPS, lessonProgress, TOPIC_LESSON, CAUSE_LESSON } from './src/learn/curriculum.js';
import { analyzeLine, TOPIC_NAMES } from './src/learn/detect.js';
import { explainError, encyclopedia, lineSan } from './src/learn/mentor.js';
import { describe as describePos, miniPosition, attackersQuestion, checksQuestion, MENTAL_LEVELS, nextMental } from './src/learn/mental.js';
import { caroKann, whiteE4, blackD4, emptyTree as repEmpty, addLine as repAddLine, nodeAt as repNodeAt, removeAt as repRemoveAt, fenAt as repFenAt, drillPositions, judgeRepMove, opponentReply, countNodes, leaves as repLeaves } from './src/learn/repertoire.js';
import { weeklyReport } from './src/train/report.js';
import { TACTIC_NAMES, TACTIC_THEORY, topicUpdate, weakness, weakTopics, tacticPlan, woodpeckerSet, cycleSummary, xpFor, levelOf, stars, missions, intStep, intRetry, intTakeRetry, intPickTopic } from './src/train/tactics.js';
import { gradeAttempt, review as srsReview, newCard, retrievability, dueCards, cardStatus, measuredRetention, migrateOldSrs, expectedMs, DAY as SDAY } from './src/train/srs.js';
import { needScore, SKILLS, SKILL_NAME, skillsOf, applyResult, status as skillStatus, estimate, stability, reach, snapshot, seedFromLegacy, wilsonLow, CAUSE_SKILLS, rdNow } from './src/train/model.js';
import { planSession, LENGTHS, sessionSummary, COST } from './src/train/session.js';
import { BELT_REQ, BELT_PREP, beltTargets, beltReadiness, examSetFresh, examPassed, recheckDue } from './src/train/path.js';
import { motifsOf, THEME_NAMES } from './src/train/motifs.js';
import { errorKind, ERR_TEXT, errorCause, CAUSE_NAMES } from './src/review/errtype.js';
import { logAttempt, weeklyStats, KIND_MOTIF, MOTIF_NAMES } from './src/train/weekly.js';
import { gameProfile } from './src/train/profile.js';
import { CADENCES, tournamentPlan, PHASE_NAMES, PHASE_TEXT, timeBudget, ROUTINE, iso, daysBetween } from './src/train/tournament.js';
import { numbered as lineNum, fenAfter, visQuestion, VIS_STEPS, nextVisLevel, LINE_LEVELS, nextLineLevel, commonPrefix, lineVerdict, linePair, lineCp, PIECE_IT } from './src/train/calcdia.js';
import { MASTER_GAMES, gameMoves, guessPoints, EVAL_BUCKETS, evalBucket, candidatesScore, reconstructScore, CAUSES, topCause, twinOf } from './src/train/gm.js';
import { BELTS, EXAM, DAILY_GOAL, beltIndex, beltProgress, examSet, finishExam, recordDay, todayCount, streak, history, ladderLevel, ladderWin, dayKey } from './src/train/path.js';

/* ================= Classificazioni ================= */
const CL = {
  brilliant:  {n:'Brillante',      c:'#1baca6', s:'!!'},
  great:      {n:'Ottima',         c:'#5c8bb0', s:'!'},
  best:       {n:'Migliore',       c:'#81b64c', s:'star'},
  excellent:  {n:'Eccellente',     c:'#81b64c', s:'thumb'},
  good:       {n:'Buona',          c:'#95b776', s:'check'},
  book:       {n:'Teoria',         c:'#a88865', s:'book'},
  inaccuracy: {n:'Imprecisione',   c:'#f7c631', s:'?!'},
  mistake:    {n:'Errore',         c:'#ffa459', s:'?'},
  miss:       {n:'Mancata',        c:'#ff7769', s:'x'},
  blunder:    {n:'Errore grave',   c:'#fa412d', s:'??'},
  forced:     {n:'Forzata',        c:'#97af8b', s:'arrow'},
};
const ORDER = ['brilliant','great','best','excellent','good','book','inaccuracy','mistake','miss','blunder'];
const PHRASE = {
  brilliant:'è brillante', great:'è un’ottima mossa', best:'è la mossa migliore', excellent:'è eccellente',
  good:'è buona', book:'è una mossa di teoria', inaccuracy:'è un’imprecisione', mistake:'è un errore',
  miss:'è un’occasione mancata', blunder:'è un errore grave', forced:'è forzata'
};
function starPts(){let p=[];for(let i=0;i<10;i++){const r=i%2?2.9:6.4,a=-Math.PI/2+i*Math.PI/5;p.push((10+r*Math.cos(a)).toFixed(2)+','+(10.4+r*Math.sin(a)).toFixed(2));}return p.join(' ');}
const STAR = starPts();
function icon(type,size=20,cls=''){
  const k=CL[type]; if(!k) return '';
  let g='';
  switch(k.s){
    case 'star': g=`<polygon points="${STAR}" fill="#fff"/>`;break;
    case 'thumb': g=`<path fill="#fff" d="M5.2 9.3h2.4v6.2H5.2zM8.6 15.5V9.4l2.5-4c.3-.5 1-.6 1.4-.2.3.3.4.7.3 1.1l-.6 2.4h2.9c.8 0 1.4.8 1.2 1.6l-1 4.1c-.2.6-.7 1.1-1.4 1.1z"/>`;break;
    case 'check': g=`<path d="M5.6 10.4l3 3 5.8-6.2" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>`;break;
    case 'book': g=`<path fill="#fff" d="M4.6 6.3c1.9-.7 3.9-.5 5.4.6 1.5-1.1 3.5-1.3 5.4-.6v8c-1.9-.6-3.9-.4-5.4.7-1.5-1.1-3.5-1.3-5.4-.7z"/><path d="M10 7v7.8" stroke="${k.c}" stroke-width="1.1"/>`;break;
    case 'x': g=`<path d="M6.8 6.8l6.4 6.4M13.2 6.8l-6.4 6.4" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`;break;
    case 'arrow': g=`<path d="M5.5 10h8M10.5 6.5L14 10l-3.5 3.5" fill="none" stroke="#fff" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"/>`;break;
    default: {
      const fs = k.s.length>1?9.4:12;
      g=`<text x="10" y="10.3" text-anchor="middle" dominant-baseline="central" font-family="Figtree,Arial,sans-serif" font-weight="900" font-size="${fs}" letter-spacing="-.6" fill="#fff">${k.s}</text>`;
    }
  }
  return `<svg class="${cls}" width="${size}" height="${size}" viewBox="0 0 20 20" aria-label="${k.n}" role="img"><circle cx="10" cy="10" r="9.6" fill="${k.c}"/>${g}</svg>`;
}

/* ================= Matematica delle valutazioni ================= */
const winPct = cp => { cp=Math.max(-1000,Math.min(1000,cp)); return 50+50*(2/(1+Math.exp(-0.00368208*cp))-1); };
function scoreWhite(line, turn){ // line.s è dal punto di vista di chi muove
  const sg = turn==='w'?1:-1;
  if(line.s.mate!==undefined) return {mate:line.s.mate*sg};
  return {cp:line.s.cp*sg};
}
const winOf = sw => sw.mate!==undefined ? (sw.mate>0?100:sw.mate<0?0:50) : winPct(sw.cp);
function fmtEval(sw){
  if(!sw) return '';
  if(sw.mate!==undefined){ if(sw.mate===0) return '#'; return (sw.mate>0?'M':'-M')+Math.abs(sw.mate); }
  const v=sw.cp/100; return (v>0?'+':'')+v.toFixed(2);
}
const VAL={p:1,n:3,b:3,r:5,q:9,k:0};
const FIG={K:'\u265A',Q:'\u265B',R:'\u265C',B:'\u265D',N:'\u265E'};
const fig=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c])).replace(/[KQRBN]/g,c=>`<span class="fig">${FIG[c]}\uFE0E</span>`);
const KEY=new Set(['brilliant','great','miss','mistake','blunder']);
function phaseOf(fen, plyIdx, book){
  let mat=0; for(const ch of fen.split(' ')[0]){ const v={q:9,r:5,b:3,n:3}[ch.toLowerCase()]; if(v) mat+=v; }
  if(mat<=26) return 'end'; if(book||plyIdx<=20) return 'open'; return 'mid';
}
const PNOME={p:'un pedone',n:'un cavallo',b:'un alfiere',r:'una torre',q:'la donna'};
const PDEF={p:'il pedone',n:'il cavallo',b:'l’alfiere',r:'la torre',q:'la donna'};
function counts(fen){ const c={w:{p:0,n:0,b:0,r:0,q:0},b:{p:0,n:0,b:0,r:0,q:0}}; for(const ch of fen.split(' ')[0]){ const l=ch.toLowerCase(); if(c.w[l]!==undefined) c[ch===l?'b':'w'][l]++; } return c; }
const matOf=(c,col)=>Object.entries(c[col]).reduce((s,[k,v])=>s+VAL[k]*v,0);
function lineMaterial(fen, pv, color, sanIdx=0){
  // gioca la linea (dalla posizione PRIMA della mossa) finché gli scambi si chiudono; bilancio netto per tipo di pezzo
  const g=new Chess(fen); const c0=counts(fen); const L=Math.min(pv.length,6+sanIdx); let firstSan=null, firstMove=null;
  for(let i=0;i<pv.length;i++){
    let m; try{ m=g.move({from:pv[i].slice(0,2),to:pv[i].slice(2,4),promotion:pv[i][4]}); }catch{ break; }
    if(i===sanIdx){ firstSan=m.san; firstMove=m; }
    if(i+1>=L && !m.captured) break; if(i>=10+sanIdx) break;
  }
  const c1=counts(g.fen()), opp=color==='w'?'b':'w';
  const swing=(matOf(c1,color)-matOf(c1,opp))-(matOf(c0,color)-matOf(c0,opp));
  const net=k=>(c0[color][k]-c1[color][k])-(c0[opp][k]-c1[opp][k]); // >0: 'color' ha perso questo tipo
  const lostT=['q','r','b','n','p'].find(k=>net(k)>0), wonT=['q','r','b','n','p'].find(k=>net(k)<0);
  return {swing,lostT,wonT,firstSan,firstMove};
}
function pieceName(t,other){ if(t==='r'&&(other==='n'||other==='b')) return 'la qualità'; return PNOME[t]||'materiale'; }
function forkBy(fenAfter, mv){
  // il pezzo appena mosso attacca due o più pezzi di valore (o re + pezzo)?
  const g=new Chess(fenAfter); const victim=mv.color==='w'?'b':'w'; let hit=[];
  for(const row of g.board()) for(const p of row){ if(!p||p.color!==victim||p.type==='p') continue;
    if(g.attackers(p.square,mv.color).includes(mv.to) && (p.type==='k'||VAL[p.type]>VAL[mv.piece]||!g.attackers(p.square,victim).length)) hit.push(p.type); }
  return hit.length>=2;
}
function moveReport(p){
  const m=R.moves[p-1]; if(!m) return {why:'',kind:null};
  const playedU=m.from+m.to+(R.hist[p-1].promotion||'');
  const ref=R.an[p]?.[0]?.pv||[];
  const bad=['inaccuracy','mistake','miss','blunder'].includes(m.cls);
  const r=lineMaterial(R.fens[p-1], [playedU, ...ref], m.color, 1);
  const out=[]; let kind=null;
  if(bad){
    if(m.oppMate){ out.push(`Permette all’avversario un matto in ${m.oppMate}.`); kind='mateAllowed'; }
    else if(ref.length && r.firstMove && forkBy(r.firstMove.after, r.firstMove)){ out.push(`Permette ${fig(r.firstSan)}, una forchetta.`); kind='fork'; }
    else if(ref.length && r.swing<=-2 && r.lostT){ out.push(`Dopo ${fig(r.firstSan)} l’avversario vince ${pieceName(r.lostT,r.wonT)}.`); kind='material'; }
    else { const hb=hangingSet(new Chess(R.fens[p-1]),m.color), ha=hangingSet(new Chess(R.fens[p]),m.color);
      const capV=R.hist[p-1].captured?VAL[R.hist[p-1].captured]:0; const sq=Object.keys(ha).find(s=>(!(s in hb)||s===m.to) && !(s===m.to && capV>=ha[s]));
      if(sq){ const t=new Chess(R.fens[p]).get(sq)?.type; if(t){ out.push(`Lascia in presa ${PDEF[t]} in ${sq}.`); kind='hang'; } } }
  }
  const best=R.an[p-1]?.[0]?.pv;
  if(best && m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)){
    const b=lineMaterial(R.fens[p-1], best, m.color);
    if(b.swing>=2 && b.swing-r.swing>=2 && b.wonT){ out.push(`Con ${fig(b.firstSan)} si vinceva ${pieceName(b.wonT,b.lostT)}.`); kind ??= 'missedWin'; }
  }
  if(bad && m.mateBefore && !kind) kind='missedMate';
  if(bad && !kind) kind = m.cls==='miss' ? 'missedWin' : 'positional';
  if(bad && !out.length){ const s=evalShift(R.wins[p-1],R.wins[p]); if(s) out.push(s); }
  return {why:out.join(' '), kind};
}
function motifText(p){ return moveReport(p).why; }
const cap=s=>s?s[0].toUpperCase()+s.slice(1):s;
const ideasText=(fen,uci,p)=>{ const a=moveIdeas(fen,uci,p); return a.length?cap(a.join(' e '))+'.':''; };
const grade=a=>a==null?null:a>=90?'best':a>=80?'excellent':a>=70?'good':a>=60?'inaccuracy':a>=45?'mistake':'blunder';
function parseClk(s){ const p=s.split(':').map(Number); let sec=0; for(const x of p) sec=sec*60+x; return sec; }
function fmtClock(sec){ if(sec==null) return null; const h=Math.floor(sec/3600), m=Math.floor(sec%3600/60), s=sec%60;
  if(h) return `${h}:${String(m).padStart(2,'0')}:${String(Math.floor(s)).padStart(2,'0')}`;
  if(sec<20) return `${m}:${s.toFixed(1).padStart(4,'0')}`; return `${m}:${String(Math.floor(s)).padStart(2,'0')}`; }

/* ================= Aperture ================= */
let OPENINGS=null;
const openingsReady = fetch('openings.json').then(r=>r.ok?r.json():null).then(j=>{OPENINGS=j}).catch(()=>{});
const fenKey = f => f.split(' ').slice(0,2).join(' ');

/* ================= Revisione ================= */
function hangingSet(g, color){
  // pezzi (>= alfiere/cavallo) del colore 'color' che l'avversario può catturare guadagnando materiale
  const opp = color==='w'?'b':'w'; const res={};
  const board=g.board();
  let caps=null;
  for(const row of board) for(const p of row){
    if(!p||p.color!==color||p.type==='k'||VAL[p.type]<3) continue;
    const atk = g.attackers(p.square, opp); if(!atk.length) continue;
    const def = g.attackers(p.square, color);
    const minA = Math.min(...atk.map(s=>VAL[g.get(s).type]||99));
    const net = def.length ? VAL[p.type]-minA : VAL[p.type];
    if(net>0){
      if(g.turn()===opp){ // verifica che la cattura sia legale (inchiodature, scacco)
        caps ??= g.moves({verbose:true}).filter(m=>m.captured);
        if(!caps.some(m=>m.to===p.square)) continue;
      }
      res[p.square]=net;
    }
  }
  return res;
}
function isSacrifice(fenBefore, mv){
  if(mv.promotion) return false;
  const before = new Chess(fenBefore);
  const hb = hangingSet(before, mv.color);
  const after = new Chess(mv.after);
  if(after.isCheckmate()) return false;
  const ha = hangingSet(after, mv.color);
  const capV = mv.captured?VAL[mv.captured]:0;
  let best=0;
  for(const [sq,net] of Object.entries(ha)){
    const was = sq===mv.to ? hb[mv.from] : hb[sq];
    if(was!==undefined && was>=net) continue; // già in presa prima
    best=Math.max(best, net - (sq===mv.to?capV:0));
  }
  return best>=2;
}

function buildReview(pgnText, an, meta, pm){
  const g=new Chess(); g.loadPgn(pgnText);
  const hist=g.history({verbose:true});
  const headers=g.getHeaders?g.getHeaders():g.header();
  const fens=[hist.length?hist[0].before:g.fen(), ...hist.map(h=>h.after)];
  const N=hist.length;
  const evals=[], wins=[];
  for(let i=0;i<=N;i++){
    const pos=new Chess(fens[i]); const turn=pos.turn();
    if(!an[i]){
      if(pos.isCheckmate()){ evals.push({mate:0, mated:turn}); wins.push(turn==='w'?0:100); }
      else { evals.push({cp:0}); wins.push(50); }
    } else { const sw=scoreWhite(an[i][0],turn); evals.push(sw); wins.push(winOf(sw)); }
  }
  let bookOn=true, opening=null;
  const moves=[];
  for(let i=1;i<=N;i++){
    const mv=hist[i-1], c=mv.color, sgn=c==='w'?1:-1;
    const wb = c==='w'?wins[i-1]:100-wins[i-1];
    const wa = c==='w'?wins[i]:100-wins[i];
    const uci=mv.from+mv.to+(mv.promotion||'');
    const lines=an[i-1]||[];
    const bestUci=lines[0]?.pv?.[0];
    const isBest = uci===bestUci;
    // se la mossa giocata è fra le linee MultiPV, usa quel punteggio: stessa ricerca, niente rumore
    let waC=wa;
    if(isBest) waC=wb; else { const ln=lines.find(l=>l.pv?.[0]===uci); if(ln) waC=winOf(ln.s); else if(pm?.[i-1]?.u===uci) waC=winOf(pm[i-1].s); }
    const loss=Math.max(0,wb-waC);
    let cls, bookName=null, sac=null;
    const legal=new Chess(fens[i-1]).moves().length;
    const k=fenKey(fens[i]);
    if(bookOn && OPENINGS && OPENINGS[k]){ cls='book'; bookName=OPENINGS[k]; opening=OPENINGS[k]; }
    else {
      bookOn=false;
      if(legal===1) cls='forced';
      else {
        cls = isBest?'best': loss<=2?'excellent': loss<=5?'good': loss<=10?'inaccuracy': loss<=20?'mistake':'blunder';
        sac = brilliantCheck({fenBefore:fens[i-1], uci, isBest, loss, wb, waC, secondWin: lines[1]?winOf(lines[1].s):null});
        if(sac) cls='brilliant';
        else if(isBest && lines[1]){
          const w2 = winOf(lines[1].s); // già dal punto di vista di chi muove
          if(wb - w2 >= 20 && w2 <= 60 && wb >= 40 && waC < 99){
            const prevTo = i>=2 ? hist[i-2].to : null;
            const posB=new Chess(fens[i-1]);
            const recapture = mv.captured && mv.to===prevTo;
            const freePiece = mv.captured && VAL[mv.captured]>=3 && !new Chess(fens[i-1]).attackers(mv.to, c==='w'?'b':'w').length;
            const checkEscape = posB.inCheck() && legal<=3;
            const evenTrade = mv.captured && VAL[mv.captured]>=VAL[mv.piece];
            if(!recapture && !freePiece && !checkEscape && !evenTrade) cls='great';
          }
        }
        const prev = moves[i-2];
        if((cls==='mistake'||cls==='blunder') && prev && prev.oppGift>=10 && wb>=60) cls='miss';
      }
    }
    // dati per i messaggi
    const bestSan = bestUci && !isBest ? uciToSan(fens[i-1],bestUci) : null;
    const mateBefore = lines[0]?.s?.mate>0 ? lines[0].s.mate : null; // matto disponibile per chi muove
    const sAfter = evals[i];
    const oppMate = sAfter.mate!==undefined && sAfter.mate*sgn<0 ? Math.abs(sAfter.mate) : null;
    moves.push({i, san:mv.san, color:c, from:mv.from, to:mv.to, cls, loss, wb, wa:waC, bestUci, phase:phaseOf(fens[i-1],i,cls==='book'), bestSan, bookName, mateBefore, oppMate,
      checkmate: new Chess(mv.after).isCheckmate(), oppGift: loss, sac});
  }
  // precisione (metodo a finestre di volatilità)
  const acc = accuracy(wins, moves);
  const counts={w:{},b:{}};
  for(const m of moves) counts[m.color][m.cls]=(counts[m.color][m.cls]||0)+1;
  const phases={w:{},b:{}};
  for(const col of ['w','b']) for(const ph of ['open','mid','end']){ const a=moves.filter(m=>m.color===col&&m.phase===ph&&m.acc!=null); phases[col][ph]=a.length?a.reduce((s,m)=>s+m.acc,0)/a.length:null; }
  // orologi (%clk nei commenti del PGN di chess.com / lichess)
  const cm={}; try{ for(const c of g.getComments()) cm[c.fen]=c.comment; }catch{}
  const clocks=[null]; for(let i=1;i<=N;i++){ const k=cm[fens[i]]; const mm=k&&k.match(/%clk\s+([\d:.]+)/); clocks.push(mm?parseClk(mm[1]):null); }
  const tc=String(headers.TimeControl||'').split('+')[0]; const clockBase=/^\d+$/.test(tc)?+tc:null;
  return {pgn:pgnText, headers, fens, hist, an, evals, wins, moves, acc, counts, opening, meta, phases, clocks, clockBase};
}
function uciToSan(fen,uci){
  try{ const c=new Chess(fen); return c.move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}).san; }catch{ return uci; }
}
function pvToSan(fen,pv,max=8){
  const c=new Chess(fen); const out=[];
  for(const u of pv.slice(0,max)){
    try{ const t=c.turn(), n=c.moveNumber(); const m=c.move({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
      if(t==='w') out.push(n+'. '+m.san); else out.push(out.length?m.san:n+'… '+m.san);
    }catch{break}
  }
  return out.join(' ');
}
function accuracy(wins, moves){
  const n=moves.length; if(!n) return {w:null,b:null};
  const ws=Math.max(2,Math.min(8,Math.floor(wins.length/10)));
  const windows=[]; const first=wins.slice(0,ws);
  for(let i=0;i<Math.min(ws,wins.length)-2;i++) windows.push(first);
  for(let i=0;i+ws<=wins.length;i++) windows.push(wins.slice(i,i+ws));
  const sd=a=>{const m=a.reduce((x,y)=>x+y,0)/a.length;return Math.sqrt(a.reduce((x,y)=>x+(y-m)**2,0)/a.length);};
  const weights=windows.map(w=>Math.max(0.5,Math.min(12,sd(w))));
  const res={};
  for(const col of ['w','b']){
    let sw=0,swa=0,hs=0,cnt=0;
    moves.forEach((m,idx)=>{ if(m.color!==col) return;
      const a=Math.max(0,Math.min(100,103.1668100711649*Math.exp(-0.04354415386753951*(m.wb-m.wa))-3.166924740191411+1));
      m.acc=a; const w=weights[idx]??1; sw+=w; swa+=a*w; hs+=1/Math.max(a,0.5); cnt++;
    });
    res[col]= cnt? Math.max(0,Math.min(100,((swa/sw)+(cnt/hs))/2)) : null;
  }
  return res;
}
function estRating(acc){
  if(acc==null) return null;
  const pts=[[0,100],[40,250],[50,400],[60,700],[70,1050],[80,1500],[85,1800],[90,2200],[94,2550],[97,2850],[99,3100],[100,3250]];
  for(let i=1;i<pts.length;i++) if(acc<=pts[i][0]){const [a0,r0]=pts[i-1],[a1,r1]=pts[i];return Math.round((r0+(r1-r0)*(acc-a0)/(a1-a0))/50)*50;}
  return 3250;
}

/* ================= Motore Stockfish 19 ================= */
const FULL_PARTS=7, FULL_SIZE=99169054;
function idb(){return new Promise((res,rej)=>{const r=indexedDB.open('sf19',1);r.onupgradeneeded=()=>r.result.createObjectStore('f');r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);});}
async function idbGet(k){try{const d=await idb();return await new Promise(res=>{const t=d.transaction('f').objectStore('f').get(k);t.onsuccess=()=>res(t.result||null);t.onerror=()=>res(null);});}catch{return null}}
async function idbPut(k,v){try{const d=await idb();await new Promise(res=>{const t=d.transaction('f','readwrite');t.objectStore('f').put(v,k);t.oncomplete=res;t.onerror=res;});}catch{}}

async function fetchWithProgress(url, onBytes){
  const r=await fetch(url); if(!r.ok) throw new Error('HTTP '+r.status+' su '+url);
  if(!r.body){const b=await r.arrayBuffer();onBytes(b.byteLength);return b;}
  const rd=r.body.getReader(); const chunks=[];
  for(;;){const {done,value}=await rd.read(); if(done)break; chunks.push(value); onBytes(value.byteLength);}
  return new Blob(chunks);
}
const wasmUrls={};
async function wasmUrl(kind, onProg){
  if(wasmUrls[kind]) return wasmUrls[kind];
  return wasmUrls[kind]=(async()=>{
    let blob;
    if(kind==='full'){
      blob = await idbGet('sf19-full-v1');
      if(!blob){
        let got=0; const parts=[];
        for(let p=0;p<FULL_PARTS;p++) parts.push(await fetchWithProgress(`sf19-nnue.part${p}.wasm`, n=>{got+=n;onProg?.(got/FULL_SIZE, got);}));
        blob=new Blob(parts,{type:'application/wasm'});
        if(blob.size!==FULL_SIZE) throw new Error('Download del motore incompleto');
        idbPut('sf19-full-v1', blob);
      }
    } else blob = await fetchWithProgress('stockfish-19-lite-single.wasm', ()=>{});
    return URL.createObjectURL(new Blob([blob],{type:'application/wasm'}));
  })().catch(e=>{ delete wasmUrls[kind]; throw e; });
}
const helpers=[];
async function runPool(pool, tasks, fn, stopped=()=>job?.cancel){
  let next=0;
  await Promise.all(pool.map(async e=>{ while(next<tasks.length && !stopped()){ const t=tasks[next++]; await fn(e,t); } }));
}
/** Motori dedicati all'analisi (il motore principale resta libero per l'analisi dal vivo e il coach). */
async function getPool(kind, onProg){
  const hc=navigator.hardwareConcurrency||4, mobile=matchMedia('(max-width:700px)').matches;
  const N = kind==='full' ? (((navigator.deviceMemory||8)>=8 && hc>=6)?2:1) : Math.max(1,Math.min(mobile?3:4, hc-1));
  await wasmUrl(kind, onProg);
  return Promise.all(Array.from({length:N},(_,k)=>{ helpers[k] ??= new Engine(); return helpers[k].load(kind,null,kind==='full'?64:16).then(()=>helpers[k]); }));
}
class Engine{
  constructor(){this.w=null;this.kind=null;this.listeners=[];this.tok=0;this.active=false;this.chain=Promise.resolve();}
  async load(kind, onProg, hashMB){
    if(this.w && this.kind===kind) return;
    this.terminate();
    const url = await wasmUrl(kind, onProg);
    const js = kind==='full'?'stockfish-19-single.js':'stockfish-19-lite-single.js';
    this.w = new Worker(js+'#'+encodeURIComponent(url));
    this.kind=kind;
    this.w.onmessage=e=>{ if(typeof e.data!=='string') return; for(const l of [...this.listeners]) l(e.data); };
    await new Promise((res,rej)=>{
      const to=setTimeout(()=>rej(new Error('Il motore non risponde')),90000);
      this.w.onerror=ev=>{clearTimeout(to);rej(new Error(ev.message||'Errore del motore'));};
      const f=l=>{ if(l==='uciok'){clearTimeout(to);this.off(f);res();} };
      this.on(f); this.send('uci');
    });
    this.send('setoption name MultiPV value 3');
    this.send('setoption name Hash value '+(hashMB ?? (kind==='full' ? ((navigator.deviceMemory||8)>=4?128:32) : 64)));
    this.send('ucinewgame');
    await this.ready();
  }
  on(f){this.listeners.push(f)} off(f){this.listeners=this.listeners.filter(x=>x!==f)}
  send(c){this.w.postMessage(c)}
  ready(){return new Promise(res=>{const f=l=>{if(l==='readyok'){this.off(f);res();}};this.on(f);this.send('isready');});}
  search(fen, go, onInfo){
    const tok=++this.tok;
    if(this.active) this.send('stop');
    const run=this.chain.then(()=>{
      if(tok!==this.tok||!this.w) return null;
      return new Promise(res=>{
        this.active=true; const lines={};
        const sorted=()=>Object.keys(lines).sort((a,b)=>a-b).map(k=>lines[k]);
        const f=l=>{
          if(l.startsWith('info') && l.includes(' pv ') && !/(lower|upper)bound/.test(l)){
            const mp=+(l.match(/ multipv (\d+)/)||[0,1])[1]; const sc=l.match(/ score (cp|mate) (-?\d+)/); const d=+(l.match(/ depth (\d+)/)||[0,0])[1];
            if(sc){ lines[mp]={d, s: sc[1]==='cp'?{cp:+sc[2]}:{mate:+sc[2]}, pv:l.split(' pv ')[1].trim().split(' ').slice(0,12)}; onInfo?.(d, sorted()); }
          } else if(l.startsWith('bestmove')){ this.off(f); this.active=false; res(sorted()); }
        };
        this.on(f);
        this.send('position fen '+fen);
        this.send(go);
      });
    });
    this.chain=run.catch(()=>{});
    return run;
  }
  analyze(fen, depth, movetime, onInfo){ return this.search(fen, `go depth ${depth} movetime ${movetime}`, d=>onInfo?.(d)); }
  halt(){ this.tok++; if(this.active&&this.w) this.send('stop'); }
  stop(){ this.halt(); }
  terminate(){ if(this.w){this.w.terminate();this.w=null;this.kind=null;} this.active=false; this.chain=Promise.resolve(); }
}
const engine=new Engine();
let engLoading=null;
function ensureEngine(onStatus){
  if(engine.w) return Promise.resolve(true);
  if(!engLoading) engLoading=(async()=>{
    try{ await engine.load(prefs.engine,(f)=>onStatus?.(`Scarico Stockfish 19 completo… ${Math.round(f*100)}%`)); }
    catch(e){ if(prefs.engine!=='full') return false; try{ await engine.load('lite'); }catch{ return false; } }
    return true;
  })().finally(()=>{engLoading=null;});
  return engLoading;
}

/* ================= Stato UI ================= */
const $=s=>document.getElementById(s);
// archivio locale con memoria: ogni chiave si legge e si converte una sola volta (prima veniva riconvertita a ogni lettura)
const STORE_CACHE=new Map();
// cache del JSON già letto: si rilegge solo se il testo salvato è cambiato (confronto di stringhe, molto più rapido del parse)
const store={get(k){ let raw=null; try{ raw=localStorage.getItem(k); }catch{} const c=STORE_CACHE.get(k); if(c&&c.raw===raw) return c.v; let v=null; try{ v=JSON.parse(raw); }catch{} STORE_CACHE.set(k,{raw,v}); return v; },
  set(k,v){ const raw=JSON.stringify(v); STORE_CACHE.set(k,{raw,v}); try{ localStorage.setItem(k,raw); }catch{} }};
let R=null, ply=0, flipped=false, tab='sum', view='review', job=null;
let X=null, SEL=null; // X = esplorazione (varianti, Riprova, Migliore)
let P=null, playEngine=null; // P = partita in corso contro Stockfish
let T=null; const TRAIN_BOARD=new Set(['puzzle','rush','coords']);
const START_FEN='rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
let E=null; // partita del circolo inserita mossa per mossa
const curFen=()=>view==='enter'&&E?E.c.fen():TRAIN_BOARD.has(view)?(T?.c?T.c.fen():START_FEN):view==='play'&&P?P.c.fen():X?X.fens[X.fens.length-1]:(R?R.fens[ply]:new Chess().fen());
const prefs = Object.assign({engine:'lite', depth:'std'}, store.get('prefs')||{});
if(!prefs.v2){ prefs.engine='lite'; prefs.depth='std'; prefs.v2=true; store.set('prefs',prefs); }
const DEPTHS={fast:{d:13,t:800,n:'Rapida',s:'prof. 13'},std:{d:16,t:2000,n:'Standard',s:'prof. 16'},deep:{d:20,t:6000,n:'Profonda',s:'prof. 20'},max:{d:24,t:15000,n:'Massima',s:'prof. 24'}};

/* ---- scacchiera ---- */
const FILES='abcdefgh';
function sqXY(sq){const f=FILES.indexOf(sq[0]),r=+sq[1]-1;return flipped?[7-f,r]:[f,7-r];}
function buildSquares(){
  const el=$('squares'); el.innerHTML='';
  for(let y=0;y<8;y++)for(let x=0;x<8;x++){
    const f=flipped?7-x:x, r=flipped?y:7-y; const sq=FILES[f]+(r+1);
    const d=document.createElement('div'); d.className='sq '+((f+r)%2?'l':'d'); d.dataset.sq=sq;
    d.innerHTML='<div class="hl"></div>'+(x===0?`<span class="co r">${r+1}</span>`:'')+(y===7?`<span class="co f">${FILES[f]}</span>`:'');
    el.appendChild(d);
  }
}
const pieceEls={};
const YELLOW_CLS=new Set(['best','excellent','good','book','forced']);
function renderBoard(animate){
  const frozenB = TRAIN_BOARD.has(view)&&T?.frozen;
  const pos=new Chess(frozenB ? T.frozen : TRAIN_BOARD.has(view)&&T?.showFen&&T.state==='memo' ? T.showFen : curFen());
  let mv=null, cls=null, arrow=null, acol='var(--arrow)', threat=null;
  if(view==='enter'&&E){ const h=E.c.history({verbose:true}); mv=h[h.length-1]||null; }
  else if(TRAIN_BOARD.has(view)){ if(T?.c&&!frozenB){ const h=T.c.history({verbose:true}); mv=h[h.length-1]||T.lastMv||null; if(mv&&T.mark&&T.mark.sq===mv.to) cls=T.mark.cls; }
    if(T?.arrowU){ arrow=T.arrowU; acol=T.arrowC||'var(--arrow)'; } }
  else if(view==='play'&&P){ const h=P.c.history({verbose:true}); mv=h[h.length-1]||null; }
  else if(X){
    mv=X.moves[X.moves.length-1]||null;
    if(X.result&&!X.result.pending&&X.moves.length===1) cls=X.result.cls;
    else if(X.mode==='best'&&X.moves.length===1) cls='best';
    const top=X.live?.lines?.[0];
    if(top?.pv?.[0] && (X.mode!=='retry'||(X.result&&!X.result.pending))){ arrow=top.pv[0]; acol='var(--arrow-live)'; }
  } else if(R&&ply>0){
    mv=R.hist[ply-1]; const m=R.moves[ply-1]; cls=m.cls;
    if(m.bestUci && !['best','book','forced','brilliant','great'].includes(m.cls)) arrow=m.bestUci;
    if(['inaccuracy','mistake','miss','blunder'].includes(m.cls)) threat=R.an[ply]?.[0]?.pv?.[0]||null;
  }
  const pl=$('pieces'); pl.innerHTML=''; for(const k in pieceEls) delete pieceEls[k];
  const recallPlace = TRAIN_BOARD.has(view)&&T?.task==='recall'&&T.state==='place';
  const plist = recallPlace ? Object.entries(T.placed).map(([square,pc])=>({square,color:pc[0],type:pc[1]})) : pos.board().flat().filter(Boolean);
  for(const p of plist){
    const e=document.createElement('div'); e.className='pc';
    e.style.backgroundImage=`url("${window.PIECES[p.color+p.type]}")`;
    const [x,y]=sqXY(p.square);
    const rk = mv && /[kq]/.test(mv.flags) ? (mv.color==='w'?(mv.flags.includes('k')?['h1','f1']:['a1','d1']):(mv.flags.includes('k')?['h8','f8']:['a8','d8'])) : null;
    const fromSq = mv && p.square===mv.to ? mv.from : rk && p.square===rk[1] ? rk[0] : null;
    if(animate && fromSq){
      const [fx,fy]=sqXY(fromSq); e.style.transform=`translate(${fx*100}%,${fy*100}%)`;
      pl.appendChild(e); e.getBoundingClientRect(); e.classList.add('anim');
      e.style.transform=`translate(${x*100}%,${y*100}%)`;
    } else { e.style.transform=`translate(${x*100}%,${y*100}%)`; pl.appendChild(e); }
    pieceEls[p.square]=e;
  }
  document.querySelectorAll('#squares .hl').forEach(h=>h.style.background='');
  document.querySelectorAll('#squares .mk').forEach(x=>x.remove());
  const setHl=(s,c)=>{const h=document.querySelector(`#squares [data-sq="${s}"] .hl`); if(h) h.style.background=c;};
  if(mv){ const c = cls && !YELLOW_CLS.has(cls) ? hexA(CL[cls].c,.5) : 'rgba(255,255,51,.5)'; setHl(mv.from,c); setHl(mv.to,c); }
  if(X?.hint) setHl(X.hint,'rgba(92,139,176,.8)');
  if(TRAIN_BOARD.has(view)&&T?.hintSq) setHl(T.hintSq,'rgba(92,139,176,.8)');
  if(TRAIN_BOARD.has(view)&&T?.task==='hawk'){
    if(T.check){ for(const s of T.answer) setHl(s, T.marks.has(s)?'rgba(129,182,76,.85)':'rgba(224,80,60,.8)'); for(const s of T.marks) if(!T.answer.includes(s)) setHl(s,'rgba(255,164,89,.85)'); }
    else for(const s of T.marks) setHl(s,'rgba(92,139,176,.85)'); }
  if(view==='coords'&&T?.flash) setHl(T.flash.sq, T.flash.ok?'rgba(129,182,76,.85)':'rgba(224,80,60,.8)');
  { const bp=$('bprompt'); bp.hidden=!(view==='coords'&&T?.started&&!T.over); if(!bp.hidden) bp.textContent=T.target; boardEl.classList.toggle('nocoords', view==='coords'); }
  if(TRAIN_BOARD.has(view)&&T?.task==='recall'&&T.res){ for(const s of T.res.missing) setHl(s,'rgba(224,80,60,.75)'); for(const s of T.res.wrong) if(!T.res.missing.includes(s)) setHl(s,'rgba(255,164,89,.8)'); }
  if(!recallPlace && pos.inCheck()){ const k=pos.board().flat().find(q=>q&&q.type==='k'&&q.color===pos.turn()); if(k) setHl(k.square,'radial-gradient(circle, rgba(255,40,40,.95) 0%, rgba(231,0,0,.55) 40%, rgba(169,0,0,0) 78%)'); }
  $('pieces').style.visibility = (TRAIN_BOARD.has(view)&&T?.blindHidden) ? 'hidden' : '';
  if(SEL){ setHl(SEL.from,'rgba(255,255,51,.55)');
    if(!(TRAIN_BOARD.has(view)&&(T?.blindHidden||T?.frozen))) for(const s of SEL.targets){ const el=document.querySelector(`#squares [data-sq="${s}"]`); const d=document.createElement('div'); d.className='mk '+(SEL.caps.has(s)?'ring':'dot'); el.appendChild(d); } }
  const badge=$('badge'); badge.innerHTML=''; badge.className='badge';
  if(mv&&cls){ const [x,y]=sqXY(mv.to); badge.style.transform=`translate(${x*100}%,${y*100}%)`; badge.innerHTML=icon(cls,20); if(animate) badge.classList.add('pop'); }
  if(TRAIN_BOARD.has(view)&&T?.vmark) for(const [sq,c] of Object.entries(T.vmark)) setHl(sq,c);
  if(TRAIN_BOARD.has(view)&&(T?.task==='struct'||T?.task==='mental')&&T.state==='tap') for(const sq of T.marks) setHl(sq,'rgba(92,139,176,.85)');
  $('arrows').innerHTML = (TRAIN_BOARD.has(view)&&T?.arrowsList ? T.arrowsList.map(a=>numArrow(a.u,a.c,a.n)).join('') : '') + (threat ? arrowSVG(threat.slice(0,2),threat.slice(2,4),'var(--arrow-threat)') : '') + (arrow ? arrowSVG(arrow.slice(0,2),arrow.slice(2,4),acol) : '');
  renderEvalBar();
}
function hexA(hex,a){const n=parseInt(hex.slice(1),16);return `rgba(${n>>16},${(n>>8)&255},${n&255},${a})`;}
function numArrow(u,color,label){
  const [x,y]=sqXY(u.slice(0,2));
  return arrowSVG(u.slice(0,2),u.slice(2,4),color)+(label!=null?`<g><circle cx="${x+.2}" cy="${y+.2}" r=".19" fill="${color}" stroke="#fff" stroke-width=".03"/><text x="${x+.2}" y="${y+.21}" text-anchor="middle" dominant-baseline="central" font-family="Figtree,Arial,sans-serif" font-weight="900" font-size=".24" fill="#fff">${label}</text></g>`:'');
}
function arrowSVG(a,b,color){
  const [x1,y1]=sqXY(a),[x2,y2]=sqXY(b);
  const cx1=x1+.5,cy1=y1+.5,cx2=x2+.5,cy2=y2+.5; const dx=cx2-cx1,dy=cy2-cy1,len=Math.hypot(dx,dy),ux=dx/len,uy=dy/len;
  const head=.42, hw=.27, sw=.17;
  const ex=cx2-ux*head, ey=cy2-uy*head, px=-uy, py=ux;
  const sx=cx1+ux*.2, sy=cy1+uy*.2;
  return `<g fill="${color}" opacity=".9"><polygon points="${sx+px*sw/2},${sy+py*sw/2} ${ex+px*sw/2},${ey+py*sw/2} ${ex+px*hw},${ey+py*hw} ${cx2-ux*.05},${cy2-uy*.05} ${ex-px*hw},${ey-py*hw} ${ex-px*sw/2},${ey-py*sw/2} ${sx-px*sw/2},${sy-py*sw/2}"/></g>`;
}
function currentEval(){
  if(X){ const fen=curFen(), p=new Chess(fen); if(p.isCheckmate()) return {mate:0,mated:p.turn()}; if(p.isGameOver()) return {cp:0};
    const l=X.live?.lines?.[0]; return l&&X.live.fen===fen ? scoreWhite(l,p.turn()) : null; }
  return R?R.evals[ply]:null;
}
function renderEvalBar(){
  const bar=$('evalbar'); bar.classList.toggle('flipped',flipped);
  const noBar = view==='play'||view==='enter'||TRAIN_BOARD.has(view); bar.style.visibility = noBar ? 'hidden' : ''; if(noBar) return;
  let sw={cp:0};
  const ce=currentEval(); if(ce) sw=ce; else if(X) return;
  let h;
  if(sw.mate!==undefined){ h = sw.mate===0 ? (sw.mated==='w'?0:100) : (sw.mate>0?100:0); }
  else { const v=Math.max(-800,Math.min(800,sw.cp)); h=50+50*(2/(1+Math.exp(-0.0045*v))-1); h=Math.max(4,Math.min(96,h)); }
  $('evalfill').style.height=h+'%';
  let txt; if(sw.mate!==undefined) txt = sw.mate===0? (sw.mated==='w'?'0-1':'1-0') : 'M'+Math.abs(sw.mate); else txt=Math.abs(sw.cp/100).toFixed(1);
  const whiteAhead = sw.mate!==undefined ? (sw.mate===0? sw.mated==='b' : sw.mate>0) : sw.cp>=0;
  // l'etichetta sta dalla parte del giocatore in vantaggio
  const whiteAtBottom=!flipped;
  $('evlab-b').textContent = (whiteAhead===whiteAtBottom)?txt:'';
  $('evlab-t').textContent = (whiteAhead!==whiteAtBottom)?txt:'';
  $('evlab-b').style.color = whiteAtBottom? '#403d39':'#fff';
  $('evlab-t').style.color = whiteAtBottom? '#fff':'#403d39';
}

/* ---- giocatori ---- */
function clockAt(color){
  if(!R) return null; const p=X?X.base:ply;
  for(let j=p;j>=1;j--) if(R.hist[j-1].color===color && R.clocks[j]!=null) return R.clocks[j];
  return R.clockBase;
}
function playerHTML(color){
  const h=R?.headers||{}; const nm=v=>v&&v!=='?'?v:null; const name = color==='w'?(nm(h.White)||'Bianco'):(nm(h.Black)||'Nero');
  const el = color==='w'?h.WhiteElo:h.BlackElo;
  const acc = R?.acc?.[color];
  const kingImg = window.PIECES[color+'k'];
  const clk = fmtClock(clockAt(color));
  const toMove = new Chess(curFen()).turn()===color;
  return `<div class="avatar"><img src="${kingImg}" alt=""></div><div class="pname">${esc(name)}${el&&el!=='?'?`<span class="prating">(${esc(el)})</span>`:''}</div>
    <div class="pright">${acc!=null?`<div class="pacc ${color}">${acc.toFixed(1)}</div>`:''}${clk?`<div class="pclock${toMove?' on':''}">${clk}</div>`:''}</div>`;
}
function trainBar(color){ const s=tstats(), me=T?.p?solverColor(T.p):'w';
  const name = view==='coords' ? (color==='w'?'Coordinate':'') : color===me ? `Tu <span class="prating">(${s.rating})</span>` : (T?.mode==='mistakes'?'Dalla tua partita':'Puzzle');
  return name?`<div class="avatar"><img src="${window.PIECES[color+'k']}" alt=""></div><div class="pname">${name}</div>`:''; }
function enterBar(color){ const me=E?.me===color; return `<div class="avatar"><img src="${window.PIECES[color+'k']}" alt=""></div><div class="pname">${me?'Tu':esc(E?.opp||'Avversario')}</div>`; }
function renderPlayers(){ const f=view==='enter'?enterBar:TRAIN_BOARD.has(view)?trainBar:view==='play'&&P?playBar:playerHTML; $('ptop').innerHTML=f(flipped?'w':'b'); $('pbot').innerHTML=f(flipped?'b':'w'); }
function playBar(color){
  const me=color===P.me, now=performance.now(), r=P.clock.remaining(color,now);
  let mat=0; for(const q of P.c.board().flat()) if(q&&q.type!=='k') mat+=(q.color===color?1:-1)*VAL[q.type];
  const name = me ? 'Tu' : `Stockfish 19 · ${levelName(P.elo)}`;
  const elo = me ? '' : `<span class="prating">(${P.elo>=SF_MAX?'max':P.elo})</span>`;
  const on = !P.over && P.clock.running && P.clock.turn===color;
  return `<div class="avatar"><img src="${window.PIECES[color+'k']}" alt=""></div><div class="pname">${name}${elo}${mat>0?`<span class="mat">+${mat}</span>`:''}</div>
    <div class="pright">${r!=null?`<div class="pclock${on?' on':''}${r<20000?' low':''}" id="clk-${color}">${fmt(r)}</div>`:''}</div>`;
}
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ---- pannello ---- */
function setTab(t){ tab=t; document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab===t)); renderPanel(); }
const PAGES={home:1, tactics:1, maestro:1, games:1, progressp:1, rep:1};
function navSection(){
  if(PAGES[view]) return {progressp:'progress'}[view]||view;
  if(view==='train') return 'train';
  if(TRAIN_BOARD.has(view)) return T?.intense||T?.wp||T?.tacLoop||SESS?.tac?'tactics':T?.repDrill?'rep':T?.labItem||T?.gameItem&&!T?.sessItem?'maestro':'train';
  if(view==='review') return 'maestro';
  return 'games';
}
function navTo(sec){
  try{ flushPending(); }catch{} stopTrain(); clearInterval(examTimer); document.querySelector('.gameover')?.remove(); document.querySelector('.warnbox')?.remove();
  X=null; SEL=null; engine.halt(); if(SESS&&sec!=='train') SESS=null;
  if(sec==='train'){ T=null; flipped=false; return enterTrain('train'); }
  T=null; flipped=false; view={home:'home',tactics:'tactics',maestro:'maestro',games:'games',progress:'progressp',rep:'rep'}[sec]||'home';
  PG={...PG, open:null}; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{}
}
let PG={acadSub:'tattica', maestroTab:'errori', open:null};
function renderPanel(){
  const body=$('pbody');
  document.body.classList.toggle('page', !!PAGES[view]||['train','new','playsetup'].includes(view));
  document.querySelectorAll('#nav [data-nav]').forEach(b=>b.setAttribute('aria-current', b.dataset.nav===navSection()?'page':'false'));
  if(PAGES[view]){ $('tabs').hidden=true; $('controls').hidden=true; $('mcoach').hidden=true; $('btn-new').hidden=true; $('ptitle').textContent={home:'Scacchi SF19',tactics:'Tattica',maestro:'Il mio maestro',games:'Partite',progressp:'Progressi',rep:'Repertorio'}[view]; return renderPage(body); }
  $('tabs').hidden = view!=='review';
  $('controls').hidden = view!=='review';
  if(view!=='review') renderMobileCoach();
  const playing=(view==='play'||view==='playsetup');
  const mode = playing ? 'play' : (view==='train'||TRAIN_BOARD.has(view)) ? 'train' : 'review';
  document.querySelectorAll('#modes [data-mode]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.mode===mode));
  $('btn-play').textContent = playing ? 'Revisione' : 'Gioca';
  $('btn-new').hidden = mode!=='review';
  $('ptitle').innerHTML = mode==='play' ? 'Gioca' : mode==='train' ? 'Allenamento' : 'Revisione<span class="long"> partita</span>';
  if(view==='enter') return renderEnter(body);
  if(view==='train') return renderTrainHub(body);
  if(TRAIN_BOARD.has(view)) return renderTrain(body);
  if(view!=='play') document.querySelector('.gameover')?.remove();
  if(view==='playsetup') return renderPlaySetup(body);
  if(view==='play') return renderPlay(body);
  if(view==='new') return renderNew(body);
  if(view==='progress') return renderProgress(body);
  if(!R){ body.innerHTML=''; return; }
  if(tab==='sum'&&!X) renderSummary(body); else renderMoves(body);
  renderPlayers();
  renderMobileCoach();
}
const isMobile=()=>matchMedia('(max-width:900px)').matches;
function renderMobileCoach(){
  const m=isMobile(), el=$('mcoach');
  const showT = m && TRAIN_BOARD.has(view);
  const show = showT || (m && view==='review' && R && (tab==='rev'||X));
  el.hidden=!show; el.innerHTML = showT ? trainCoach() : show ? coachHTML() : '';
  document.body.classList.toggle('m-noboard', m && view!=='play' && view!=='enter' && !TRAIN_BOARD.has(view) && (view!=='review' || (tab==='sum'&&!X)));
}
function bubble(title, body, btns, ev){
  if(T?.intense&&INT) body=intStrip()+(body||'');
  return `<div class="coach"><div class="face">${coachFace()}</div><div class="bubble"><div class="ctitle">${title}${ev||''}</div>${body||''}${btns?`<div class="cbtns">${btns}</div>`:''}</div></div>`;
}
const cdesc=s=>s?`<div class="cdesc">${s}</div>`:'';
function coachHTML(){
  if(X) return coachExplore();
  if(ply===0) return bubble('<span class="t">Pronto a rivedere la partita</span>', cdesc('Usa le frecce, tocca una mossa, oppure muovi i pezzi sulla scacchiera per provare varianti con Stockfish 19.'));
  const m=R.moves[ply-1]; const ev=R.evals[ply];
  const whiteEv = ev.mate!==undefined ? (ev.mate===0? ev.mated==='b' : ev.mate>0) : ev.cp>=0;
  const evTxt = ev.mate===0 ? 'Matto' : fmtEval(ev);
  const sideMate = R.evals[ply].mate!==undefined && (m.color==='w'?R.evals[ply].mate>0:R.evals[ply].mate<0);
  let desc='';
  if(m.cls==='book' && m.bookName) desc=`${esc(m.bookName[1])} <span style="opacity:.6">(${m.bookName[0]})</span>`;
  else if(m.checkmate) desc='Scacco matto. Partita finita.';
  else if(m.mateBefore && !['best','brilliant','great'].includes(m.cls) && !sideMate) desc=`C’era un matto in ${m.mateBefore}.`;
  else if(m.oppMate) desc=`Adesso l’avversario ha matto in ${m.oppMate}.`;
  else if(m.cls==='brilliant') desc = m.sac ? `Sacrifica ${({n:'il cavallo',b:'l’alfiere',r:'la torre',q:'la donna'})[m.sac.piece]||'un pezzo'} in ${m.sac.sq}: l’avversario può ${/[rq]/.test(m.sac.piece)?'prenderla':'prenderlo'}, ma è la mossa più forte e non serviva una mossa più semplice per vincere.` : 'Un sacrificio corretto: la mossa più forte della posizione.';
  else if(m.cls==='great') desc='L’unica mossa che tiene la posizione.';
  else if(m.cls==='miss') desc='L’avversario aveva sbagliato, ma l’occasione non è stata sfruttata.';
  else if(m.cls==='forced') desc='Era l’unica mossa legale.';
  const bad = ['inaccuracy','mistake','miss','blunder'].includes(m.cls);
  if(!desc) desc = bad ? moveReport(ply).why : ideasText(R.fens[ply-1], m.from+m.to+(R.hist[ply-1].promotion||''), ply);
  const showBest = m.bestSan && !['best','book','forced','brilliant'].includes(m.cls);
  const bestIdea = showBest ? moveIdeas(R.fens[ply-1], m.bestUci, ply) : [];
  const best = showBest ? `<div class="cbest">${icon('best',18)}<span><b>${fig(m.bestSan)}</b> era la mossa migliore${bestIdea.length?': '+bestIdea.join(' e '):''}</span></div>` : '';
  const thr = bad && R.an[ply]?.[0]?.pv?.[0] ? `<div class="cthreat"><i></i><span>Minaccia: ${fig(uciToSan(R.fens[ply], R.an[ply][0].pv[0]))}</span></div>` : '';
  const btns = `<button type="button" class="cbtn" data-act="lab-add" title="Trasforma questa posizione in un esercizio">＋ Laboratorio</button>`+(showBest?`<button type="button" class="cbtn" data-act="best">${icon('best',16)} Migliore</button>`:'')+(bad?`<button type="button" class="cbtn g" data-act="retry">↻ Riprova</button>`:'')+(SAMPLE&&!R.exp?.[ply]?`<button type="button" class="cbtn" data-act="explain">${SPARK} Spiegami</button>`:'');
  return bubble(`${icon(m.cls,24)}<span class="t">${fig(m.san)} ${PHRASE[m.cls]}</span>`, cdesc(desc)+best+thr+(bad?etypeHTML(ply):'')+causeHTML(`${R.pgn.length}:${ply}`, bad && isMine(m.color))+explainHTML(), btns, `<span class="ceval ${whiteEv?'w':'b'}">${evTxt}</span>`);
}
function moveErrKind(rv, i){ // i = indice della semimossa (1 = prima)
  const m=rv.moves[i-1], h=rv.hist[i-1], b=rv.an[i-1]?.[0], r=rv.an[i]?.[0];
  if(!b?.pv?.length) return null;
  const o={fen:rv.fens[i-1], played:h.from+h.to+(h.promotion||''), bestPv:b.pv, replyPv:r?.pv||[], bestMate:b.s.mate>0, replyMate:r?.s?.mate>0,
    phase:m.phase, wb:m.wb, bestMateIn:b.s.mate>0?b.s.mate:null, replyMateIn:r?.s?.mate>0?r.s.mate:null};
  const k=errorKind(o); return {...k, ...errorCause(o,k)};
}
function etypeHTML(i){
  R.etype ??= {}; const e = R.etype[i] ??= moveErrKind(R, i); if(!e) return '';
  const [lab,...rest]=ERR_TEXT[e.code].split(': '); const mt=e.code==='missedTactic'&&e.motifs.length?` Motivo: ${e.motifs.map(x=>(THEME_NAMES[x]||x).toLowerCase()).join(', ')}.`:'';
  const tx=rest.join(': ');
  return `<div class="etype ${e.kind==='strategy'?'strat':''}"><b>${CAUSE_NAMES[e.cause]||lab} · causa probabile</b>${tx.charAt(0).toUpperCase()+tx.slice(1)}${mt}${e.evidence?.length?` Indizi: ${esc(e.evidence.join('; '))}.`:''}</div>`;
}
function coachExplore(){
  const r=X.result, exitB=`<button type="button" class="cbtn" data-act="exit">Torna alla partita</button>`;
  if(X.mode==='retry'){
    const m=R.moves[X.target];
    if(!X.moves.length) return bubble(`${icon(m.cls,24)}<span class="t">Trova una mossa migliore di ${fig(m.san)}</span>`, cdesc('Muovi un pezzo sulla scacchiera.'),
      `<button type="button" class="cbtn" data-act="hint">Suggerimento</button><button type="button" class="cbtn" data-act="solution">Soluzione</button>`+exitB);
    if(!r||r.pending) return bubble(`<span class="t">Valuto ${fig(X.moves[0].san)}…</span>`, cdesc(esc(r?.msg||'Stockfish 19 sta calcolando.')));
    return bubble(`${icon(r.cls,24)}<span class="t">${fig(X.moves[0].san)} ${PHRASE[r.cls]}</span>`, cdesc(r.msg),
      r.ok ? `<button type="button" class="cbtn g" data-act="exit">Continua</button>` : `<button type="button" class="cbtn g" data-act="retry">↻ Riprova</button><button type="button" class="cbtn" data-act="solution">Soluzione</button>`);
  }
  if(X.mode==='best'){
    const line=R.an[X.base]?.[0]?.pv||[];
    return bubble(`${icon('best',24)}<span class="t">${fig(X.moves[0].san)} è la mossa migliore</span>`, cdesc('Linea: '+fig(pvToSan(R.fens[X.base],line,10))), exitB);
  }
  const ucis=X.moves.map(m=>m.from+m.to+(m.promotion||''));
  return bubble('<span class="t">Analisi libera</span>', cdesc(ucis.length?'Variante: '+fig(pvToSan(X.fens[0],ucis,99)):'Muovi i pezzi per esplorare.'), exitB);
}
function coachFace(){return `<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true"><path fill="#fff" d="M12 2a5 5 0 0 1 3.6 8.5H17a1 1 0 0 1 0 2h-1.3l1.2 6.5H18a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H6a1 1 0 0 1-1-1v-1a1 1 0 0 1 1-1h1.1l1.2-6.5H7a1 1 0 0 1 0-2h1.4A5 5 0 0 1 12 2z"/></svg>`;}
/** Etichetta di una linea rispetto alla migliore (perdita in probabilità di vittoria per chi muove). */
function lineLabel(l, best){ if(!best||l===best) return ['Migliore','g']; const d=winOf(best.s)-winOf(l.s); return d<=2?['Buona alternativa','g']:d<=5?['Giocabile','b']:d<=10?['Imprecisa','a']:['Errore','r']; }
function lineRow(l,fen,best){
  const sw=scoreWhite(l,new Chess(fen).turn()); const wa=sw.mate!==undefined?sw.mate>0:sw.cp>=0; const lb=lineLabel(l,best);
  return `<div class="line"><span class="ev ${wa?'w':'b'}">${fmtEval(sw)}</span><span class="pv">${fig(pvToSan(fen,l.pv))}</span>${best?`<span class="chip2 ${lb[1]}" style="margin-left:auto">${lb[0]}</span>`:''}</div>`;
}
function linesHTML(){
  const ls=R.an[ply]; if(!ls) return '';
  const dep=Math.max(0,...ls.map(l=>l.d||0));
  return `<div class="lbl">Linee del motore · ${esc(R.meta.label)}${dep?` · profondità ${dep}`:''}</div><div class="lines">${ls.map(l=>lineRow(l,R.fens[ply],ls[0])).join('')}</div><div class="hint" style="font-size:12.5px">Valutazioni a profondità limitata: indicano la tendenza, non una verità assoluta. Le etichette confrontano ogni linea con la migliore.</div>`;
}
function liveInner(){
  const L=X?.live; if(!L) return '';
  if(L.loading) return `<div class="lbl">${esc(L.msg||'Avvio Stockfish 19…')}</div>`;
  if(L.over) return `<div class="lbl">${esc(gameStatus(new Chess(curFen())).reason||'Partita finita')}</div>`;
  const fen=curFen();
  return `<div class="lbl">Stockfish 19 ${engine.kind==='full'?'NNUE':'Lite'} · profondità ${L.depth||0}${L.done?'':' …'}</div>
    <div class="lines">${(L.lines||[]).map(l=>lineRow(l,fen,L.lines[0])).join('')||'<div class="line"><span class="pv">Calcolo…</span></div>'}</div>`;
}
function renderLive(){ const el=$('live'); if(el) el.innerHTML=liveInner(); }
function graphHTML(){ return `<div class="graph" id="graph" role="img" aria-label="Grafico della valutazione"></div>`; }
function drawGraph(){
  const el=$('graph'); if(!el||!R) return;
  const W=el.clientWidth||360, H=el.clientHeight||84, n=R.wins.length;
  const x=i=>n>1?i*(W/(n-1)):0;
  const ys=R.evals.map((e,i)=>{let h; if(e.mate!==undefined) h=e.mate===0?(e.mated==='w'?0:100):(e.mate>0?100:0); else {const v=Math.max(-1000,Math.min(1000,e.cp)); h=50+50*(2/(1+Math.exp(-0.004*v))-1);} return H-(h/100)*H;});
  let d=`M0 ${H} `+ys.map((y,i)=>`L${x(i).toFixed(1)} ${y.toFixed(1)}`).join(' ')+` L${W} ${H} Z`;
  let dots='';
  R.moves.forEach(m=>{ if(['brilliant','great','miss','mistake','blunder'].includes(m.cls)) dots+=`<circle cx="${x(m.i)}" cy="${ys[m.i]}" r="3.6" fill="${CL[m.cls].c}" stroke="#262522" stroke-width="1"/>`; });
  el.innerHTML=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none"><path d="${d}" fill="#fff"/><line x1="0" x2="${W}" y1="${H/2}" y2="${H/2}" stroke="#8b8987" stroke-width="1" opacity=".5"/>
    <line x1="${x(ply)}" x2="${x(ply)}" y1="0" y2="${H}" stroke="#81b64c" stroke-width="2"/>${dots}</svg>`;
  el.onclick=e=>{const r=el.getBoundingClientRect();go(Math.round((e.clientX-r.left)/r.width*(n-1)));};
  el.onmousemove=e=>{ const r=el.getBoundingClientRect(); const k=Math.max(0,Math.min(n-1,Math.round((e.clientX-r.left)/r.width*(n-1))));
    let tip=el.querySelector('.gtip'); if(!tip){ tip=document.createElement('div'); tip.className='gtip'; el.appendChild(tip); }
    const m=R.moves[k-1]; tip.innerHTML = m ? `${Math.ceil(k/2)}${m.color==='w'?'.':'…'} ${fig(m.san)} · ${R.evals[k].mate===0?'#':fmtEval(R.evals[k])}` : 'Inizio';
    tip.style.left=Math.min(r.width-tip.offsetWidth-4,Math.max(4,e.clientX-r.left-tip.offsetWidth/2))+'px'; };
  el.onmouseleave=()=>el.querySelector('.gtip')?.remove();
}
function movesHTML(){
  let h='<div class="moves" id="mlist">';
  for(let i=0;i<R.moves.length;i+=2){
    const a=R.moves[i], b=R.moves[i+1];
    const num = Math.floor(i/2)+1;
    h+=`<div class="n">${num}.</div>`+mvBtn(a)+(b?mvBtn(b):'<div></div>');
  }
  return h+'</div>';
}
function mvBtn(m){ const cur = X ? m.i===X.base : m.i===ply; return `<button type="button" class="mv${cur?' cur':''}" data-ply="${m.i}">${icon(m.cls,16,'ic')}<span>${fig(m.san)}</span></button>`; }
function renderMoves(body){
  const keyLeft = !X && R.moves.some(m=>m.i>ply && KEY.has(m.cls));
  const live = X && (X.mode!=='retry' || (X.result&&!X.result.pending));
  body.innerHTML=`<div class="section">${refineHTML()}${isMobile()?'':coachHTML()}${X?(live?`<div id="live" style="display:flex;flex-direction:column;gap:8px">${liveInner()}</div>`:''):linesHTML()}${graphHTML()}
    <div class="mhead"><span class="lbl">Mosse</span>${keyLeft?`<button class="btn-ghost" data-act="key" type="button">Prossimo momento chiave ›</button>`:''}</div>
    ${movesHTML()}<div class="engine-tag">Stockfish 19 · ${esc(R.meta.label)}</div></div>`;
  drawGraph();
  body.querySelectorAll('.mv').forEach(b=>b.onclick=()=>go(+b.dataset.ply));
  const cur=body.querySelector('.mv.cur'), pb=$('pbody');
  if(cur && pb.scrollHeight>pb.clientHeight+4){ const r=cur.getBoundingClientRect(), pr=pb.getBoundingClientRect();
    if(r.bottom>pr.bottom) pb.scrollTop+=r.bottom-pr.bottom+12; else if(r.top<pr.top) pb.scrollTop-=pr.top-r.top+12; }
}
function lessonsHTML(){
  const h=R.headers||{}, me = h.White==='Tu'?'w':h.Black==='Tu'?'b':null;
  const cand=R.moves.filter(m=>['mistake','blunder','miss'].includes(m.cls)&&(!me||m.color===me)).sort((a,b)=>b.loss-a.loss).slice(0,3).sort((a,b)=>a.i-b.i);
  if(!cand.length) return '';
  return `<div class="lbl">${me?'Le tue lezioni':'Lezioni della partita'}</div><div class="lessons">${cand.map(m=>{ const r=moveReport(m.i);
    return `<button type="button" class="lesson" data-goto="${m.i}">${icon(m.cls,22)}<span><b>${Math.ceil(m.i/2)}${m.color==='w'?'.':'…'} ${fig(m.san)}</b> ${r.why||CL[m.cls].n+'.'}<em>${esc(LESSONS[r.kind]||LESSONS.positional)}</em></span></button>`; }).join('')}</div>`;
}
function refineHTML(){ return R?.meta?.refining ? `<div class="refine"><span id="refine-t">${esc(refineState.text)}</span><div class="bar"><i id="refine-b" style="width:${Math.round(refineState.frac*100)}%"></i></div></div>` : ''; }
let refineState={frac:0,text:''};
function updateRefine(){ const tx=$('refine-t'), b=$('refine-b'); if(tx) tx.textContent=refineState.text; if(b) b.style.width=Math.round(refineState.frac*100)+'%'; }
/** Tempo di riflessione e qualità delle decisioni (dai tempi %clk della partita). */
function timeHTML(){
  if(!R?.clocks?.some(x=>x!=null)) return '';
  const h=R.headers||{}, me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null; if(!me) return '';
  const inc=+(String(h.TimeControl||'').split('+')[1]||0), rows=[];
  let prev=R.clockBase;
  for(const m of R.moves){ if(m.color!==me) continue; const c=R.clocks[m.i]; if(c==null||prev==null){ prev=c; continue; }
    rows.push({n:Math.ceil(m.i/2), san:m.san, sec:Math.max(0,prev+inc-c), loss:m.loss||0, cls:m.cls, i:m.i}); prev=c; }
  if(rows.length<5) return '';
  const max=Math.max(...rows.map(r=>r.sec),1), W=300, Hh=70, bw=W/rows.length;
  const col=c=>['mistake','blunder','miss'].includes(c)?'#e0603c':c==='inaccuracy'?'#e3a23a':'#81b64c';
  const fast=rows.filter(r=>r.sec<30), slow=rows.filter(r=>r.sec>=180), avg=a=>a.length?a.reduce((x,r)=>x+r.loss,0)/a.length:null;
  const errs=rows.filter(r=>['mistake','blunder','miss'].includes(r.cls));
  const fmtS=x=>x>=60?`${Math.floor(x/60)}:${String(Math.round(x%60)).padStart(2,'0')}`:`${Math.round(x)} s`;
  return `<div class="lbl">Tempo e qualità delle decisioni</div>
    <svg viewBox="0 0 ${W} ${Hh}" style="width:100%;height:auto" aria-label="Tempo per mossa">${rows.map((r,k)=>`<rect x="${(k*bw+0.5).toFixed(1)}" y="${(Hh-r.sec/max*Hh).toFixed(1)}" width="${Math.max(1,bw-1).toFixed(1)}" height="${Math.max(1,r.sec/max*Hh).toFixed(1)}" fill="${col(r.cls)}"><title>${r.n}. ${r.san}: ${fmtS(r.sec)}</title></rect>`).join('')}</svg>
    <div class="hint">Barre: tempo usato per ogni tua mossa (verde buona, arancione imprecisione, rosso errore). Tempo medio ${fmtS(rows.reduce((a,r)=>a+r.sec,0)/rows.length)}.
    ${fast.length&&slow.length?` Mosse veloci (sotto 30 s): perdita media ${avg(fast).toFixed(1)}%; mosse lunghe (oltre 3 min): ${avg(slow).toFixed(1)}%.`:''}
    ${errs.length?` Errori: ${errs.map(r=>`${r.n}. ${fig(r.san)} dopo ${fmtS(r.sec)}`).join(', ')}.${errs.some(r=>r.sec<30)?' Alcuni errori gravi sono arrivati in pochi secondi: nelle posizioni critiche conviene fermarsi e fare il controllo delle minacce.':''}`:''}</div>`;
}
function renderSummary(body){
  const h=R.headers||{};
  const wn=(h.White&&h.White!=='?')?h.White:'Bianco', bn=(h.Black&&h.Black!=='?')?h.Black:'Nero';
  const rows = ORDER.map(k=>{const a=R.counts.w[k]||0,b=R.counts.b[k]||0;
    return `<div class="c ${a?'':'zero'}" style="${a?`color:${CL[k].c}`:''}">${a}</div><div class="k">${icon(k,22)}<span>${CL[k].n}</span></div><div class="c ${b?'':'zero'}" style="${b?`color:${CL[k].c}`:''}">${b}</div>`;}).join('');
  const res = h.Result && h.Result!=='*' ? h.Result : '';
  body.innerHTML=`<div class="section">
    ${refineHTML()}
    ${R.meta.demo?`<div class="demo"><p>Questa è una partita d’esempio: Morphy contro il Duca di Brunswick, Parigi 1858. Incolla una tua partita per avere la stessa revisione.</p><button class="btn-main" type="button" data-act="new">Analizza una tua partita</button></div>`:''}
    ${coachSummary()}
    ${graphHTML()}
    <div class="accrow">
      <div class="acc w"><span class="nm">${esc(wn)}</span><span class="v">${R.acc.w!=null?R.acc.w.toFixed(1):'–'}</span><span class="s">Precisione</span></div>
      <div class="acc b"><span class="nm">${esc(bn)}</span><span class="v">${R.acc.b!=null?R.acc.b.toFixed(1):'–'}</span><span class="s">Precisione</span></div>
    </div>
    ${timeHTML()}
    ${lessonsHTML()}
    <div class="ctab">${rows}</div>
    <div class="lbl">Fasi della partita</div>
    <div class="ctab ph">${[['open','Apertura'],['mid','Mediogioco'],['end','Finale']].map(([k,n])=>{const a=R.phases.w[k],b=R.phases.b[k];
      const cell=v=>v==null?'<div class="c zero">–</div>':`<div class="c" title="${v.toFixed(1)}">${icon(grade(v),24)}<small>${v.toFixed(0)}</small></div>`;
      return cell(a)+`<div class="k"><span style="min-width:0;text-align:center">${n}</span></div>`+cell(b);}).join('')}</div>
    <div class="meta">${R.opening?`<div>Teoria: <b>${esc(R.opening[1])}</b> (${R.opening[0]})</div>`:''}
      ${res?`<div>Risultato: <b>${res}</b>${h.Event&&h.Event!=='?'?` · ${esc(h.Event)}`:''}${h.Date&&h.Date!=='????.??.??'?` · ${esc(h.Date)}`:''}</div>`:''}
      <div style="margin-top:4px"><span class="chip"><i></i>Stockfish 19 · ${esc(R.meta.label)}</span></div></div>
    <button class="btn-main" id="btn-start" type="button">Inizia revisione</button>
    <div class="toolrow"><button class="btn-ghost" type="button" data-act="copy-pgn">Copia PGN annotato</button>${DL?'<button class="btn-ghost" type="button" data-act="dl-pgn">Scarica .pgn</button>':''}</div>
  </div>`;
  drawGraph();
  $('btn-start').onclick=()=>{ setTab('rev'); go(Math.max(1,ply)); try{ scrollTo(0,0); }catch{} };
}
function coachSummary(){
  const w=R.acc.w,b=R.acc.b; let t;
  const bw=(R.counts.w.blunder||0), bb=(R.counts.b.blunder||0);
  const h=R.headers||{};
  if(w!=null&&b!=null){
    const better = w>b ? ((h.White&&h.White!=='?')?h.White:'Il Bianco') : ((h.Black&&h.Black!=='?')?h.Black:'Il Nero');
    t = Math.abs(w-b)<3 ? 'Partita equilibrata: precisione molto simile per entrambi.' : `${esc(better)} ha giocato con più precisione.`;
    if(R.counts.w.brilliant||R.counts.b.brilliant) t+=' C’è almeno una mossa brillante da vedere.';
    else if(bw+bb) t+=` Errori gravi: ${bw} del Bianco, ${bb} del Nero.`;
  } else t='Partita troppo breve per una valutazione.';
  return `<div class="coach"><div class="face">${coachFace()}</div><div class="bubble"><div class="ctitle"><span class="t">${t}</span></div></div></div>`;
}

/* ---- nuova partita ---- */
let draftPgn = store.get('draft')||'';
function renderNew(body){
  const engOpt=(v,t,s)=>`<label class="opt"><input type="radio" name="eng" value="${v}" ${prefs.engine===v?'checked':''}><span><b>${t}</b><small>${s}</small></span></label>`;
  const dOpt=k=>`<label><input type="radio" name="dep" value="${k}" ${prefs.depth===k?'checked':''}>${DEPTHS[k].n}<small>${DEPTHS[k].s}</small></label>`;
  body.innerHTML=`<div class="section form">
    <label class="h" for="pgn-in">Incolla la partita (PGN)</label>
    <textarea id="pgn-in" placeholder='[Event "Live Chess"]&#10;[White "..."]&#10;&#10;1. e4 e5 2. Nf3 Nc6 ...'>${esc(draftPgn)}</textarea>
    <div class="hint">Da chess.com: apri la partita, tocca <b>Condividi</b> → <b>PGN</b> → <b>Copia</b>, poi incolla qui. Va bene anche solo l’elenco delle mosse.</div>
    <button type="button" class="btn-ghost" data-act="enter-start" style="align-self:flex-start">Partita del circolo: inserisci le mosse sulla scacchiera</button>
    <input type="file" id="pgn-file" accept=".pgn,text/plain" hidden>
    <button type="button" class="btn-ghost filebtn" id="pgn-pick">Carica file .pgn</button>
    <div class="h" style="font-weight:700;font-size:14px">Motore</div>
    <div class="opts">
      ${engOpt('lite','Stockfish 19 Lite · consigliato','Rete NNUE da 2 MB: parte subito e usa più core in parallelo. Molto più forte di qualunque giocatore umano.')}
      ${engOpt('full','Stockfish 19 completo','Rete NNUE grande, la più forte. Primo download di 99 MB (lento su rete mobile), poi resta salvato nel browser.')}
    </div>
    <div class="h" style="font-weight:700;font-size:14px">Profondità di analisi</div>
    <div class="seg">${['fast','std','deep','max'].map(dOpt).join('')}</div>
    <div class="err" id="new-err" hidden></div>
    <button class="btn-main" id="btn-analyze" type="button">Analizza partita</button>
    ${R?'<button class="btn-ghost" id="btn-cancel-new" type="button" style="align-self:center">Torna alla revisione</button>':''}
    ${(store.get('games')||[]).length?`<div class="h" style="font-weight:700;font-size:14px;margin-top:6px">Le tue revisioni</div><div class="lib">${(store.get('games')||[]).map((g,k)=>`<div class="libi"><button type="button" class="open" data-lib="${k}"><b>${esc(g.white||'Bianco')} – ${esc(g.black||'Nero')}</b><small>${esc(g.result||'')} · ${g.accW!=null?g.accW.toFixed(1):'–'} / ${g.accB!=null?g.accB.toFixed(1):'–'} · ${new Date(g.when).toLocaleDateString('it-IT')}</small></button><button type="button" class="del" data-libdel="${k}" aria-label="Elimina">✕</button></div>`).join('')}</div>`:''}
  </div>`;
  const ta=$('pgn-in'); ta.oninput=()=>{draftPgn=ta.value;store.set('draft',draftPgn);};
  $('pgn-pick').onclick=()=>$('pgn-file').click();
  $('pgn-file').onchange=async e=>{const f=e.target.files[0]; if(f){ta.value=await f.text(); ta.oninput();}};
  body.querySelectorAll('input[name=eng]').forEach(i=>i.onchange=()=>{prefs.engine=i.value;store.set('prefs',prefs);});
  body.querySelectorAll('input[name=dep]').forEach(i=>i.onchange=()=>{prefs.depth=i.value;store.set('prefs',prefs);});
  $('btn-analyze').onclick=()=>startAnalysis(ta.value);
  const c=$('btn-cancel-new'); if(c) c.onclick=()=>{view='review';renderPanel();};
  body.querySelectorAll('[data-lib]').forEach(b=>b.onclick=()=>{ const g=(store.get('games')||[])[+b.dataset.lib]; if(g) loadEntry(g); });
  body.querySelectorAll('[data-libdel]').forEach(b=>b.onclick=()=>{ const lib=store.get('games')||[]; lib.splice(+b.dataset.libdel,1); store.set('games',lib); renderNew(body); });
}
function cleanPgn(t){
  t=t.replace(/\r/g,'');
  // rimuove varianti annidate ( ... )
  let out='',depth=0,inC=false;
  for(const ch of t){ if(ch==='{'&&!depth) inC=true; if(ch==='}'&&inC){inC=false;out+=ch;continue;}
    if(!inC){ if(ch==='('){depth++;continue;} if(ch===')'){depth=Math.max(0,depth-1);continue;} }
    if(!depth) out+=ch; }
  return out.replace(/\$\d+/g,'').trim();
}
let progState={};
function renderProgress(body){
  const p=progState;
  body.innerHTML=`<div class="prog"><div class="t">${esc(p.title||'')}</div><div class="bar"><i style="width:${(p.frac||0)*100}%"></i></div><div class="s">${esc(p.sub||'')}</div>
   <button class="btn-ghost" id="btn-abort" type="button" style="align-self:flex-start">Annulla</button></div>`;
  $('btn-abort').onclick=()=>{ if(job) job.cancel=true; engine.stop(); helpers.forEach(h=>h.stop()); };
}
function setProg(p){ Object.assign(progState,p); if(view==='progress'){ const b=$('pbody'); const t=b.querySelector('.t'); if(!t) return renderProgress(b);
  t.textContent=progState.title; b.querySelector('.bar i').style.width=(progState.frac*100)+'%'; b.querySelector('.s').textContent=progState.sub; } }

async function startAnalysis(text){
  const err=$('new-err'); err.hidden=true;
  const pgn=cleanPgn(text||'');
  const g=new Chess();
  try{ if(!pgn) throw 0; g.loadPgn(pgn); if(!g.history().length) throw 0; }
  catch{ err.textContent='Non riesco a leggere il PGN. Controlla di aver copiato tutta la partita, mosse comprese.'; err.hidden=false; return; }
  const hist=g.history({verbose:true}); const fens=[hist[0].before,...hist.map(h=>h.after)];
  const D=DEPTHS[prefs.depth];
  if(job) job.cancel=true;
  const myJob = job = {cancel:false}; X=null; SEL=null; engine.halt(); helpers.forEach(h=>h.halt());
  const stopped=()=>myJob.cancel;
  view='progress'; progState={title:'Avvio Stockfish 19…',frac:0,sub:''}; renderPanel();
  await openingsReady;
  let pool;
  try{ pool=await getPool(prefs.engine,(f,got)=>setProg({title:'Scarico Stockfish 19 completo',frac:f,sub:`${(got/1048576).toFixed(0)} / 95 MB · solo la prima volta`})); }
  catch(e){
    if(prefs.engine!=='full') return fail('Il motore non si avvia: '+(e.message||e));
    setProg({title:'Il motore completo non parte, uso Stockfish 19 Lite',frac:0,sub:String(e.message||e)});
    try{ pool=await getPool('lite'); }catch(e2){ return fail('Il motore non si avvia: '+(e2.message||e2)); }
  }
  if(stopped()) return;
  const kind=pool[0].kind, ek=kind==='full'?'NNUE':'Lite';
  for(const e of pool) e.send('ucinewgame'); await Promise.all(pool.map(e=>e.ready()));
  const n=fens.length, an=new Array(n).fill(null), pm=new Array(n).fill(null);
  const idx=[...Array(n).keys()].filter(i=>!new Chess(fens[i]).isGameOver());
  const CH=Math.max(4,Math.ceil(idx.length/(pool.length*3)));
  const chunks=[]; for(let s=0;s<idx.length;s+=CH) chunks.push(idx.slice(s,s+CH));
  chunks.reverse();
  const total=idx.length||1;
  const backToView=()=>{ if(job===myJob||view==='progress'){ view=R?'review':'new'; renderPanel(); } };

  // 1) lettura rapida: in pochi secondi la revisione è già completa e navigabile
  let doneN=0; const t0=performance.now();
  await runPool(pool, chunks, async (e,ch)=>{ for(let k=ch.length-1;k>=0&&!stopped();k--){ const i=ch[k]; an[i]=await e.analyze(fens[i],Math.min(10,D.d),350); doneN++;
    setProg({title:`Prima lettura della partita · ${doneN}/${total}`, frac:doneN/total, sub:`Stockfish 19 ${ek}${pool.length>1?` · ${pool.length} motori in parallelo`:''}`}); } }, stopped);
  if(stopped()) return backToView();
  R=buildReview(pgn, an.map(a=>a&&a.slice()), {label:`${ek} · lettura rapida`, refining:true}, pm.slice());
  refineState={frac:0,text:'Analisi approfondita in corso: i giudizi si affinano da soli'};
  view='review'; ply=0; setTab('sum'); renderAll(); try{ scrollTo(0,0); }catch{}
  const quick=R;
  store.set('last',{pgn, an:quick.an, pm:pm.slice(), label:quick.meta.label});
  { const nm=v=>v&&v!=='?'?v:null; saveToLibrary({pgn,an,pm,label:R.meta.label,when:Date.now(),white:nm(R.headers.White),black:nm(R.headers.Black),result:R.headers.Result,accW:R.acc.w,accB:R.acc.b}); }
  const prog=(f,txt)=>{ refineState={frac:f,text:txt}; updateRefine(); };

  // 2) passata profonda a ritroso (la hash porta le valutazioni dei finali verso l'apertura)
  doneN=0;
  await runPool(pool, chunks, async (e,ch)=>{ for(let k=ch.length-1;k>=0&&!stopped();k--){ const i=ch[k]; const r=await e.analyze(fens[i],D.d,D.t); if(r&&r.length) an[i]=r; doneN++;
    prog(.75*doneN/total, `Analisi approfondita · profondità ${D.d} · ${Math.round(75*doneN/total)}%`); } }, stopped);
  if(stopped()) return;
  // 3) mossa giocata fuori dalle prime 3 linee: valutata nella stessa posizione con searchmoves
  const uciOf=h=>h.from+h.to+(h.promotion||'');
  async function playedEval(e, i, depth, time){
    const u=uciOf(hist[i]); const ls=an[i]||[];
    if(!ls.length || ls.some(l=>l.pv[0]===u)){ pm[i]=null; return; }
    const r=await e.search(fens[i], `go depth ${depth} movetime ${time} searchmoves ${u}`);
    pm[i] = r&&r[0] ? {u, s:r[0].s, d:r[0].d} : null;
  }
  const outside=hist.map((h,i)=>i).filter(i=>an[i]&&!an[i].some(l=>l.pv[0]===uciOf(hist[i])));
  let k2=0;
  await runPool(pool, outside, async (e,i)=>{ await playedEval(e,i,D.d,D.t); k2++; prog(.75+.1*k2/outside.length,'Valuto le mosse giocate'); }, stopped);
  if(stopped()) return;
  // 4) verifica più profonda dei momenti critici
  const pre=buildReview(pgn, an, {label:''}, pm);
  const crit=pre.moves.filter(m=>['brilliant','great','miss','mistake','blunder'].includes(m.cls)).map(m=>m.i-1);
  const VD=D.d+(D.d<18?2:4), VT=Math.round(D.t*2);
  let k3=0;
  await runPool(pool, crit, async (e,i)=>{
    const a=await e.analyze(fens[i], VD, VT); if(a&&a.length) an[i]=a;
    if(!new Chess(fens[i+1]).isGameOver()){ const b=await e.analyze(fens[i+1], VD, VT); if(b&&b.length) an[i+1]=b; }
    await playedEval(e, i, VD, VT); k3++; prog(.85+.15*k3/crit.length, `Verifico i momenti critici · ${k3}/${crit.length}`);
  }, stopped);
  if(stopped()) return;
  const label = `${kind==='full'?'NNUE completo':'Lite'} · prof. ${D.d}${crit.length?` · ${crit.length} momenti verificati a ${VD}`:''}`;
  const full=buildReview(pgn, an, {label}, pm);
  store.set('last',{pgn, an, pm, label});
  { const nm=v=>v&&v!=='?'?v:null; saveToLibrary({pgn,an,pm,label,when:Date.now(),white:nm(full.headers.White),black:nm(full.headers.Black),result:full.headers.Result,accW:full.acc.w,accB:full.acc.b}); }
  if(R!==quick) return; // nel frattempo è stata aperta un'altra partita
  full.exp=quick.exp; R=full;
  if(view==='review'){ if(!X) renderBoard(false); renderPanel(); renderPlayers(); toast('Analisi completa'); }
  function fail(msg){ view='new'; renderPanel(); const e=$('new-err'); if(e){e.textContent=msg;e.hidden=false;} }
}

/* ---- coach IA ---- */
let SAMPLE=null, TTS=null, DL=null;
const SPARK='<svg width="15" height="15" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M10 1.5l2 5.6 5.6 2-5.6 2L10 16.7l-2-5.6-5.6-2 5.6-2zM16 13l.9 2.1L19 16l-2.1.9L16 19l-.9-2.1L13 16l2.1-.9z"/></svg>';
(async()=>{ try{ const c=window.claude; if(!c?.use) return;
  const [s,t,d]=await Promise.all([c.use('sample'),c.use('tts'),c.use('downloads')]); SAMPLE=s; TTS=t; DL=d;
  if(view==='review') renderPanel(); }catch{} })();
function explainHTML(){
  if(!SAMPLE||!R||ply<1) return '';
  const e=R.exp?.[ply];
  const body = e ? `${e.q?`<div class="qa">Domanda: ${esc(e.q)}</div>`:''}<div class="xp-t${e.text?'':' wait'}" id="xp-text">${esc(e.text||'Il coach sta analizzando la posizione…')}</div>${e.err?`<div class="err">${esc(e.err)}</div>`:''}` : '';
  if(!e) return '';
  return `<div class="xp"><div class="xp-h">${SPARK} Coach</div>${body}
    <div class="ask"><input id="ask-in" type="text" placeholder="Fai una domanda su questa mossa…" autocomplete="off" enterkeyhint="send"><button type="button" class="cbtn g" data-act="ask">Chiedi</button></div>
    ${e&&e.done&&TTS?`<button type="button" class="btn-link" data-act="speak"><svg width="16" height="16" viewBox="0 0 20 20"><path fill="currentColor" d="M3 7.5h3.2L11 3.6v12.8l-4.8-3.9H3z"/><path d="M13.5 7a4 4 0 0 1 0 6" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>Ascolta</button>`:''}</div>`;
}
function coachPrompt(p,q){
  const m=R.moves[p-1], i=p-1, before=R.fens[i], after=R.fens[p], opp=m.color==='w'?'b':'w';
  const L=R.an[i]||[], A=R.an[p]||[];
  const evW=e=>e.mate===0?'matto':fmtEval(e);
  const played=R.hist.slice(0,p).map((h,k)=>(k%2===0?(Math.floor(k/2)+1)+'. ':'')+h.san).join(' ');
  const motif=motifText(p).replace(/<[^>]+>/g,'');
  return `Sei un allenatore di scacchi esperto, chiaro e incoraggiante. Rispondi in italiano.
Regole: usa SOLO i fatti del motore Stockfish 19 riportati qui sotto o quelli che ottieni con lo strumento "stockfish". Non inventare varianti, valutazioni o minacce: se vuoi citare una variante diversa, verificala prima con lo strumento. Cita le mosse in notazione algebrica standard (es. Nf3, Bxe5). Testo semplice, niente markdown, niente elenchi. ${q?'Rispondi alla domanda in massimo 6 frasi.':'Spiega in 3-4 frasi perché la mossa merita quel giudizio e qual era l’idea migliore, con il piano concreto.'}
Valutazioni: dal punto di vista del Bianco (+ = vantaggio Bianco, M = matto).

Partita fino a questa mossa: ${played}
Apertura: ${R.opening?R.opening[1]:'n.d.'}
Posizione PRIMA della mossa (FEN): ${before}
${new Chess(before).ascii()}
Mossa giocata: ${m.san} dal ${m.color==='w'?'Bianco':'Nero'} (mossa ${Math.ceil(p/2)})
Giudizio: ${CL[m.cls].n}. Probabilità di vittoria per chi muove: da ${m.wb.toFixed(0)}% a ${m.wa.toFixed(0)}%.
Valutazione prima: ${evW(R.evals[i])}, dopo: ${evW(R.evals[p])}
Migliori mosse secondo Stockfish nella posizione prima:
${L.map((l,k)=>`  ${k+1}) ${fmtEval(scoreWhite(l,m.color))}  ${pvToSan(before,l.pv,10)}`).join('\\n')||'  (nessuna)'}
Risposta migliore dell’avversario dopo ${m.san}: ${A[0]?`${fmtEval(scoreWhite(A[0],opp))}  ${pvToSan(after,A[0].pv,10)}`:'partita finita'}
${motif?'Motivo tattico rilevato: '+motif:''}
${q?`
Domanda del giocatore: ${q}`:''}`;
}
function stockfishTool(p){
  return {name:'stockfish',
    description:'Calcola con Stockfish 19 una posizione: parte dalla posizione PRIMA della mossa in esame, gioca le mosse indicate e restituisce valutazione (punto di vista del Bianco) e linea migliore.',
    inputSchema:{type:'object',properties:{mosse:{type:'string',description:'Mosse in notazione algebrica separate da spazi, a partire dalla posizione prima della mossa (es. "Nxe5 Qg5"). Vuoto per la posizione stessa.'}},required:['mosse']},
    async execute(input){
      const g=new Chess(R.fens[p-1]);
      for(const s of String(input.mosse||'').trim().split(/\s+/).filter(Boolean)){ try{ g.move(s.replace(/^\d+\.+/,'')); }catch{ throw new Error('Mossa illegale: '+s); } }
      if(g.isCheckmate()) return {risultato:'scacco matto'}; if(g.isGameOver()) return {risultato:'patta'};
      if(!(await ensureEngine())) throw new Error('motore non disponibile');
      const r=await engine.search(g.fen(),'go depth 16 movetime 3000');
      if(!r||!r.length) throw new Error('analisi interrotta');
      return {valutazione:fmtEval(scoreWhite(r[0],g.turn())), linea:pvToSan(g.fen(),r[0].pv,8), tocca_a:g.turn()==='w'?'Bianco':'Nero'};
    }};
}
async function askCoach(q){
  if(!SAMPLE||!R||ply<1) return;
  const p=ply, RR=R; R.exp ??= {}; const e=R.exp[p]={text:'',q:q||'',busy:true}; renderPanel();
  try{
    const res=await SAMPLE(coachPrompt(p,q),{modelTier:'default', cache:!q, tools:[stockfishTool(p)],
      onText:({text})=>{ e.text=text; if(R===RR&&ply===p&&!X){ const el=$('xp-text'); if(el){ el.textContent=text; el.classList.remove('wait'); } } }});
    e.text=res.text; e.done=true;
  }catch(err){
    e.err = err?.code==='rate_limited'?'Troppe richieste in poco tempo: riprova tra un minuto.' : err?.code==='not_granted'?'Il coach non è stato autorizzato su questa pagina.' : 'Il coach non ha risposto. Riprova.';
    if(err?.text) e.text=err.text; if(err?.code==='not_granted') SAMPLE=null;
  }
  e.busy=false; if(R===RR&&ply===p&&!X) renderPanel();
}
function toast(msg){ const d=document.createElement('div'); d.className='toast'; d.textContent=msg; document.body.appendChild(d); setTimeout(()=>d.remove(),1800); }

/* ---- PGN annotato ---- */
function annotatedPgn(){
  const NAG={brilliant:' $3',great:' $1',inaccuracy:' $6',mistake:' $2',miss:' $2',blunder:' $4'};
  const h=Object.assign({}, R.headers, {Annotator:'Stockfish 19'});
  let out=Object.entries(h).filter(([k,v])=>v!=null&&v!=='').map(([k,v])=>`[${k} "${String(v).replace(/"/g,"'")}"]`).join('\n')+'\n\n';
  const parts=[];
  R.moves.forEach((m,k)=>{
    const ev=R.evals[m.i]; const e = ev.mate!==undefined ? (ev.mate===0?'':`#${ev.mate}`) : (ev.cp/100).toFixed(2);
    let c=`[%eval ${e||'0'}] ${CL[m.cls].n}.`; if(m.bestSan && !['best','book','forced','brilliant'].includes(m.cls)) c+=` Migliore: ${m.bestSan}.`;
    if(m.cls==='book'&&m.bookName) c=`${m.bookName[1]}`;
    parts.push((m.color==='w'?`${Math.ceil(m.i/2)}. `:(k===0?`${Math.ceil(m.i/2)}... `:''))+m.san+(NAG[m.cls]||'')+` {${c}}`);
  });
  return out+parts.join(' ')+' '+(R.headers.Result||'*')+'\n';
}

/* ---- libreria delle revisioni ---- */
function saveToLibrary(entry){
  let lib=store.get('games')||[]; lib=lib.filter(g=>g.pgn!==entry.pgn); lib.unshift(entry); lib=lib.slice(0,25);
  for(let k=0;k<6;k++){ try{ localStorage.setItem('games',JSON.stringify(lib)); return; }catch{ lib.pop(); } }
}
function loadEntry(g){ if(job) job.cancel=true; R=buildReview(g.pgn,g.an,{label:g.label},g.pm); store.set('last',{pgn:g.pgn,an:g.an,pm:g.pm,label:g.label}); X=null; view='review'; ply=0; setTab('sum'); renderAll(); }

/* ---- temi scacchiera ---- */
const THEMES=[['#ebecd0','#739552'],['#f0d9b5','#b58863'],['#dee3e6','#8ca2ad'],['#e8e9e2','#8f9389'],['#f2e6d0','#c47f5a']];
function applyTheme(){ const [l,d]=THEMES[(prefs.theme||0)%THEMES.length]; document.documentElement.style.setProperty('--sq-light',l); document.documentElement.style.setProperty('--sq-dark',d); }
applyTheme();
$('c-theme').onclick=()=>{ prefs.theme=((prefs.theme||0)+1)%THEMES.length; store.set('prefs',prefs); applyTheme(); };

/* ---- gioca contro Stockfish ---- */
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const clkStr=ms=>{ const s=ms/1000, h=Math.floor(s/3600), m=Math.floor(s%3600/60), x=s%60; return `${h}:${String(m).padStart(2,'0')}:${x.toFixed(1).padStart(4,'0')}`; };
function playPrefs(){ const r=tstats().rating; return Object.assign({elo:Math.max(400,Math.min(3200,Math.round((r+150)/100)*100)),color:'w',tc:'blitz',safety:true}, prefs.play||{}); }
function renderPlaySetup(body){
  const s=playPrefs();
  const eloLbl=e=>e>=SF_MAX?'Forza massima':`${e} Elo`;
  const hint=e=>e<SF_MIN?'Sotto 1320 Elo la forza è simulata: Stockfish sceglie mosse più deboli e ogni tanto sbaglia, come un giocatore di quel livello.':e>=SF_MAX?'Stockfish 19 senza limiti. Buona fortuna.':'Forza regolata da Stockfish stesso, tarata sull’Elo.';
  const lv=ladderLevel(tstats());
  body.innerHTML=`<div class="section form">
    <div class="ladder"><b>La Scala · prossimo gradino: Stockfish ${lv}</b><p>Partita Rapid 10+0 con il controllo di sicurezza. Vinci e sali di 100 punti. Battere Stockfish 1200 è uno dei traguardi della cintura blu.</p><button class="btn-main" type="button" data-act="play-ladder" style="font-size:16px;padding:11px">Sfida il gradino</button></div>
    <div class="h" style="font-weight:700;font-size:14px">Oppure scegli tu l’avversario</div>
    <div class="elo"><div class="elo-v"><b id="elo-n">${levelName(s.elo)}</b><span id="elo-v">${eloLbl(s.elo)}</span></div>
      <input type="range" id="elo-in" min="400" max="3200" step="100" value="${s.elo}" aria-label="Forza di Stockfish in Elo">
      <div class="hint" id="elo-h">${hint(s.elo)}</div></div>
    <div class="h" style="font-weight:700;font-size:14px">Giochi con</div>
    <div class="seg s3">${[['w','Bianco'],['r','Casuale'],['b','Nero']].map(([v,n])=>`<label><input type="radio" name="pcol" value="${v}" ${s.color===v?'checked':''}>${n}</label>`).join('')}</div>
    <div class="h" style="font-weight:700;font-size:14px">Tempo</div>
    <div class="seg s5">${PRESETS.map(p=>`<label><input type="radio" name="ptc" value="${p.id}" ${s.tc===p.id?'checked':''}>${p.n}<small>${p.s}</small></label>`).join('')}</div>
    <label class="toggle"><input type="checkbox" id="safety-in" ${s.safety!==false?'checked':''}><span><b>Controllo di sicurezza</b><small>Prima che la tua mossa parta, ti avviso se lascia un pezzo in presa o un matto, o se c’era una cattura gratis. È l’abitudine che fa guadagnare più punti sotto i 1200.</small></span></label>
    <button class="btn-main" type="button" data-act="play-go">Gioca</button>
    ${P&&!P.over?'<button class="btn-ghost" type="button" data-act="play-resume" style="align-self:center">Torna alla partita in corso</button>':''}
  </div>`;
  const inp=$('elo-in');
  inp.oninput=()=>{ const e=+inp.value; $('elo-n').textContent=levelName(e); $('elo-v').textContent=eloLbl(e); $('elo-h').textContent=hint(e); };
  inp.onchange=()=>{ prefs.play={...playPrefs(),elo:+inp.value}; store.set('prefs',prefs); };
  $('safety-in').onchange=e=>{ prefs.play={...playPrefs(),safety:e.target.checked}; store.set('prefs',prefs); };
  body.querySelectorAll('input[name=pcol]').forEach(i=>i.onchange=()=>{ prefs.play={...playPrefs(),color:i.value}; store.set('prefs',prefs); });
  body.querySelectorAll('input[name=ptc]').forEach(i=>i.onchange=()=>{ prefs.play={...playPrefs(),tc:i.value}; store.set('prefs',prefs); });
}
function playStatus(){
  if(!P) return '';
  if(P.over) return P.over.result==='1/2-1/2'?'Patta':(P.over.winner===P.me?'Hai vinto':'Hai perso');
  if(P.msg) return P.msg;
  if(P.loading) return 'Avvio Stockfish 19…';
  if(P.c.turn()!==P.me) return 'Stockfish sta pensando…';
  return P.c.inCheck()?'Sei sotto scacco':'Tocca a te';
}
function renderPlay(body){
  if(!P) return;
  const h=P.c.history();
  let rows=''; for(let i=0;i<h.length;i+=2) rows+=`<div class="n">${i/2+1}.</div><div class="mv"><span>${fig(h[i])}</span></div><div class="mv"><span>${h[i+1]?fig(h[i+1]):''}</span></div>`;
  const yourTurn=!P.over&&P.c.turn()===P.me&&!P.msg;
  body.innerHTML=`<div class="section">
    ${P.drill?`<div class="playhead"><b>${esc(P.drill.n)}</b><span>Obiettivo: ${({win:'vinci',draw:'pareggia',hold:'non perdere'})[P.drill.goal]} contro Stockfish 19 ${P.elo>=SF_MAX?'alla massima forza':'a '+P.elo+' Elo'}</span></div><div class="hint">${esc(P.drill.tip)}</div>`
      :`<div class="playhead"><b>Contro Stockfish 19 · ${levelName(P.elo)}</b><span>${P.elo>=SF_MAX?'Forza massima':P.elo+' Elo'} · ${P.preset.n} ${P.preset.s}</span></div>`}
    <div class="pstatus${yourTurn?' me':''}">${esc(playStatus())}${P.over?` · ${esc(P.over.reason)}`:''}</div>
    ${h.length?`<div class="moves plain" id="pmoves" style="max-height:260px;overflow-y:auto">${rows}</div>`:''}
    ${P.over
      ? P.drill ? `<button class="btn-main" type="button" data-act="play-drill-retry">Riprova</button><div class="toolrow"><button class="btn-ghost" type="button" data-act="train-ends">Altri finali</button></div>`
      : `<button class="btn-main" type="button" data-act="play-analyze">Analizza la partita</button><div class="toolrow"><button class="btn-ghost" type="button" data-act="play-rematch">Rivincita</button><button class="btn-ghost" type="button" data-act="play-new">Nuova sfida</button></div>`
      : P.drill ? `<div class="toolrow"><button class="btn-ghost" type="button" data-act="play-drill-retry">Ricomincia</button><button class="btn-ghost" type="button" data-act="train-ends">Altri finali</button></div>`
      : `<div class="toolrow"><button class="btn-ghost" type="button" data-act="play-draw">Proponi patta</button><button class="btn-ghost${P.resignArm?' danger':''}" type="button" data-act="play-resign">${P.resignArm?'Conferma abbandono':'Abbandona'}</button>${P.clock.unlimited?'<button class="btn-ghost" type="button" data-act="play-undo">Annulla mossa</button>':''}</div>`}
  </div>`;
  const ml=$('pmoves'); if(ml) ml.scrollTop=ml.scrollHeight;
}
let ticker=null;
function startTicker(){ clearInterval(ticker); ticker=setInterval(()=>{
  if(!P||P.over){ clearInterval(ticker); return; }
  const now=performance.now();
  for(const c of ['w','b']){ const el=$('clk-'+c); if(!el||view!=='play') continue; const r=P.clock.remaining(c,now); el.textContent=fmt(r);
    el.classList.toggle('on',P.clock.running&&P.clock.turn===c); el.classList.toggle('low',r<20000); }
  const f=P.clock.flagged(now); if(f) endGame(gameStatus(P.c,{flag:f}));
},100); }
function refreshPlay(anim){ if(view!=='play') return; renderBoard(anim); renderPlayers(); renderPlay($('pbody')); }
async function startGame(colorPick, drill, opts={}){
  const s=playPrefs(); const color = drill ? (drill.me || new Chess(drill.fen).turn()) : colorPick || (s.color==='r'?(Math.random()<.5?'w':'b'):s.color);
  const preset = drill ? PRESETS.find(x=>x.id==='none') : opts.tc ? PRESETS.find(x=>x.id===opts.tc) : PRESETS.find(x=>x.id===s.tc)||PRESETS[1];
  if(P?.eng) P.eng.halt();
  stopTrain();
  P={c:drill?new Chess(drill.fen):new Chess(), classical:!!opts.classical, drill:drill||null, safety:!drill&&!opts.classical&&s.safety!==false, saved:0, me:color, elo:drill?(drill.elo??SF_MAX):(opts.elo??s.elo), ladder:!!opts.ladder, preset, clock:new Clock(preset.base==null?null:preset.base*1000, preset.inc*1000), over:null, loading:true, msg:'', resignArm:false, tok:0};
  const g=P, eng=g.c;
  eng.setHeader('Event', drill ? 'Finale: '+drill.n : opts.classical ? `Partita lenta ${preset.s} (simulatore)` : 'Partita contro Stockfish 19'); eng.setHeader('Date',new Date().toISOString().slice(0,10).replace(/-/g,'.'));
  eng.setHeader('White', color==='w'?'Tu':`Stockfish 19 (${levelName(s.elo)})`); eng.setHeader('Black', color==='b'?'Tu':`Stockfish 19 (${levelName(s.elo)})`);
  eng.setHeader(color==='w'?'BlackElo':'WhiteElo', String(s.elo)); eng.setHeader('TimeControl', preset.base==null?'-':`${preset.base}+${preset.inc}`);
  X=null; SEL=null; engine.halt(); flipped = color==='b'; view='play';
  buildSquares(); renderBoard(false); renderPlayers(); renderPanel(); try{ scrollTo(0,0); }catch{}
  try{
    playEngine ??= new Engine(); await playEngine.load('lite', null, 32);
    for(const cmd of engineSetup(g.elo)) playEngine.send(cmd);
    playEngine.send('ucinewgame'); await playEngine.ready();
  }catch(e){ if(P!==g) return; g.msg='Il motore non si avvia su questo dispositivo.'; return refreshPlay(false); }
  if(P!==g) return;
  g.eng=playEngine; g.loading=false; soundTone([523,659,784]); startTicker(); refreshPlay(false);
  if(g.c.turn()!==g.me) engineMove();
}
function playMove(mo, dragged){
  const g=P; if(!g||g.over) return;
  if(g.safety && !mo.force && g.c.turn()===g.me){
    const u=mo.from+mo.to+(mo.promotion||''); const iss=safetyCheck(g.c.fen(), u);
    if(g.c.moves({verbose:true}).some(m=>m.from===mo.from&&m.to===mo.to) && iss.length){ showWarn(iss, mo); return; }
  }
  const now=performance.now(); let mv; try{ mv=g.c.move(mo); }catch{ if(view==='play') renderBoard(false); return; }
  if(!g.clock.unlimited){ if(!g.clock.running) g.clock.start(g.c.turn(),now); else g.clock.press(now); g.c.setComment(`[%clk ${clkStr(g.clock.remaining(mv.color,now))}]`); }
  g.msg=''; g.resignArm=false; SEL=null; sound(mv);
  const st=gameStatus(g.c);
  if(st.over) return endGame(st);
  refreshPlay(!dragged);
  if(g.c.turn()!==g.me) engineMove();
}
async function engineMove(){
  const g=P, tok=++g.tok, ply=g.c.history().length; if(!g.eng) return;
  const legal=g.c.moves({verbose:true});
  const think=thinkTime({remainingMs:g.clock.remaining(g.c.turn(),performance.now()), incMs:g.preset.inc*1000, legal:legal.length, ply});
  const t0=performance.now();
  const lines=await g.eng.search(g.c.fen(), goCommand(g.elo, think));
  if(P!==g||g.over||g.tok!==tok||g.c.history().length!==ply) return;
  if(lines?.[0]) g.lastEval=lines[0].s;
  const uci=pickMove(lines||[], g.elo, Math.random, legal.map(m=>m.from+m.to+(m.promotion||'')));
  const wait=think-(performance.now()-t0); if(wait>0) await sleep(wait);
  if(P!==g||g.over||g.tok!==tok||g.c.history().length!==ply||!uci) return;
  playMove({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]});
}
function showWarn(iss, mo){
  document.querySelector('.warnbox')?.remove(); SEL=null; renderBoard(false);
  const i=iss[0], grave=i.type==='allowsMate'||i.type==='hangs';
  const o=document.createElement('div'); o.className='warnbox';
  o.innerHTML=`<b>${grave?'Fermo un attimo':'Guarda meglio'}</b><p>${esc(i.text)}${iss[1]?' '+esc(iss[1].text):''}</p>
    <div class="row"><button class="btn-main" type="button" data-w="back" style="font-size:15px;padding:10px">Ripensaci</button><button class="btn-ghost" type="button" data-w="go">Gioca comunque</button></div>`;
  o.addEventListener('pointerdown',ev=>ev.stopPropagation());
  o.onclick=ev=>{ const b=ev.target.closest('[data-w]'); if(!b) return; o.remove();
    const s=tstats(); s.safety=s.safety||{warn:0,fixed:0}; s.safety.warn++;
    if(b.dataset.w==='back'){ s.safety.fixed++; P&&(P.saved++); if(i.sq&&i.type==='hangs'){ X=null; } }
    saveStats(s);
    if(b.dataset.w==='go') playMove({...mo, force:true}); else renderBoard(false); };
  boardEl.appendChild(o);
}
function endGame(st){
  const g=P; if(!g||g.over) return;
  g.over=st; g.clock.stop(performance.now()); g.c.setHeader('Result',st.result); g.tok++; g.eng?.halt(); clearInterval(ticker);
  const won=st.winner===g.me; soundTone(st.result==='1/2-1/2'?[523,523]:won?[523,659,784,1047]:[392,330,262]);
  if(view!=='play') return;
  refreshPlay(false);
  const o=document.createElement('div'); o.className='gameover';
  const ok = g.drill && ((g.drill.goal==='win'&&won)||(g.drill.goal==='draw'&&st.result==='1/2-1/2')||(g.drill.goal==='hold'&&(won||st.result==='1/2-1/2')));
  if(ok&&g.drill.id!=='conv'){ const s=tstats(); s.ends[g.drill.id]=true; saveStats(s); }
  if(g.drill&&['conv','replay'].includes(g.drill.id)||ENDGAMES.some(e=>e.id===g.drill?.id)){ const s=tstats(); s.model=applyResult(s.model, {task:g.drill.id==='conv'?'convert':g.drill.id==='replay'?'replay':'endgame'}, {score:ok?1:0, d:g.drill.id==='conv'?1200:1050, now:Date.now()}); s.mhist=snapshot(s.mhist,s.model,Date.now()); saveStats(s); if(SESS) SESS.results.push({type:'game', score:ok?1:0, skills:['endgame'], ms:0}); }
  if(g.drill?.id==='conv'){ bumpDay('conv'); const s=tstats(); s.skills={...(s.skills||{})}; const c={...(s.skills.convert||{ok:0,n:0})}; c.n++; if(ok) c.ok++; s.skills.convert=c; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); }
  let ladderMsg='';
  if(g.ladder && won){ const s=ladderWin(tstats()); saveStats(s); ladderMsg=`Gradino superato! Prossimo: Stockfish ${ladderLevel(s)}.`; }
  else if(g.ladder) ladderMsg=`Il gradino ${g.elo} resta da battere: riprova.`;
  if(g.drill){ o.innerHTML=`<div class="card"><h2>${ok?'Esercizio riuscito!':'Non ci sei riuscito'}</h2><p>${esc(st.reason)}${ok?'':' · '+esc(g.drill.tip)}</p>
    ${g.drill.next?`<button class="btn-main" type="button" data-go="${g.drill.next}">Avanti</button><button class="btn-ghost" type="button" data-go="play-drill-retry">Riprova questa</button>`:`<button class="btn-main" type="button" data-go="play-drill-retry">${ok?'Rifallo':'Riprova'}</button><button class="btn-ghost" type="button" data-go="train-ends">Altri finali</button>`}</div><button class="x" type="button" aria-label="Chiudi">✕</button>`; }
  else o.innerHTML=`<div class="card"><h2>${st.result==='1/2-1/2'?'Patta':won?'Hai vinto!':'Hai perso'}</h2><p>${esc(st.reason)}${ladderMsg?'<br><b>'+esc(ladderMsg)+'</b>':''}</p>
    <button class="btn-main" type="button" data-go="play-analyze">Analizza la partita</button>
    <button class="btn-ghost" type="button" data-go="play-rematch">Rivincita</button></div><button class="x" type="button" aria-label="Chiudi">✕</button>`;
  o.addEventListener('pointerdown',ev=>ev.stopPropagation());
  o.onclick=ev=>{ const b=ev.target.closest('[data-go]'); o.remove(); if(b) act(b.dataset.go); };
  boardEl.appendChild(o);
}
function playAct(a){
  const g=P;
  if(a==='play-go') return startGame();
  if(a==='play-ladder') return startGame(undefined, undefined, {elo:ladderLevel(tstats()), tc:'rapid', ladder:true});
  if(a==='play-drill-retry') return startGame(undefined, g?.drill);
  if(a==='play-resume'){ view='play'; flipped=g.me==='b'; buildSquares(); renderAll(); return; }
  if(a==='play-new'){ view='playsetup'; return renderPanel(); }
  if(a==='play-rematch') return startGame(playPrefs().color==='r'?undefined:(g.me==='w'?'b':'w'));
  if(!g) return;
  if(a==='play-resign'){ if(g.over) return; if(!g.resignArm){ g.resignArm=true; renderPlay($('pbody')); setTimeout(()=>{ if(P===g&&g.resignArm){ g.resignArm=false; refreshPlay(false); } },4000); return; } return endGame(gameStatus(g.c,{resign:g.me})); }
  if(a==='play-draw'){ if(g.over) return; const ev=g.lastEval, n=g.c.history().length;
    const cp = ev ? (ev.mate!==undefined ? (ev.mate>0?9999:-9999) : ev.cp) : 0;   // dal punto di vista di Stockfish
    if((n>=40 && cp<=25) || cp<=-150) return endGame(gameStatus(g.c,{agreed:true}));
    g.msg='Stockfish rifiuta la patta.'; refreshPlay(false); setTimeout(()=>{ if(P===g&&g.msg){ g.msg=''; refreshPlay(false); } },2500); return; }
  if(a==='play-undo'){ if(g.over||!g.clock.unlimited) return; g.tok++; g.eng?.halt();
    g.c.undo(); if(g.c.turn()!==g.me && g.c.history().length) g.c.undo(); refreshPlay(false); if(g.c.turn()!==g.me) engineMove(); return; }
  if(a==='play-analyze'){ document.querySelector('.gameover')?.remove(); const pgn=g.c.pgn(); view='new'; renderPanel(); startAnalysis(pgn); return; }
}
function soundTone(freqs){ if(!soundOn) return; try{ AC ??= new (window.AudioContext||window.webkitAudioContext)(); const t=AC.currentTime;
  freqs.forEach((f,i)=>{ const o=AC.createOscillator(), g=AC.createGain(); o.type='triangle'; o.frequency.value=f; g.gain.setValueAtTime(.0001,t+i*.11); g.gain.exponentialRampToValueAtTime(.16,t+i*.11+.02); g.gain.exponentialRampToValueAtTime(.0001,t+i*.11+.32); o.connect(g).connect(AC.destination); o.start(t+i*.11); o.stop(t+i*.11+.34); }); }catch{} }
$('btn-play').onclick=()=>{
  if(view==='play'||view==='playsetup'){ view='review'; flipped=false; document.querySelector('.gameover')?.remove(); buildSquares(); renderAll(); return; }
  if(view==='progress') return;
  if(P&&!P.over){ view='play'; flipped=P.me==='b'; buildSquares(); renderAll(); return; }
  X=null; engine.halt(); view='playsetup'; renderPanel(); try{ scrollTo(0,0); }catch{}
};

/* ---- allenamento ---- */
let PUZ=null, DRILLS=null, MOTIFS=null, tTimer=null, EXAMST=null, examTimer=null;
async function loadMotifs(){ if(MOTIFS) return MOTIFS; try{ const r=await fetch('motifs.json'); MOTIFS=r.ok?usable(await r.json()):[]; }catch{ MOTIFS=[]; } return MOTIFS; }
const KIND_THEME={free:'hanging',save:'defend'}; const kindTheme=p=>KIND_THEME[p.kind]||p.kind;
let THREATS=null, CALCS=null;
const usable=a=>(Array.isArray(a)?a:[]).filter(x=>!x.bad&&!x.dup);
async function loadJSON(name){ try{ const r=await fetch(name); return r.ok?usable(await r.json()):[]; }catch{ return []; } }
async function loadThreats(){ return THREATS ??= await loadJSON('threats.json'); }
async function loadCalcs(){ return CALCS ??= await loadJSON('calc.json'); }
/* ---- Dati v3: migrazione con copia di sicurezza ----
 * v2 -> v3: il vecchio ripasso a scatole diventa una scheda di memoria per esercizio (srs.js),
 * le vecchie statistiche per tema/abilità seminano il profilo per competenze (model.js) con incertezza alta.
 * Prima di toccare qualcosa si salva una copia completa in 'train_backup_v2'. */
const DATA_V=3;
function migrateTrain(){
  const t=store.get('train'); if(!t||t.v>=DATA_V) return;
  if(!store.get('train_backup_v2')) store.set('train_backup_v2',{at:Date.now(), data:t});
  t.cards={...migrateOldSrs(t.srs), ...(t.cards||{})};
  if(!t.model||!Object.keys(t.model).length) t.model=seedFromLegacy(t.th, t.skills, Date.now());
  t.v=DATA_V; store.set('train',t);
}
try{ migrateTrain(); }catch(e){ console.warn('migrazione', e); }
const SKILL_NAMES={struct:'Struttura',mental:'Scacchiera mentale',think:'Processo completo',threat:'Minacce',exchange:'Scambi',hawk:'Occhio di falco',calc:'Calcolo',convert:'Conversione',cands:'Candidate',eval:'Valutazione',recall:'Memoria',line:'Calcolo lungo',vis:'Visualizzazione',pick:'Scelta della linea'};
let LINES=null; async function loadLines(){ return LINES ??= await loadJSON('lines.json'); }
const flipFen=f=>{ const p=f.split(' '); p[1]=p[1]==='w'?'b':'w'; p[3]='-'; return p.join(' '); };
async function allItems(){ const [d,m]=await Promise.all([loadDrills(),loadMotifs()]); return [...d,...m]; }
async function loadDrills(){ if(DRILLS) return DRILLS; try{ const r=await fetch('drills.json'); DRILLS=r.ok?usable(await r.json()):[]; }catch{ DRILLS=[]; } return DRILLS; }
const DRILL_T={fork:'Trova la forchetta',pin:'Trova l’inchiodatura',skewer:'Trova l’infilata',discovered:'Trova l’attacco di scoperta',doubleCheck:'Trova lo scacco doppio',mate2:'Matto in 2: trova la prima mossa',backrank:'Matto sulla traversa',mate1:'Matto in 1: trova lo scacco matto',free:'C’è un pezzo da prendere gratis: trovalo',save:'Un tuo pezzo è in pericolo: mettilo al sicuro'};
const DRILL_OK={fork:'Forchetta! Cerca i pezzi avversari non protetti o il re: un solo pezzo può attaccarne due.',pin:'Inchiodato! Un pezzo davanti al re o alla donna non può scappare: attaccalo ancora.',skewer:'Infilata! Attacca il pezzo grosso: quando si sposta, prendi quello dietro.',discovered:'Scoperta! Muovi il pezzo che ne copre un altro: due minacce in una mossa.',doubleCheck:'Scacco doppio! Contro due scacchi si può solo muovere il re.',mate2:'Matto! Quando ogni risposta è obbligata, calcola fino in fondo.',backrank:'Matto sulla traversa: il re chiuso dietro i suoi pedoni è indifeso.',mate1:'Scacco matto! Prima di ogni mossa chiediti: ho uno scacco che dà matto?',free:'Preso! Prima di ogni mossa chiediti: c’è qualcosa da prendere gratis?',save:'Al sicuro. Prima di ogni mossa chiediti: i miei pezzi sono tutti protetti?'};
function tstats(){ return Object.assign({rating:1200,played:0,solved:0,streak:0,best:0,rushBest:0,coordsBest:0,seen:[],ends:{},srs:{},recent:[],th:{},blindMs:8000,belt:0,beltBase:{},days:{},blindOk:0,ladderBest:0,exams:[]}, store.get('train')||{}); }
let SESSION={count:0,lastTheme:null};
const dueCount=s=>Object.values(s.srs||{}).filter(e=>e.due<=Date.now()).length;
function saveStats(s){ s.seen=(s.seen||[]).slice(-5000); store.set('train',s); }
async function loadPuzzles(){ if(PUZ) return PUZ; try{ const r=await fetch('puzzles.json'); PUZ=r.ok?usable(await r.json()):[]; }catch{ PUZ=[]; } return PUZ; }
const uciObj=u=>({from:u.slice(0,2),to:u.slice(2,4),promotion:u[4]});
const THEME={defend:'Difesa dei pezzi',mate:'Matto',fork:'Forchetta',hanging:'Pezzo indifeso',check:'Scacco',long:'Combinazione lunga'};
let MP_CACHE={key:null,val:[]};
function mistakePuzzles(){
  const key=(store.get('games')||[]).map(g=>g.when+':'+(g.label||'')).join('|');
  if(MP_CACHE.key===key) return MP_CACHE.val;
  const out=[]; MP_CACHE={key,val:out};
  for(const g of (store.get('games')||[])){
    let rv; try{ rv=buildReview(g.pgn,g.an,{label:''},g.pm); }catch{ continue; }
    const h=rv.headers, me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null;
    for(const m of rv.moves){
      if(!['mistake','blunder','miss'].includes(m.cls)||!m.bestUci||(me&&m.color!==me)) continue;
      const ls=rv.an[m.i-1]||[]; if(!ls.length) continue; const wb=winOf(ls[0].s);
      out.push({fen:rv.fens[m.i-1], moves:[m.bestUci], accept:ls.filter(l=>wb-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, rating:0, wb:m.wb, color:m.color,
        played:m.san, cls:m.cls, n:Math.ceil(m.i/2), game:`${h.White&&h.White!=='?'?h.White:'Bianco'} – ${h.Black&&h.Black!=='?'?h.Black:'Nero'}`});
    }
  }
  return out;
}
let GE_CACHE={key:null,val:[],games:0};
function gameErrors(){
  const lib=store.get('games')||[], key=lib.map(g=>g.when+':'+(g.label||'')).join('|');
  if(GE_CACHE.key===key) return GE_CACHE;
  const out=[]; let games=0;
  for(const g of lib){
    let rv; try{ rv=buildReview(g.pgn,g.an,{label:''},g.pm); }catch{ continue; }
    const h=rv.headers, me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null; games++;
    for(const m of rv.moves){
      if(!['mistake','blunder','miss'].includes(m.cls)||(me&&m.color!==me)) continue;
      const e=moveErrKind(rv, m.i); if(!e) continue;
      const gid=`g:${g.when||0}:${m.i}`, label=`${h.White&&h.White!=='?'?h.White:'Bianco'} – ${h.Black&&h.Black!=='?'?h.Black:'Nero'}`;
      const ls=rv.an[m.i-1]||[], wb0=ls[0]?winOf(ls[0].s):50;
      const p0={fen:rv.fens[m.i-1], moves:[m.bestUci], accept:ls.filter(l=>wb0-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, id:gid, rating:1000};
      const hh=rv.hist[m.i-1], ra0=rv.an[m.i]?.[0];
      let topics=[]; if(['tattico','calcolo'].includes(e.cause)) try{ topics=analyzeLine(rv.fens[m.i-1], (ls[0]?.pv||[]).slice(0,5)).topics; }catch{}
      out.push({...e, id:gid, p:p0, label, n:Math.ceil(m.i/2), played:m.san, playedUci:hh.from+hh.to+(hh.promotion||''), fen:rv.fens[m.i-1], bestPv:ls[0]?.pv||[], replyPv:ra0?.pv||[], wb:m.wb, wa:m.wa, topics, gi:lib.indexOf(g), ply:m.i, phase:m.phase, when:g.when||Date.now(), cls:m.cls});
      const ra=rv.an[m.i]||[];
      if(['minaccia','calcolo'].includes(e.cause)&&ra[0]?.pv?.[0]){ const w0=winOf(ra[0].s);
        out.push({...e, id:'gt'+gid.slice(1), kind:'gthreat', label, n:Math.ceil(m.i/2), played:m.san, phase:m.phase, when:g.when||Date.now(), cls:m.cls,
          p:{fen:rv.fens[m.i], moves:[ra[0].pv[0]], accept:ra.filter(l=>w0-winOf(l.s)<=3).map(l=>l.pv[0]), setup:false, id:'gt'+gid.slice(1), rating:1000}}); }
    }
  }
  GE_CACHE={key, val:out, games}; return GE_CACHE;
}
function myProfile(){ const ge=gameErrors(); return gameProfile(ge.val.filter(e=>e.kind!=='gthreat'), ge.games); }
const CODE_MOTIF={hangs:'defend', allowsMate:'mate', allowsMateLine:'mate', allowsTactic:'threat', missedMate:'mate', missedMaterial:'hanging'};
function gameMotifLog(){ const out=[]; for(const e of gameErrors().val.filter(x=>x.kind!=='gthreat')){ const ms=e.code==='missedTactic'?e.motifs.filter(m=>MOTIF_NAMES[m]):CODE_MOTIF[e.code]?[CODE_MOTIF[e.code]]:[]; for(const m of [...new Set(ms)]) out.push({t:e.when, m, ok:false, src:'game'}); } return out; }
function solverStart(p){ const g=new Chess(p.fen); if(p.setup!==false&&p.moves?.length){ try{ g.move(uciObj(p.moves[0])); }catch{} } return {fen:g.fen(), uci:p.moves?.[p.setup!==false?1:0]}; }
function attemptMotifs(){
  if(T.task==='threat') return ['threat']; if(T.task==='exchange') return ['count']; if(T.task==='hawk') return ['hanging']; if(T.task) return [];
  const p=T.p; if(!p?.moves?.length) return [];
  if(p.kind) return [KIND_MOTIF[p.kind]].filter(Boolean);
  const ms=(p.themes||[]).filter(x=>MOTIF_NAMES[x]); const st=solverStart(p);
  if(st.uci) try{ ms.push(...motifsOf(st.fen, st.uci)); }catch{}
  return ms;
}
function keyIdea(p){
  const st=solverStart(p); if(!st.uci) return '';
  let ideas=[], mot=[]; try{ ideas=moveIdeas(st.fen, st.uci); mot=motifsOf(st.fen, st.uci).filter(x=>THEME_NAMES[x]); }catch{}
  const rest=p.moves.slice(p.setup!==false?2:1);
  return `<div class="key"><b>Perché funziona:</b> ${fig(uciToSan(st.fen,st.uci))} ${ideas.length?ideas.join(' e '):'è la mossa più forte'}${mot.length?` (${mot.map(x=>THEME_NAMES[x].toLowerCase()).join(', ')})`:''}.${rest.length?` Poi: ${fig(pvToSan(fenAfter(st.fen,[st.uci]),rest,8))}.`:''}</div>`;
}
function stopTrain(){ clearInterval(tTimer); tTimer=null; }
function enterTrain(v){ if(T&&!T.t0) T.t0=performance.now(); X=null; SEL=null; engine.halt(); document.querySelector('.gameover')?.remove(); view=v; buildSquares(); renderBoard(false); renderPlayers(); renderPanel(); try{ scrollTo(0,0); }catch{} }
function startPuzzle(p, mode, extra={}){
  flushPending();
  const keep = mode==='rush' ? {rush:T?.rush, rushSeen:T?.rushSeen} : mode==='mistakes' ? {list:T?.list, mi:T?.mi} : {};
  clearInterval(memoTimer);
  T={...keep, ...extra, mode, p, c:new Chess(p.fen), idx:0, state:'play', failed:false, usedHelp:false, mark:null, hintSq:null, blindHidden:false};
  flipped = solverColor(p)==='b';
  enterTrain(mode==='rush'?'rush':'puzzle');
  if(p.setup!==false){ T.state='wait'; renderPanel(); const myT=T;
    setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(p.moves[0])); T.idx=1; T.state='play'; sound(mv); T.lastMv=mv;
      if(T.task==='threat'){ T.realFen=T.c.fen(); T.c=new Chess(flipFen(T.realFen)); T.state='guess'; }
      renderBoard(true); renderPanel(); if(T.blind) startMemo(); },650); }
  else if(T.blind) startMemo();
}
let memoTimer=null;
function startMemo(){
  const myT=T, s=tstats(); T.state='memo'; T.memoMs=T.memoFixed||s.blindMs; T.memoEnd=performance.now()+T.memoMs; renderBoard(false); renderPanel();
  clearInterval(memoTimer);
  memoTimer=setInterval(()=>{ if(T!==myT){ clearInterval(memoTimer); return; }
    const left=T.memoEnd-performance.now(); const el=$('memo-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s';
    if(left<=0){ clearInterval(memoTimer); T.blindHidden=true; T.state='play'; T.t0=performance.now(); renderBoard(false); renderPanel(); } },100);
}
function recordResult(ok){ if(T?.task==='threat') try{ bumpDay('threat'); }catch{} legacyRecord(ok); try{ coachRecord(ok); }catch(e){ console.warn(e); } if(T?.intense) try{ intRecord(ok); }catch(e){ console.warn(e); } }
const CHANCE={eval:0.2, exchange:1/3, pick:0.5};
function exDesc(){ if(T.task&&T.task!=='calc') return {task:T.task}; if(T.task==='calc') return {task:'calc'}; if(T.gameItem) return T.gameItem.kind==='gthreat'?{task:'gthreat'}:{cause:T.gameItem.cause}; if(T.p?.kind) return {kind:T.p.kind}; return {themes:(T.p?.themes||[]).filter(x=>!/^mateIn/.test(x))}; }
function exDiff(){ const p=T.p||{};
  switch(T.task){ case 'line': return ({3:950,5:1150,7:1350,9:1450})[p.moves?.length]||1150; case 'vis': return 650+70*(T.n||2); case 'pick': return 1100; case 'eval': return 1050;
    case 'cands': return 1100; case 'exchange': return 800+60*(T.q?.seq?.length||2); case 'hawk': return 750+90*(T.answer?.length||1); case 'recall': return 500+25*(new Chess(p.fen).board().flat().filter(Boolean).length); case 'think': return 1200; }
  return p.d||p.rating||(T.gameItem?1000:900); }
function chanceOf(){ if(T.task==='mental'&&T.mk==='checks') return 0.5; if(T.task==='struct'&&T.Q?.choice) return 1/T.Q.choice.length; if(T.task==='vis'){ const q=T.q; return q.kind==='where'?0.03:q.kind==='what'?1/q.choices.length:q.kind==='legal'?0.5:1/3; } return CHANCE[T.task]||0; }
const cardable=()=>!!T?.p?.moves?.length && (!T.task||['threat','line','calc'].includes(T.task)) && T.mode!=='rush' && !T.lesson && !T.exam;
function cardMeta(){ const p=T.p, gi=T.gameItem; const solver=Math.ceil((p.moves.length-(p.setup===false?0:1))/2);
  const m={kind:p.kind||null, task:T.task||null, src:p.id||null, exp:expectedMs({solverMoves:solver})};
  if(gi) Object.assign(m,{p:gi.p, game:gi.label, cause:gi.cause, gkind:gi.kind});
  return m; }
function coachRecord(ok){
  if(!T||view==='coords') return;
  const now=Date.now(), ms=T.t0?Math.round(performance.now()-T.t0):null;
  const score=Math.max(0,Math.min(1,T.score ?? (ok?1:0)));
  const P={rec:{score, d:exDiff(), chance:chanceOf(), ms, now, motif:attemptMotifs()[0], verify:!!T.verify, w:T.mode==='rush'?0.5:1}, ex:exDesc(),
    card: cardable()&&!(T.intense&&ok&&!tstats().cards?.[T.gameItem?.id||puzzleId(T.p)])?{id:T.gameItem?.id||puzzleId(T.p), meta:cardMeta()}:null, hint:!!T.usedHelp, type:T.sessItem?.type||T.task||'puzzle', topics:T.p?.topics||null};
  T.recMs=ms; T.xpGain=xpFor(P.rec.d, score>=1, P.hint);
  if(T.tutorHint&&ok){ P.rec.score=0.6; P.attempts=2; }
  if(ok && P.rec.score>=1 && P.card && !T.intense){ T.pending=P; T.askConf=true; return; }   // prima chiedo quanto eri sicuro
  T.cardInfo=commitRecord(P, null);
}
function addTime(s, ms){ if(!ms||ms<0) return; const k=dayKey(Date.now()); s.time={...(s.time||{}), [k]:((s.time||{})[k]||0)+Math.min(ms, 10*60000)}; }
/** Tetto ai ripassi salvati (lo spazio del telefono è limitato): si tolgono prima quelli già imparati meglio e non in scadenza. */
const CARD_CAP=4000;
function pruneCards(cards, now){ const drop=Object.values(cards).filter(c=>!String(c.id).startsWith('R:')&&c.due>now).sort((a,b)=>(b.S||0)-(a.S||0)).slice(0,600); const out={...cards}; for(const c of drop) delete out[c.id]; return out; }
function commitRecord(P, conf){
  const s=tstats(), r={...P.rec}; addTime(s, r.ms);
  if(P.topics?.length){ s.tstat={...(s.tstat||{})}; for(const t of P.topics) s.tstat[t]=topicUpdate(s.tstat[t], P.rec.score>=1&&conf!=='guess', P.rec.score>=1?r.ms:null); }
  if(conf==='unsure') r.score=Math.min(r.score,0.75); if(conf==='guess') r.score=Math.min(r.score,0.4);
  s.model=applyResult(s.model, P.ex, r); s.mhist=snapshot(s.mhist, s.model, r.now);
  let info=null;
  if(P.card){ const prev=s.cards?.[P.card.id]||newCard(P.card.id, P.card.meta);
    const g=gradeAttempt({ok:P.rec.score>0, ms:r.ms, attempts:P.attempts||1, hint:P.hint, conf, expected:P.card.meta.exp});
    const nc=srsReview({...prev, ...P.card.meta}, g, r.now, {ms:r.ms??undefined, conf:conf||undefined, hint:P.hint||undefined});
    s.cards={...(s.cards||{}), [P.card.id]:nc}; info={g, due:nc.due, S:nc.S};
    if(Object.keys(s.cards).length>CARD_CAP) s.cards=pruneCards(s.cards, r.now||Date.now()); }
  if(SESS) SESS.results.push({type:P.type, score:r.score, skills:Object.keys(skillsOf(P.ex)), ms:r.ms, verify:r.verify});
  const okX=P.rec.score>=1&&conf!=='guess', xp=xpFor(r.d, okX, P.hint), dk=dayKey(r.now||Date.now());
  s.xp=(s.xp||0)+xp; s.xpDay={...(s.xpDay||{}), [dk]:((s.xpDay||{})[dk]||0)+xp}; if(T) T.xpGain=xp;
  if(SESS){ SESS.xp=(SESS.xp||0)+xp; SESS.run=okX?(SESS.run||0)+1:0; SESS.best=Math.max(SESS.best||0, SESS.run); }
  saveStats(s); return info;
}
function flushPending(conf=null){ if(T?.pending){ const P=T.pending; T.pending=null; T.askConf=false; T.cardInfo=commitRecord(P, conf); } }
window.addEventListener('pagehide',()=>{ try{ flushPending(); }catch{} });
function cardInfoText(){ const i=T?.cardInfo; if(!i) return ''; const d=(i.due-Date.now())/SDAY;
  return d<0.05?'Lo riproverai fra qualche minuto, in questa sessione.':`Prossimo ripasso fra ${d<1.5?'circa un giorno':Math.round(d)+' giorni'} (${['','sbagliato','a fatica','bene','facile'][i.g]}).`; }
function confBtns(){ return T?.askConf ? '<button type="button" class="cbtn g" data-act="train-conf:sure">Sicuro</button><button type="button" class="cbtn" data-act="train-conf:unsure">Incerto</button><button type="button" class="cbtn" data-act="train-conf:guess">A caso</button>' : ''; }
const confAsk=()=>T?.askConf?cdesc('<b>Quanto eri sicuro?</b> Serve a decidere quando ripassarlo: una risposta giusta per caso non è un’abilità.'):'';
function legacyRecord(ok){
  const s=tstats();
  if(!T.lesson){ const ms=attemptMotifs(); if(ms.length) s.mlog=logAttempt(s.mlog, ms, ok&&!(T.task==='threat'&&!T.guessOk), Date.now()); }
  if(T.exam){ Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); return; }
  if(T.lesson){ s.lessons={...(s.lessons||{}),[T.lesson.id]:true}; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); return; }
  if(T.task){ const k=T.task, okk = k==='threat' ? ok && T.guessOk : ok; s.skills={...(s.skills||{})}; const st={...(s.skills[k]||{ok:0,n:0})}; st.n++; if(okk) st.ok++; s.skills[k]=st;
    if((k==='calc'||k==='line'||k==='vis')&&okk) s.blindOk=(s.blindOk||0)+1; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); T.skillOk=okk; return; }
  const rated = T.mode==='puzzle' && (!T.smart || T.smart==='new' || T.smart==='blind');
  if(T.smart){
    const id=puzzleId(T.p), nx=schedule(s.srs[id], ok, Date.now());
    if(nx) s.srs[id]={...nx, ...(T.p.setup===false?{p:T.p}:{})}; else delete s.srs[id];
    T.srsInfo = T.smart==='review' || !ok ? (nx ? `Lo rivedrai tra ${Math.round((nx.due-Date.now())/864e5)} ${Math.round((nx.due-Date.now())/864e5)===1?'giorno':'giorni'}.` : 'Schema imparato: esce dai ripassi.') : '';
    if(T.smart==='blind'){ s.blindMs=nextBlindMs(s.blindMs, ok); if(ok) s.blindOk=(s.blindOk||0)+1; }
    if(!s.seen.includes(id)) s.seen.push(id);
  }
  if(rated||T.smart==='mistake'||T.p.kind){ for(const th of (T.p.kind?[kindTheme(T.p)]:T.p.themes?.length?T.p.themes.filter(x=>!/^mateIn/.test(x)):[T.smart==='mistake'?'own':'altro'])){ const st=s.th[th]||{ok:0,n:0}; st.n++; if(ok) st.ok++; s.th[th]=st; } }
  if(rated){ s.recent=[...(s.recent||[]), ok?1:0].slice(-40); }
  if(T.mode==='puzzle' && rated){ const before=s.rating; s.rating=updateRating(s.rating,T.p.rating,ok,s.played); T.delta=s.rating-before; s.played++;
    if(ok){ s.solved++; s.streak++; s.best=Math.max(s.best,s.streak); } else s.streak=0; if(!s.seen.includes(puzzleId(T.p))) s.seen.push(puzzleId(T.p)); }
  if(T.mode==='rush' && ok) T.rush.score++;
  Object.assign(s, recordDay(s, Date.now(), s.rating));
  saveStats(s);
}
function puzzleMove(from,to,promotion,dragged){
  if(T?.repDrill && T.state==='play') return repDrillMove(from,to,promotion);
  if(T?.repStudy){ const r=getReps(), x=r.list.find(z=>z.id===T.repStudy.id); let mv; try{ mv=new Chess(T.c.fen()).move({from,to,promotion}); }catch{ return renderBoard(false); }
    const u=mv.from+mv.to+(mv.promotion||''), node=repNodeAt(x.tree, T.repStudy.path);
    if(!node.children.some(c=>c.uci===u)){ const sans=[...T.repStudy.path, u].map((v,i,a)=>null); const g=new Chess(); const line=[...T.repStudy.path,u].map(v=>g.move(uciObj(v)).san); repAddLine(x.tree, line); saveReps(r); toast(`${mv.san} aggiunta al repertorio`); }
    sound(mv); repStudyGo([...T.repStudy.path, u]); repEngineCheck(); return; }
  if(T?.task==='think' && T.state==='play' && T.stage==='threat'){
    let mv; try{ mv=new Chess(flipFen(T.p.fen)).move({from,to,promotion}); }catch{ return renderBoard(false); }
    T.threatGuess=mv.from+mv.to+(mv.promotion||''); sound(mv); T.stage='line'; T.frozen=T.p.fen; T.c=new Chess(T.p.fen); T.entered=[]; renderBoard(false); renderPanel(); return;
  }
  if(T?.task==='think' && T.state==='play'){
    if(T.stage==='cands'){ const u=from+to+(promotion||''); if(!T.cands.includes(u)&&T.cands.length<3){ T.cands.push(u); try{ sound(new Chess(T.p.fen).move({from,to,promotion})); }catch{} }
      T.arrowsList=T.cands.map((x,i)=>({u:x,c:ARC.own,n:i+1})); renderBoard(false); renderPanel(); return; }
    if(T.stage==='line'){ if(T.entered.length>=10) return renderBoard(false); let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
      T.entered.push(mv.from+mv.to+(mv.promotion||'')); sound(mv); lineArrows(); renderBoard(false); renderPanel(); return; }
  }
  if(T?.task==='line' && T.state==='play'){
    if(T.entered.length>=12) return renderBoard(false);
    let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
    T.entered.push(mv.from+mv.to+(mv.promotion||'')); sound(mv); lineArrows(); renderBoard(false); renderPanel(); return;
  }
  if(T?.task==='cands' && T.state==='play'){
    const u=from+to+(promotion||''); if(!T.cands.includes(u)){ T.cands.push(u); try{ sound(new Chess(T.p.fen).move({from,to,promotion})); }catch{} }
    renderBoard(false); renderPanel(); if(T.cands.length>=3) compareCands(); return;
  }
  if(T?.task==='guess' && T.state==='play') return guessMove(from,to,promotion);
  if(T?.task==='threat' && T.state==='guess'){
    const u=from+to+(promotion||''), it=T.p, ok=u===it.threat||(it.threatAccept||[]).includes(u);
    let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
    sound(mv); T.guessOk=ok; T.state='guessed'; T.mark={sq:to,cls:ok?'best':'blunder'}; renderBoard(!dragged); renderPanel();
    const myT=T;
    setTimeout(()=>{ if(T!==myT) return; T.c=new Chess(T.realFen); T.mark=null; T.arrowU=it.threat; T.arrowC='var(--arrow-threat)'; T.state='play'; renderBoard(false); renderPanel(); }, ok?900:1400);
    return;
  }
  if(!T||T.state!=='play') return renderBoard(false);
  const p=T.p, fen=T.c.fen(), uci=from+to+(promotion||'');
  const first = T.idx===(p.setup===false?0:1);
  if(judge(fen, p.moves[T.idx], uci, first?(p.accept||[]):[])==='wrong'){
    let mv; try{ mv=T.c.move({from,to,promotion}); }catch{ return renderBoard(false); }
    sound(mv); T.state='wrong'; T.blindHidden=false; T.mark={sq:to,cls:'blunder'}; renderBoard(!dragged);
    if(!T.failed){ T.failed=true; recordResult(false); }
    if(T.mode==='rush'){ T.rush.lives--; renderPanel(); const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },750); return; }
    if(T.exam){ EXAMST.errors++; EXAMST.results?.push({ok:false, theme:T.p.examTheme}); clearInterval(examTimer); renderPanel(); const myT=T; setTimeout(()=>{ if(T===myT) nextExam(); },900); return; }
    T.why={san:mv.san, text:quickWhy(fen, uci), hint:hintMotif(fen, p.moves[T.idx])}; T.arrowPrev={u:T.arrowU,c:T.arrowC}; renderPanel();
    explainWrong(T, fen, uci);
    return;
  }
  const mv=T.c.move({from,to,promotion}); sound(mv); T.idx++; T.mark={sq:to,cls:'best'}; T.hintSq=null;
  if(T.idx>=p.moves.length || T.c.isGameOver()){
    T.state='solved'; T.blindHidden=false; if(!T.failed) recordResult(!T.usedHelp); renderBoard(!dragged); renderPanel(); renderPlayers();
    if(!T.failed&&!T.usedHelp&&T.mode!=='rush'&&!T.exam){ const bd=document.getElementById('board'); bd?.classList.remove('flash'); void bd?.offsetWidth; bd?.classList.add('flash'); }
    if(T.intense&&!T.failed&&!T.usedHelp){ const myT=T; setTimeout(()=>{ if(T===myT&&T.state==='solved') intenseNext(); }, INT_ADV); }
    if(T.mode==='rush'){ const myT=T; setTimeout(()=>{ if(T===myT) nextRush(); },500); }
    if(T.exam){ EXAMST.results?.push({ok:true, theme:T.p.examTheme}); clearInterval(examTimer); const myT=T; setTimeout(()=>{ if(T===myT) nextExam(); },500); }
    return;
  }
  T.state='wait'; renderBoard(!dragged); renderPanel(); const myT=T;
  setTimeout(()=>{ if(T!==myT) return; const r=T.c.move(uciObj(p.moves[T.idx])); T.idx++; T.mark=null; T.state='play'; sound(r); if(T.gmMode) T.blindHidden=true; renderBoard(true); renderPanel(); },500);
}
function quickWhy(fen, uci){
  const sc=safetyCheck(fen, uci).find(x=>x.type==='allowsMate'||x.type==='hangs'); return sc?sc.text:'';
}
function hintMotif(fen, sol){ if(!sol) return ''; let m=[]; try{ m=motifsOf(fen, sol); }catch{} if(m.includes('mate')) return 'qui c’è uno scacco matto'; const k=m.find(x=>THEME_NAMES[x]); return k?`la mossa giusta è ${({fork:'una forchetta',pin:'un’inchiodatura',skewer:'un’infilata',discovered:'un attacco di scoperta',doubleCheck:'uno scacco doppio',backrank:'un matto sulla traversa'})[k]||THEME_NAMES[k].toLowerCase()}`:''; }
async function explainWrong(myT, fen, uci){
  if(!(await ensureEngine())||T!==myT||T.state!=='wrong') return;
  const af=fenAfter(fen,[uci]); if(new Chess(af).isGameOver()) return;
  const r=await engine.search(af,'go depth 11 movetime 1000'); if(T!==myT||T.state!=='wrong'||!r?.length) return;
  const rep=r[0].pv[0], me=new Chess(fen).turn(), sw=scoreWhite(r[0], new Chess(af).turn()), mine=me==='w'?sw:{...sw, cp:sw.cp!=null?-sw.cp:undefined, mate:sw.mate!=null?-sw.mate:undefined};
  let ideas=[]; try{ ideas=moveIdeas(af, rep); }catch{}
  const res = mine.mate!==undefined ? (mine.mate>0?'resti comunque in vantaggio':'subisci un matto forzato') : mine.cp>=500?'resti in vantaggio, ma c’era una mossa molto più forte':mine.cp>=300?'resti in vantaggio, ma molto meno di quanto potevi':mine.cp>=80?'il vantaggio quasi sparisce':mine.cp>-80?'la posizione torna pari':'passi in svantaggio';
  T.why.reply={san:uciToSan(af,rep), ideas, res, ev:fmtEval(mine)}; T.arrowU=rep; T.arrowC='var(--arrow-threat)'; renderBoard(false); renderPanel();
}
function retryPuzzle(){
  if(!T||T.state!=='wrong') return; T.c.undo(); T.state='play'; T.mark=null; T.why=null;
  if(T.arrowPrev){ T.arrowU=T.arrowPrev.u; T.arrowC=T.arrowPrev.c; T.arrowPrev=null; }
  renderBoard(false); renderPanel();
}
function showSolution(){
  if(!T||T.state==='solved') return;
  if(T.state==='wrong'&&T.arrowPrev){ T.arrowU=T.arrowPrev.u; T.arrowC=T.arrowPrev.c; T.arrowPrev=null; } T.why=null;
  if(!T.failed){ T.failed=true; recordResult(false); }
  T.usedHelp=true; T.state='shown'; T.hintSq=null; T.blindHidden=false; clearInterval(memoTimer); const myT=T;
  if(T.c.history().length>=T.idx+1 && T.mark?.cls==='blunder') T.c.undo();
  const step=()=>{ if(T!==myT||T.idx>=T.p.moves.length){ if(T===myT){ T.state='solved'; T.mark=null; renderPanel(); renderPlayers(); } return; }
    const mv=T.c.move(uciObj(T.p.moves[T.idx])); T.idx++; T.mark={sq:mv.to,cls:'best'}; sound(mv); renderBoard(true); setTimeout(step,650); };
  step();
}
async function nextPuzzle(){
  const list=await loadPuzzles(); if(!list.length){ T={mode:'puzzle',empty:true}; return enterTrain('puzzle'); }
  const s=tstats(); startPuzzle(pickPuzzle(list, s.rating, new Set(s.seen)), 'puzzle');
}
let RUSHLIST=null;
async function startRush(){
  const P_=await tacticPool(); RUSHLIST ??= P_.all.map(x=>({fen:x.fen, moves:x.moves, accept:x.accept||[], setup:false, id:x.id, d:x.d, rating:x.d, topics:x.topics, kind:x.kind||null, themes:[]}));
  const list=RUSHLIST; if(!list.length) return;
  stopTrain(); T={rush:{score:0,lives:3,end:performance.now()+180000,level:650},rushSeen:[]};
  nextRush();
  tTimer=setInterval(()=>{ if(!T?.rush) return stopTrain(); const left=T.rush.end-performance.now(); const el=$('t-time'); if(el) el.textContent=fmt(Math.max(0,left));
    if(left<=0&&!T.rush.over) endRush(); },200);
}
function nextRush(){
  const r=T?.rush; if(!r||r.over) return;
  if(r.lives<=0||performance.now()>=r.end) return endRush();
  const p=pickPuzzle(RUSHLIST||PUZ, r.level, new Set(T.rushSeen)); T.rushSeen.push(puzzleId(p)); r.level+=60;
  startPuzzle(p,'rush');
}
function endRush(){ const r=T.rush; r.over=true; T.state='over'; stopTrain(); bumpDay('rush'); const s=tstats(); r.record=r.score>s.rushBest; s.rushBest=Math.max(s.rushBest,r.score); saveStats(s); soundTone(r.record?[523,659,784,1047]:[523,523]); renderPanel(); }
function startCoords(){ stopTrain(); T={mode:'coords',score:0,started:false,over:false,target:randomSquare(),flash:null}; flipped=false; enterTrain('coords'); }
function coordsGo(){ T.started=true; T.over=false; T.score=0; T.end=performance.now()+30000; T.target=randomSquare(); renderBoard(false); renderPanel();
  tTimer=setInterval(()=>{ if(view!=='coords'||!T||T.mode!=='coords') return stopTrain(); const left=T.end-performance.now(); const el=$('t-time'); if(el) el.textContent=fmt(Math.max(0,left));
    if(left<=0){ stopTrain(); T.over=true; T.started=false; const s=tstats(); T.record=T.score>s.coordsBest; s.coordsBest=Math.max(s.coordsBest,T.score); saveStats(s); renderBoard(false); renderPanel(); } },100); }
function coordsTap(sq){
  if(!T||!T.started||T.over) return;
  const ok=sq===T.target; if(ok){ T.score++; T.target=randomSquare(Math.random,T.target); }
  T.flash={sq,ok}; renderBoard(false); renderPanel();
  const f=T.flash; setTimeout(()=>{ if(T?.flash===f){ T.flash=null; renderBoard(false); } },220);
}
function startLesson(l, extra={}){
  startPuzzle({fen:l.fen, moves:l.moves, accept:l.accept||[], setup:false, id:'L'+l.id, rating:0}, 'puzzle', {lesson:l, ...extra});
}
let exRot=0;
async function startSkill(type, extra={}){
  flushPending();
  const s=tstats(), seen=new Set(s.seen);
  if(type==='threat'){ const L=await loadThreats(); if(!L.length) return nextPuzzle(); let pool=L.filter(x=>!seen.has(puzzleId(x))); if(!pool.length) pool=L;
    const it=extra.item||pickNear(pool, extra.target); s.seen.push(puzzleId(it)); saveStats(s);
    return startPuzzle({...it, moves:[it.setupMove, it.moves[0]], setup:true}, 'puzzle', {task:'threat', ...extra}); }
  if(type==='calc'){ const L=await loadCalcs(); if(!L.length) return nextPuzzle(); const st=s.skills?.calc, long=st&&st.n>=6&&st.ok/st.n>=0.75;
    let pool=L.filter(x=>!seen.has(puzzleId(x))&&(long?x.line.length>=4:x.line.length<=2)); if(!pool.length) pool=L;
    const it=extra.item||pickNear(pool, extra.target); s.seen.push(puzzleId(it)); saveStats(s);
    return startPuzzle(it, 'puzzle', {task:'calc', blind:true, showFen:it.show, memoFixed:6000+it.line.length*1500, ...extra}); }
  if(type==='line') return startLine(extra);
  if(type==='think') return startThink(extra);
  if(type==='mental') return startMental(extra);
  if(type==='vis') return startVis(extra);
  if(type==='pick') return startPick(extra);
  const fens=(await allItems()).map(x=>x.fen).concat((await loadPuzzles()).map(x=>x.fen));
  if(type==='exchange'){ const want=['win','equal','lose'][exRot++%3]; let q=null;
    for(let i=0;i<80&&!q;i++) q=exchangeQuestion(fens[Math.floor(Math.random()*fens.length)], want);
    if(!q) return nextPuzzle();
    T={mode:'puzzle', task:'exchange', q, p:{fen:q.fen, moves:[], setup:false}, c:new Chess(q.fen), state:'choice', arrowU:q.uci, arrowC:'rgba(92,139,176,.85)', ...extra};
    flipped=new Chess(q.fen).turn()==='b'; return enterTrain('puzzle'); }
  if(type==='hawk'){ let q=null;
    for(let i=0;i<80&&!q;i++){ const f=fens[Math.floor(Math.random()*fens.length)]; const a=hangingAll(f); if(a.length>=1&&a.length<=4) q={fen:f, answer:a}; }
    if(!q) return nextPuzzle();
    T={mode:'puzzle', task:'hawk', q, answer:q.answer, marks:new Set(), p:{fen:q.fen, moves:[], setup:false}, c:new Chess(q.fen), state:'tap', ...extra};
    flipped=new Chess(q.fen).turn()==='b'; return enterTrain('puzzle'); }
  if(type==='eval'){ const pool=(await loadCalcs()).map(x=>x.show).concat((await loadThreats()).map(x=>x.fen)); const f=pool[Math.floor(Math.random()*pool.length)];
    T={mode:'puzzle', task:'eval', p:{fen:f, moves:[], setup:false}, c:new Chess(f), state:'choice', ...extra}; flipped=false; enterTrain('puzzle');
    const myT=T; if(!(await ensureEngine())) return; const r=await engine.search(f,'go depth 14 movetime 2500'); if(T!==myT||!r?.length) return; T.ev=scoreWhite(r[0], new Chess(f).turn()); T.evLine=r[0].pv; renderPanel(); return; }
  if(type==='cands'){ const L=await loadMotifs(); const it=L[Math.floor(Math.random()*L.length)];
    T={mode:'puzzle', task:'cands', p:{fen:it.fen, moves:[], setup:false}, c:new Chess(it.fen), cands:[], state:'play', ...extra}; flipped=new Chess(it.fen).turn()==='b'; return enterTrain('puzzle'); }
  if(type==='recall'){ const pool=(await loadCalcs()).map(x=>x.show).concat((await loadThreats()).map(x=>x.fen)); const lvl=tstats().recallLvl||12;
    let f=null; for(let i=0;i<80&&!f;i++){ const c=pool[Math.floor(Math.random()*pool.length)]; const n=new Chess(c).board().flat().filter(Boolean).length; if(Math.abs(n-lvl)<=3) f=c; }
    f ??= pool[0];
    T={mode:'puzzle', task:'recall', p:{fen:f, moves:[], setup:false}, c:new Chess(f), placed:{}, brush:'wp', state:'memo', ...extra}; flipped=false; enterTrain('puzzle');
    const myT=T; T.memoEnd=performance.now()+7000; clearInterval(memoTimer);
    memoTimer=setInterval(()=>{ if(T!==myT){ clearInterval(memoTimer); return; } const left=T.memoEnd-performance.now(); const el=$('memo-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s'; if(left<=0){ clearInterval(memoTimer); T.state='place'; renderBoard(false); renderPanel(); } },100);
    return; }
  if(type==='convert'){ const items=(await loadMotifs()).concat(await loadPuzzles()); let c=null;
    for(let i=0;i<120&&!c;i++) c=conversionFen(items[Math.floor(Math.random()*items.length)]);
    if(!c) return nextPuzzle();
    return startGame(undefined, {id:'conv', n:'Converti il vantaggio', fen:c.fen, me:c.me, elo:1500, goal:'win', next:extra.sessItem?'train-sess-next':extra.smart?'train-smart':'train-skill:convert',
      tip:'Sei in vantaggio: scambia i pezzi (non i pedoni), metti al sicuro il re, non lasciare pezzi in presa e spingi i pedoni quando la scacchiera si svuota.'}); }
}
/* ---- Calcolo sui diagrammi: la scacchiera resta ferma ---- */
const ARC={own:'rgba(92,139,176,.9)',opp:'rgba(224,120,60,.9)',ok:'rgba(129,182,76,.92)',bad:'rgba(224,80,60,.92)'};
function lineArrows(){
  if(!T) return;
  T.arrowsList=T.entered.map((u,i)=>{ const st=T.steps?.[i]; return {u, c: st ? (st.ok?ARC.ok:ARC.bad) : (i%2===0?ARC.own:ARC.opp), n: Math.floor(i/2)+1}; });
}
async function startLine(extra={}){
  const s=tstats(), L=await loadLines(); if(!L.length) return startSkill('calc',extra);
  const lv=LINE_LEVELS[s.lineSt?.lvl||0], seen=new Set(s.seen);
  let pool=L.filter(x=>lv.plies.includes(x.plies)&&!seen.has('L'+x.fen)); if(!pool.length) pool=L.filter(x=>lv.plies.includes(x.plies)); if(!pool.length) pool=L;
  flushPending(); const it=extra.item||pool[Math.floor(Math.random()*pool.length)]; s.seen.push('L'+it.fen); saveStats(s);
  T={mode:'puzzle', task:'line', p:{fen:it.fen, moves:it.line, setup:false, id:'L'+it.fen}, c:new Chess(it.fen), frozen:it.fen, entered:[], state:'play', mate:it.mate, lvl:lv, ...extra};
  flipped=new Chess(it.fen).turn()==='b'; enterTrain('puzzle');
}
/* ---- Processo completo: candidate -> variante -> valutazione, poi confronto con Stockfish ---- */
async function startThink(extra={}){
  flushPending();
  const s=tstats(), cm=s.model?.calculation?.mu??900, want=cm<1000?[3]:cm<1250?[5]:[7,9];
  const L=(await loadLines()).filter(x=>x.plies>=3), seen=new Set(s.seen);
  let pool=L.filter(x=>want.includes(x.plies)&&!seen.has('K'+x.fen)); if(!pool.length) pool=L.filter(x=>!seen.has('K'+x.fen)); if(!pool.length) pool=L;
  if(!pool.length) return false;
  const it=pool[Math.floor(Math.random()*pool.length)]; s.seen.push('K'+it.fen); saveStats(s);
  T={mode:'puzzle', task:'think', p:{fen:it.fen, moves:it.line, setup:false, id:'K'+it.fen}, c:new Chess(it.fen), cands:[], entered:[], stage:'cands', state:'play', ...extra};
  flipped=new Chess(it.fen).turn()==='b'; enterTrain('puzzle'); return true;
}
async function checkThink(){
  const myT=T; T.stage='check'; T.state='check'; renderPanel();
  if(!(await ensureEngine())){ T.stage='solved'; T.state='solved'; T.noEngine=true; return renderPanel(); }
  const fen=T.p.fen, turn=new Chess(fen).turn();
  const root=await engine.search(fen,'go depth 14 movetime 2500'); if(T!==myT) return;
  T.top=(root||[]).slice(0,3).map(l=>l.pv[0]); T.topLines=(root||[]).slice(0,3);
  const cs=candidatesScore(T.cands, T.top); T.cs=cs; const candScore=cs.bestFound?1:cs.found?0.5:0;
  // la variante: uguale alla soluzione finché coincide, poi ogni semimossa giudicata da Stockfish
  const sol=T.p.moves, k=commonPrefix(T.entered, sol), g=new Chess(fen); for(let i=0;i<k;i++) g.move(uciObj(T.entered[i]));
  T.steps=T.entered.map((u,i)=>i<k?{u,own:i%2===0,ok:true}:null);
  for(let i=k;i<T.entered.length;i++){ const j=await judgePly(g.fen(),T.entered[i]); if(T!==myT) return; T.steps[i]={u:T.entered[i],own:i%2===0,ok:!!j?.ok,best:j?.best}; g.move(uciObj(T.entered[i])); }
  const fb=T.steps.findIndex(x=>!x.ok), lineScore = fb<0 ? (T.entered.length>=Math.min(3,sol.length)?1:0.7) : fb/Math.max(1,T.entered.length)*0.6;
  // minaccia (solo laboratorio): la migliore mossa dell'avversario se toccasse a lui, se vince materiale o dà matto
  let threatScore=null;
  if(T.labItem){ const ff=flipFen(fen); let real=null, okSet=[];
    try{ const tr=await engine.search(ff,'go depth 12 movetime 1500'); if(T!==myT) return;
      const b=tr?.[0]; if(b){ const mv=new Chess(ff).move(uciObj(b.pv[0])); const gain=mv.captured?see(ff,b.pv[0]).net:0;
        if(b.s.mate>0||gain>=2) { real={u:b.pv[0], san:mv.san, mate:b.s.mate>0}; okSet=tr.filter(l=>lineCp(b.s)-lineCp(l.s)<=60).map(l=>l.pv[0]); } } }catch{}
    T.threatReal=real; threatScore = real ? (okSet.includes(T.threatGuess)?1:0) : (T.threatGuess==null?1:0.5); }
  // la valutazione della posizione finale della TUA variante
  const endFen=g.fen(); const eg=new Chess(endFen);
  let ev; if(eg.isCheckmate()) ev={mate:eg.turn()==='w'?-1:1}; else { const r=await engine.search(endFen,'go depth 12 movetime 1500'); if(T!==myT) return; ev=r?.[0]?scoreWhite(r[0],eg.turn()):{cp:0}; }
  T.endEv=ev; const b=evalBucket(ev), evalScore = T.given===b?1:Math.abs(T.given-b)===1?0.4:0;
  T.parts={cand:candScore, line:lineScore, eval:evalScore, threat:threatScore}; T.score=threatScore==null?(candScore+lineScore+evalScore)/3:(candScore+lineScore+evalScore+threatScore)/4;
  const s=tstats(), now=Date.now(), ms=T.t0?Math.round(performance.now()-T.t0):null;
  for(const [task,sc,d] of [['cands',candScore,1100],['line',lineScore,1100+80*sol.length],['eval',evalScore,1050]]) s.model=applyResult(s.model,{task},{score:sc,d,now,ms,w:0.8,chance:task==='eval'?0.2:0});
  s.mhist=snapshot(s.mhist,s.model,now); addTime(s, ms); Object.assign(s, recordDay(s, now, s.rating)); saveStats(s);
  if(SESS) SESS.results.push({type:'think', score:T.score, skills:['candidates','calculation','evaluation'], ms});
  T.stage='solved'; T.state='solved'; T.failed=T.score<0.67; lineArrows(); renderBoard(false); renderPanel();
}
async function judgePly(fen,u){
  const r=await engine.search(fen,'go depth 12 movetime 1500'); if(!r?.length) return null;
  let l=r.find(x=>x.pv[0]===u); if(!l){ const r2=await engine.search(fen,`go depth 12 movetime 1500 searchmoves ${u}`); l=r2?.[0]; }
  if(!l) return null;
  const loss=lineCp(r[0].s)-lineCp(l.s);
  return {ok: loss<=60 || (r[0].s.mate>0&&l.s.mate>0), best:r[0].pv[0]};
}
async function checkLine(){
  if(!T||T.task!=='line'||T.state!=='play'||!T.entered.length) return;
  const myT=T, sol=T.p.moves, k=commonPrefix(T.entered,sol);
  T.state='check'; T.steps=T.entered.map((u,i)=>i<k?{u,own:i%2===0,ok:true}:null); renderPanel();
  if(k<T.entered.length){
    if(!(await ensureEngine())){ for(let i=k;i<T.entered.length;i++) T.steps[i]={u:T.entered[i],own:i%2===0,ok:false}; }
    else { const g=new Chess(T.p.fen); for(let i=0;i<k;i++) g.move(uciObj(T.entered[i]));
      for(let i=k;i<T.entered.length;i++){ if(T!==myT) return; const u=T.entered[i], j=await judgePly(g.fen(),u); if(T!==myT) return;
        T.steps[i]={u,own:i%2===0,ok:!!j?.ok,best:j?.best}; g.move(uciObj(u)); lineArrows(); renderBoard(false); renderPanel(); } }
  }
  T.verdict=lineVerdict(T.p.fen,T.steps,sol); T.state='solved'; T.failed=!T.verdict.ok;
  if(!T.verdict.ok){ const good=T.steps.filter((x,i)=>x.own&&(T.verdict.firstBad<0||i<T.verdict.firstBad)).length; T.score=Math.min(0.6, good/Math.max(1,T.verdict.need)*0.6); }
  const s=tstats(); s.lineSt=nextLineLevel(s.lineSt,T.verdict.ok); saveStats(s); recordResult(T.verdict.ok);
  lineArrows(); renderBoard(false); renderPanel();
}
function animateLine(fen, ucis){
  if(!T) return; const myT=T; T.frozen=null; T.arrowsList=null; T.vmark=null; T.c=new Chess(fen); T.playing=true; T.lastMv=null; renderBoard(false); renderPanel();
  let i=0; const step=()=>{ if(T!==myT) return; if(i>=ucis.length){ T.playing=false; renderPanel(); return; }
    let mv; try{ mv=T.c.move(uciObj(ucis[i++])); }catch{ T.playing=false; return renderPanel(); } T.lastMv=mv; sound(mv); renderBoard(true); setTimeout(step,750); };
  setTimeout(step,400);
}
function masterSegment(n){
  const g=MASTER_GAMES[Math.floor(Math.random()*MASTER_GAMES.length)], mv=gameMoves(g); if(!mv||mv.length<n+8) return null;
  const i=6+Math.floor(Math.random()*(mv.length-n-6)); return {fen:mv[i].before, line:mv.slice(i,i+n).map(m=>m.from+m.to+(m.promotion||'')), src:`${g.white} – ${g.black}, ${g.year}`};
}
async function startVis(extra={}){
  const s=tstats(), n=VIS_STEPS[Math.min(s.visLvl||0,VIS_STEPS.length-1)], L=await loadLines();
  let seg=null, q=null;
  for(let t=0;t<30&&!q;t++){
    if(Math.random()<0.5||n>9){ seg=masterSegment(n); }
    else { const pool=L.filter(x=>x.plies>=n); const it=pool[Math.floor(Math.random()*pool.length)]; seg=it?{fen:it.fen,line:it.line.slice(0,n)}:masterSegment(n); }
    if(seg) q=visQuestion(seg.fen, seg.line);
  }
  if(!q) return startSkill('calc',extra);
  T={mode:'puzzle', task:'vis', p:{fen:seg.fen, moves:[], setup:false}, c:new Chess(seg.fen), frozen:seg.fen, line:seg.line, src:seg.src, q, n, state:'answer', ...extra};
  flipped=false; enterTrain('puzzle');
}
function visAnswer(a){
  if(!T||T.task!=='vis'||T.state!=='answer') return;
  const q=T.q, ok = q.kind==='where' ? a===q.answer : +a===q.answer;
  T.given=a; T.state='solved'; T.failed=!ok;
  if(q.kind==='where'){ T.vmark={[q.answer]:'rgba(129,182,76,.85)'}; if(!ok) T.vmark[a]='rgba(224,80,60,.8)'; }
  else if(q.kind==='what') T.vmark={[q.sq]:'rgba(92,139,176,.85)'};
  const s=tstats(); s.visLvl=nextVisLevel(s.visLvl||0,ok); saveStats(s); recordResult(ok); sound(ok?{san:'x',captured:'p'}:null); renderBoard(false); renderPanel();
}
async function startPick(extra={}){
  const L=(await loadLines()).filter(x=>x.plies>=3), motifs=await loadMotifs();
  const pool=L.map(x=>x.fen).concat(motifs.map(x=>x.fen));
  T={mode:'puzzle', task:'pick', p:{fen:pool[0]||START_FEN, moves:[], setup:false}, c:new Chess(pool[0]||START_FEN), frozen:pool[0]||START_FEN, state:'wait', ...extra}; flipped=false; enterTrain('puzzle');
  const myT=T; if(!(await ensureEngine())){ T.state='noengine'; return renderPanel(); }
  for(let t=0;t<6;t++){
    const f=pool[Math.floor(Math.random()*pool.length)]; const r=await engine.search(f,'go depth 13 movetime 2500'); if(T!==myT) return;
    const pair=r&&linePair(r,4); if(!pair) continue;
    Object.assign(T,{p:{fen:f,moves:[],setup:false}, c:new Chess(f), frozen:f, pair, state:'choice'}); flipped=new Chess(f).turn()==='b';
    T.arrowsList=[{u:pair.a.pv[0],c:ARC.own,n:'A'},{u:pair.b.pv[0],c:ARC.opp,n:'B'}];
    buildSquares(); renderBoard(false); renderPlayers(); renderPanel(); return;
  }
  T.state='noengine'; renderPanel();
}
function pickAnswer(i){
  if(!T||T.task!=='pick'||T.state!=='choice') return;
  const ok=+i===T.pair.better; T.given=+i; T.state='solved'; T.failed=!ok; recordResult(ok); renderPanel();
}
function lineCoach(){
  const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero';
  const chips=(ucis,steps,fen)=>{ const g=new Chess(fen); let n=g.moveNumber(), w=g.turn()==='w';
    return `<div class="lsteps">${ucis.map((u,i)=>{ let san; try{ san=g.move(uciObj(u)).san; }catch{ san=u; } const lab=(w?n+'. ':i===0?n+'… ':'')+san; if(!w) n++; w=!w;
      const st=steps?.[i]; return `<span class="${st?(st.ok?'ok':'bad'):steps?'pend':''}">${fig(lab)}${st?(st.ok?' ✓':' ✗'):''}</span>`; }).join('')||'<span class="pend">nessuna mossa</span>'}</div>`; };
  if(T.task==='line'){
    if(T.state==='play') return bubble(`<span class="t">Calcola fino in fondo: tocca al ${side}</span>`,
      (T.entered.length?'':cdesc(`Diagramma fermo: inserisci tutta la variante, mosse tue <b style="color:#5c8bb0">(blu)</b> e risposte <b style="color:#e0783c">(arancione)</b>, fino ${T.mate?'al matto':'a vincere materiale'}. Livello ${T.lvl.n}.`))+chips(T.entered,null,T.p.fen),
      `<button type="button" class="cbtn" data-act="train-line-undo" ${T.entered.length?'':'disabled'}>Annulla</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button><button type="button" class="cbtn g" data-act="train-line-go" ${T.entered.length?'':'disabled'}>Verifica</button>`);
    if(T.state==='check') return bubble('<span class="t">Stockfish controlla la tua variante…</span>', chips(T.entered,T.steps,T.p.fen));
    const v=T.verdict, bad=v&&v.firstBad>=0?T.steps[v.firstBad]:null;
    let why='';
    if(T.shownSol) why='Ecco la variante giusta. Riguardala sulla scacchiera, poi prova a ricostruirla a occhi chiusi.';
    else if(v.ok) why=v.mate?'Matto calcolato dal diagramma, senza muovere i pezzi.':'Variante giusta fino in fondo.';
    else if(bad) why=`${bad.own?'La tua mossa':'La risposta che hai previsto'} ${fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,v.firstBad)),bad.u))} non va: ${bad.own?'meglio':'l’avversario si difende meglio con'} ${bad.best?fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,v.firstBad)),bad.best)):'un’altra mossa'}.`;
    else why=`Giusto finché arrivi, ma la variante non è finita: servono ${v.need} mosse tue, ne hai calcolate ${v.own}. Calcola sempre fino a una posizione chiara.`;
    return bubble(`${icon(T.shownSol?'book':v.ok?'brilliant':bad?'mistake':'good',24)}<span class="t">${T.shownSol?'Soluzione':v.ok?'Calcolato!':bad?'Errore nella variante':'Quasi'}</span>`,
      (T.shownSol?'':chips(T.entered,T.steps,T.p.fen))+cdesc(why)+cdesc(`Soluzione: ${fig(lineNum(T.p.fen,T.p.moves))}`)+cdesc(`Livello ${LINE_LEVELS[tstats().lineSt?.lvl||0].n}: ${LINE_LEVELS[tstats().lineSt?.lvl||0].plies.join(' o ')} semimosse.`),
      T.askConf ? confBtns() : `<button type="button" class="cbtn" data-act="train-line-show" ${T.playing?'disabled':''}>Guarda la variante</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='vis'){
    const q=T.q, txt=lineNum(T.p.fen,T.line), pn=c=>c?`${c[0]==='w'?'Bianco':'Nero'}: ${PIECE_IT[c[1]]}`:'Vuota';
    const pieceTxt=c=>({p:'il pedone',n:'il cavallo',b:'l’alfiere',r:'la torre',q:'la donna',k:'il re'})[c[1]]+' '+(/[rq]/.test(c[1])?(c[0]==='w'?'bianca':'nera'):(c[0]==='w'?'bianco':'nero'));
    let ask='';
    if(q.kind==='where') ask=`Dove si trova ora ${pieceTxt(q.piece)} che era in ${q.sq}? Tocca la casa.`;
    if(q.kind==='what') ask=`Alla fine della variante, cosa c’è in ${q.sq}?`;
    if(q.kind==='legal') ask=`Alla fine tocca al ${q.side==='w'?'Bianco':'Nero'}. Può giocare ${fig(({p:'',n:'N',b:'B',r:'R',q:'Q',k:'K'})[q.move.piece[1]])}${q.move.from}–${q.move.to}?`;
    if(q.kind==='material') ask='Alla fine della variante, chi ha più materiale?';
    const head=`<div class="calcline">${fig(txt)}</div><div class="vq">${ask}</div>`+(T.src?cdesc(esc(T.src)):'');
    const opts=q.kind==='what'?q.choices.map(pn):q.choices||[];
    if(T.state==='answer') return bubble(`<span class="t">Segui in testa ${T.n} semimosse</span>`, head, q.kind==='where'?'':opts.map((o,i)=>`<button type="button" class="cbtn" data-act="train-visans:${i}">${esc(o)}</button>`).join(''));
    const right = q.kind==='where'?q.answer : q.kind==='legal' ? (q.answer===0?'la mossa è possibile':'la mossa non è possibile') : q.kind==='material' ? `${opts[q.answer].toLowerCase()} (${q.diff>0?'+':''}${q.diff})` : opts[q.answer].toLowerCase();
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'Sbagliato':'Giusto'}: ${esc(String(right))}</span>`, head+cdesc(`Prossima variante: ${VIS_STEPS[Math.min(tstats().visLvl||0,VIS_STEPS.length-1)]} semimosse.${T.failed?' Guardala sulla scacchiera per capire dove hai perso il filo.':''}`),
      `<button type="button" class="cbtn" data-act="train-vis-show" ${T.playing?'disabled':''}>Guarda la variante</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='pick'){
    if(T.state==='wait') return bubble('<span class="t">Stockfish prepara due varianti…</span>', cdesc('Una è buona, l’altra no. Dovrai calcolarle entrambe dal diagramma.'));
    if(T.state==='noengine') return bubble('<span class="t">Stockfish non è disponibile</span>', cdesc('Questo esercizio ha bisogno del motore. Riprova tra poco.'), '<button type="button" class="cbtn g" data-act="train-hub">Allenamenti</button>');
    const P_=T.pair, turn=new Chess(T.p.fen).turn(), side=turn==='w'?'Bianco':'Nero';
    const row=(k,l,c)=>`<div><b style="background:${c}">${k}</b><span>${fig(lineNum(T.p.fen,l.pv))}</span>${T.state==='solved'?`<small>${fmtEval(scoreWhite(l,turn))}</small>`:''}</div>`;
    const lines=`<div class="lpair">${row('A',P_.a,ARC.own)}${row('B',P_.b,ARC.opp)}</div>`;
    if(T.state==='choice') return bubble(`<span class="t">Tocca al ${side}: quale è migliore?</span>`, lines+cdesc('Calcolale fino in fondo e confronta le posizioni finali: materiale, re, minacce.'), '<button type="button" class="cbtn" data-act="train-lp:0">Variante A</button><button type="button" class="cbtn" data-act="train-lp:1">Variante B</button>');
    const bk=P_.better===0?'A':'B';
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No: è migliore la '+bk:'Giusto: la '+bk+' è migliore'}</span>`, lines+cdesc('Valutazioni di Stockfish dal punto di vista del Bianco. Guarda la variante migliore sulla scacchiera per capire dove l’altra crolla.'),
      `<button type="button" class="cbtn" data-act="train-lp-show" ${T.playing?'disabled':''}>Guarda la ${bk}</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  return '';
}
/* ---- Sessione giornaliera (session.js decide, qui si esegue) ---- */
let SESS=null, ITEM_INDEX=null;
async function itemIndex(){
  if(ITEM_INDEX) return ITEM_INDEX;
  const [pz,dr,mo,th,ca,li]=await Promise.all([loadPuzzles(),loadDrills(),loadMotifs(),loadThreats(),loadCalcs(),loadLines()]);
  const m=new Map(); for(const [set,a] of [['puzzles',pz],['drills',dr],['motifs',mo],['threats',th],['calc',ca]]) for(const x of a) m.set(puzzleId(x),{x,set});
  for(const x of li) m.set('L'+x.fen,{x,set:'lines'}); return ITEM_INDEX=m;
}
function pickNear(pool, target){
  if(!pool.length) return null; if(target==null) return pool[Math.floor(Math.random()*pool.length)];
  for(const w of [80,150,250,400,700,5000]){ const near=pool.filter(x=>Math.abs((x.d||x.rating||900)-target)<=w); if(near.length) return near[Math.floor(Math.random()*near.length)]; }
  return pool[0];
}
/** Difficoltà a cui puntare per la tattica nuova: circa 250 punti sotto la stima (riuscita attesa ~80%). */
function tacticTarget(){ const st=tstats().model?.tactics; return Math.round((st?.mu??900)-250); }
async function pickItem(type, sub, target){
  const s=tstats(), seen=new Set(s.seen), carded=new Set(Object.keys(s.cards||{})), fresh=a=>a.filter(x=>!seen.has(puzzleId(x))&&!carded.has(puzzleId(x)));
  if(type==='puzzle'){ const pool=[...await loadPuzzles(), ...(await loadMotifs()).filter(x=>x.kind==='mate2')]; return pickNear(fresh(pool).length?fresh(pool):pool, target); }
  if(type==='motif'){ const mo=await loadMotifs(), kinds=['fork','pin','skewer','discovered'];
    // il motivo che sbagli di più negli ultimi 60 giorni (registro dei tentativi), altrimenti a rotazione
    const since=Date.now()-60*864e5, rate=k=>{ const a=(s.mlog||[]).filter(e=>e.t>=since&&e.m===k); return a.length?(a.filter(e=>!e.ok).length+1)/(a.length+2):0.5; };
    const kind=kinds.map(k=>[k,rate(k)+Math.random()*0.2]).sort((a,b)=>b[1]-a[1])[0][0];
    const pool=mo.filter(x=>x.kind===kind); return pickNear(fresh(pool).length?fresh(pool):pool, target); }
  if(type==='drill'){ const dr=await loadDrills(), mo=await loadMotifs();
    const pool = sub==='save'?dr.filter(x=>x.kind==='save') : sub ? [...dr,...mo].filter(x=>x.kind===sub) : [...dr.filter(x=>x.kind==='mate1'), ...mo.filter(x=>['backrank','mate2'].includes(x.kind))];
    return pickNear(fresh(pool).length?fresh(pool):pool, target); }
  return null;
}
async function startCard(c, extra){
  if(c.id?.startsWith('R:')){ const [,rid,p]=c.id.split(':'); repDrill(rid, p?p.split('.'):[], extra); return true; }
  if(c.p){ startPuzzle(c.p,'puzzle',{...extra, gameItem: c.cause||c.gkind?{id:c.id, p:c.p, cause:c.cause, kind:c.gkind, label:c.game, evidence:[]}:null}); return true; }
  if(String(c.src||c.id).startsWith('A')){ const tp=await tacticPool(), it=tp.byId.get(c.src||c.id); if(it){ tacItem(it, extra); return true; } }
  const ix=await itemIndex(), hit=ix.get(c.src||c.id); if(!hit) return false;
  if(hit.set==='threats'){ await startSkill('threat',{...extra, item:hit.x}); return true; }
  if(hit.set==='calc'){ await startSkill('calc',{...extra, item:hit.x}); return true; }
  if(hit.set==='lines'){ await startLine({...extra, item:hit.x}); return true; }
  startPuzzle(hit.x,'puzzle',extra); return true;
}
/** Gli errori delle partite contano una volta sola come prova contro le competenze coinvolte. */
function syncGame(s){
  let changed=false; s.gseen={...(s.gseen||{})};
  for(const e of gameErrors().val){ if(e.kind==='gthreat'||s.gseen[e.id]) continue; s.gseen[e.id]=1; changed=true;
    s.model=applyResult(s.model,{cause:e.cause},{score:0, d:1000, now:e.when||Date.now(), w:0.5}); }
  return changed;
}
function sessionPlan(len){
  const s=tstats(); if(syncGame(s)) saveStats(s);
  const belt=BELTS[beltIndex(s)];
  const ge=gameErrors().val.filter(e=>!s.cards?.[e.id]).sort((a,b)=>b.when-a.when).map(e=>({...e,
    why: e.kind==='gthreat'?`Dalla tua partita ${e.label}: dopo ${e.played} l’avversario aveva una risposta forte. Trovala tu`:`Dalla tua partita ${e.label}, mossa ${e.n}: avevi giocato ${e.played}. Causa probabile: ${(CAUSE_NAMES[e.cause]||'').toLowerCase()}`}));
  const cards=Object.fromEntries(Object.entries(s.cards||{}).filter(([,c])=>c.reps>0));
  const plan=planSession({minutes:LENGTHS[len]?.min||25, now:Date.now(), cards, model:s.model||{}, gameItems:ge, targets:beltTargets(belt.id)});
  const lid=(BELT_LESSONS[belt.id]||[]).find(id=>!s.lessons?.[id]);
  if(lid) plan.unshift({type:'lesson', lesson:lid, why:'Lezione preparatoria della tua cintura: prima la regola, poi gli esercizi', min:COST.lesson});
  return plan;
}
function startSession(len){
  flushPending(); stopTrain(); if(!LENGTHS[len]) len='media';
  const plan=sessionPlan(len), s=tstats(); s.sessLen=len; saveStats(s);
  SESS={plan, i:0, results:[], len, at:Date.now(), before:JSON.parse(JSON.stringify(s.model||{}))};
  nextSessionItem();
}
async function nextSessionItem(){
  flushPending();
  if(!SESS) return trainAct('train-hub');
  while(SESS && SESS.i<SESS.plan.length){
    const it=SESS.plan[SESS.i++];
    let ok=false; try{ ok=await runSessionItem(it); }catch(e){ console.warn('sessione', e); }
    if(ok!==false) return;
  }
  endSession();
}
async function runSessionItem(it){
  const it0=it;
  const extra={sessItem:it, verify:!!it.verify, target:it.target}, s=tstats(), [base,sub]=it.type.split(':');
  if(it.type==='lesson'){ const l=TLESSONS.find(x=>x.id===it.lesson); if(!l) return false; startLesson(l, extra); return true; }
  if(it.type==='review'){ const c=s.cards?.[it.cardId]; return c ? startCard(c, extra) : false; }
  if(it.type==='game'||it.type==='gthreat'){ startPuzzle(it.item.p,'puzzle',{...extra, gameItem:it.item}); return true; }
  if(base==='tactic'||base==='tacmix'){ const it=await pickTac(base==='tactic'?it0.topic:null, it0.target??tacMu()-150); if(!it) return false; tacItem(it, extra); return true; }
  if(['puzzle','motif','drill'].includes(base)){ const item=await pickItem(base, sub, it.target ?? tacticTarget()); if(!item) return false; startPuzzle(item,'puzzle',extra); return true; }
  if(it.type==='ends'){ const d=ENDGAMES.find(e=>!s.ends[e.id])||ENDGAMES[Math.floor(Math.random()*ENDGAMES.length)]; startGame(undefined,{...d, next:'train-sess-next'}); return true; }
  if(it.type==='guess'){ startMaster(MASTER_GAMES[Math.floor(Math.random()*MASTER_GAMES.length)].id, extra); return true; }
  if(it.type==='think') return startThink(extra);
  await startSkill(it.type, extra); return true;
}
function endSession(){
  flushPending();
  if(!SESS) return trainAct('train-hub');
  const S_=SESS; SESS=null; const s=tstats(), sum=sessionSummary(S_.results), now=Date.now();
  const touched=[...new Set(S_.results.flatMap(r=>r.skills||[]))];
  const deltas=touched.map(k=>({k, before:S_.before[k]?Math.round(S_.before[k].mu):null, after:s.model?.[k]?estimate(s.model[k],now):null})).filter(x=>x.after);
  s.sessions=[...(s.sessions||[]), {at:S_.at, len:S_.len, n:sum.n, ok:sum.ok, rev:sum.reviews, min:Math.round((now-S_.at)/60000)}].slice(-90);
  if(S_.tac&&sum.n>0) s.tacDay=dayKey(now); saveStats(s);
  stopTrain(); T={sub:'sessend', sum, deltas, len:S_.len, min:Math.round((now-S_.at)/60000), tac:!!S_.tac, xp:S_.xp||0, best:S_.best||0}; flipped=false; enterTrain('train');
}
function isMine(color){ const h=R?.headers||{}; const me=h.White==='Tu'?'w':h.Black==='Tu'?'b':null; return !me||me===color; }
function causeHTML(key, show){
  if(!show) return '';
  const marked=(tstats().causeMarks||{})[key];
  return `<div class="cdesc" style="margin-top:8px"><b>Perché hai sbagliato?</b> Dirlo a te stesso aiuta a non ripeterlo.</div><div class="causes">${CAUSES.map(c=>`<button type="button" class="${marked===c.id?'on':''}" data-act="cause:${c.id}:${key}">${c.n}</button>`).join('')}</div>`;
}
function recordCause(id, key){
  const s=tstats(); s.causes={...(s.causes||{})}; s.causeMarks={...(s.causeMarks||{})};
  const prev=s.causeMarks[key]; if(prev) s.causes[prev]=Math.max(0,(s.causes[prev]||1)-1);
  s.causeMarks[key]=id; s.causes[id]=(s.causes[id]||0)+1; saveStats(s); toast('Annotato nel diario degli errori'); renderPanel();
}
function compareCands(){
  if(!T||T.task!=='cands') return; T.state='wait'; renderPanel(); const myT=T;
  (async()=>{ if(!(await ensureEngine())) return; const r=await engine.search(T.p.fen,'go depth 14 movetime 2500'); if(T!==myT||!r?.length) return;
    T.top=r.slice(0,3).map(l=>l.pv[0]); T.topLines=r.slice(0,3); const sc=candidatesScore(T.cands,T.top); T.sc=sc; T.state='solved'; T.failed=!sc.ok; T.score=sc.bestFound?1:sc.found?0.5:0;
    T.arrowU=T.top[0]; T.arrowC='var(--arrow)'; recordResult(sc.ok); renderBoard(false); renderPanel(); })();
}
async function guessMove(from,to,promotion){
  const G=T.game, fen=T.c.fen(), mm=G.mv[G.i], u=from+to+(promotion||''), mu=mm.from+mm.to+(mm.promotion||'');
  let um; try{ um=new Chess(fen).move({from,to,promotion}); }catch{ return renderBoard(false); }
  T.state='wait'; T.mark={sq:to,cls:u===mu?'best':'good'}; renderPanel();
  let pts=3, loss=0;
  if(u!==mu){ if(await ensureEngine()){ const r=await engine.search(fen,`go depth 12 movetime 2000 searchmoves ${u} ${mu}`); const a=r?.find(l=>l.pv[0]===mu), b=r?.find(l=>l.pv[0]===u);
      if(a&&b){ const cp=x=>x.s.mate!==undefined?(x.s.mate>0?10000-x.s.mate:-10000-x.s.mate):x.s.cp; loss=Math.max(0,cp(a)-cp(b)); } else loss=200; } pts=guessPoints(false,loss); }
  G.score+=pts; G.max+=3; G.last={you:um.san, master:mm.san, pts, loss};
  const m1=T.c.move(mm); T.lastMv=m1; sound(m1); G.i++; T.mark={sq:m1.to,cls:pts===3?'best':pts>=2?'excellent':pts===1?'good':'inaccuracy'}; renderBoard(true); renderPanel();
  if(G.i>=G.mv.length){ T.state='solved'; T.score=G.max?G.score/G.max:0; try{ coachRecord(T.score>=0.67); }catch{} const s=tstats(); s.masters={...(s.masters||{}),[G.id]:Math.max(s.masters?.[G.id]||0,Math.round(G.score/G.max*100))}; Object.assign(s, recordDay(s, Date.now(), s.rating)); saveStats(s); renderPanel(); return; }
  const myT=T; setTimeout(()=>{ if(T!==myT) return; const r=T.c.move(G.mv[G.i]); G.i++; T.lastMv=r; T.mark=null; sound(r); T.state= G.i>=G.mv.length?'solved':'play'; renderBoard(true); renderPanel(); }, 900);
}
function startMaster(id, extra={}){
  flushPending();
  const g=MASTER_GAMES.find(x=>x.id===id), mv=gameMoves(g); if(!mv) return;
  T={mode:'puzzle', task:'guess', p:{fen:new Chess().fen(), moves:[], setup:false}, c:new Chess(), game:{id, g, mv, i:0, score:0, max:0, side:g.side}, state:'play', ...extra};
  flipped=g.side==='b'; enterTrain('puzzle');
  if(g.side==='b'){ const r=T.c.move(mv[0]); T.game.i=1; T.lastMv=r; renderBoard(true); renderPanel(); }
}
function criticalMoments(){ const s=tstats(); return mistakePuzzles().filter(m=>!(s.replayed||{})[puzzleId(m)]); }
function startReplay(){
  const all=mistakePuzzles(); if(!all.length) return toast('Analizza una tua partita per trovare i momenti critici');
  const s=tstats(), list=criticalMoments(), m=(list.length?list:all)[0];
  s.replayed={...(s.replayed||{}),[puzzleId(m)]:1}; saveStats(s);
  const goal = (m.wb??50)>=70 ? 'win' : 'hold';
  startGame(undefined, {id:'replay', n:'Rigioca il momento critico', fen:m.fen, me:m.color, elo:Math.min(2400,Math.round(((s.rating||900)+300)/100)*100), goal, next:'train-gm:replay',
    tip:`${m.game}, mossa ${m.n}: in partita hai giocato ${m.played} (${CL[m.cls].n.toLowerCase()}). Ora gioca meglio da qui: ${goal==='win'?'eri in vantaggio, porta a casa la partita':'non perdere'}.`});
}
let WARM=null;
function nextWarm(){
  if(!WARM||WARM.i>=WARM.q.length){ WARM=null; toast('Riscaldamento finito: ricorda le tre domande prima di ogni mossa'); return trainAct('train-hub'); }
  const k=WARM.q[WARM.i++];
  if(k==='drill') return nextDrill().then(()=>{ if(T) T.warm=true; renderPanel(); });
  return startSkill(k,{warm:true});
}
async function startSmart(){
  const list=await loadPuzzles(), s=tstats();
  const drills=await loadDrills(), items=await allItems(), belt=BELTS[beltIndex(s)];
  if(SESSION.twin?.left>0){ SESSION.twin.left--; SESSION.count++; const k=SESSION.twin.kind;
    if(k==='threat') return startSkill('threat',{smart:'twin'});
    const pool=items.filter(x=>x.kind===k&&!s.seen.includes(puzzleId(x))); if(pool.length) return startPuzzle(pool[Math.floor(Math.random()*pool.length)],'puzzle',{smart:'twin'}); }
  const prof=myProfile(), pk=prof.kinds.slice(0,2);
  const focus=items.filter(p=>belt.themes.includes(kindTheme(p))||pk.includes(p.kind));
  const task=nextTask({now:Date.now(), srs:s.srs, puzzles:list, drills, focus, mistakes:mistakePuzzles(), seen:new Set(s.seen), rating:s.rating, recent:s.recent, th:s.th, lastTheme:SESSION.lastTheme, count:SESSION.count});
  if(!task){ T={mode:'puzzle',empty:true}; return enterTrain('puzzle'); }
  if(belt.blind && task.kind==='new' && SESSION.count%2===0) task.kind='blind';
  const cnt=SESSION.count++;
  if(task.kind!=='review'&&task.kind!=='mistake'){
    const lid=(BELT_LESSONS[belt.id]||[]).find(id=>!s.lessons?.[id]);
    if(lid) return startLesson(TLESSONS.find(l=>l.id===lid), {smart:'lesson'});
    const tc=topCause(s.causes); const sk=skillPlan([...(tc?[tc.skill]:[]), ...prof.skills.slice(0,1), ...BELT_SKILLS[belt.id]], cnt);
    if(sk) return startSkill(sk, {smart:'skill'});
  }
  SESSION.lastTheme=mainTheme(task.puzzle);
  startPuzzle(task.puzzle, task.kind==='mistake'?'mistakes':'puzzle', {smart:task.kind, blind:task.kind==='blind', gmMode:task.kind==='new'&&s.belt>=1&&(task.puzzle.moves||[]).length>=4});
  if(task.kind==='mistake') SESSION.twin={kind:twinOf(task.puzzle.fen, task.puzzle.moves[0]), left:2};
}
async function startExam(){
  const s=tstats(), belt=BELTS[beltIndex(s)];
  const items = belt.themes.length ? await allItems() : await loadPuzzles();
  const set=examSetFresh(items.map(p=>({...p, id:p.id||puzzleId(p)})), belt, new Set([...s.seen, ...Object.keys(s.cards||{})]));
  if(set.length<EXAM.n) return toast('Non ci sono abbastanza esercizi mai visti per un esame valido');
  EXAMST={set, i:0, errors:0, belt, results:[], maxErr:EXAM.maxErr}; nextExam();
}
async function startRecheck(){
  const s=tstats(), prev=BELTS.slice(0, beltIndex(s)).filter(b=>b.themes.length), themes=prev.flatMap(b=>b.themes);
  if(!themes.length) return toast('Nessuna cintura da riconfermare');
  const fake={themes}, items=(await allItems()).map(p=>({...p, id:p.id||puzzleId(p)}));
  const set=examSetFresh(items, fake, new Set([...s.seen, ...Object.keys(s.cards||{})])).slice(0,8);
  if(set.length<8) return toast('Non ci sono abbastanza esercizi mai visti');
  EXAMST={set, i:0, errors:0, belt:BELTS[beltIndex(s)], results:[], maxErr:1, recheck:true}; nextExam();
}
function nextExam(){
  clearInterval(examTimer);
  const E_=EXAMST; if(!E_) return;
  if(E_.errors>(E_.maxErr??EXAM.maxErr) || E_.i>=E_.set.length) return endExam();
  startPuzzle(E_.set[E_.i++], 'puzzle', {exam:true});
  const myT=T; T.examEnd=null;
  examTimer=setInterval(()=>{ if(T!==myT){ clearInterval(examTimer); return; }
    if(T.state==='play'&&!T.examEnd){ T.examEnd=performance.now()+EXAM.sec*1000; }
    if(!T.examEnd) return;
    const left=T.examEnd-performance.now(); const el=$('exam-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s';
    if(left<=0 && T.state==='play'){ clearInterval(examTimer); E_.errors++; E_.results?.push({ok:false, theme:T.p.examTheme}); T.state='wrong'; T.timeout=true; renderPanel(); setTimeout(()=>{ if(T===myT) nextExam(); },900); } },200);
}
function endExam(){
  clearInterval(examTimer);
  const E_=EXAMST, ep=examPassed(E_.results||[]);
  const ok = E_.recheck ? ep.errors<=1 && E_.i>=E_.set.length : ep.passed && (E_.results||[]).length>=EXAM.n;
  if(E_.recheck){ const s=tstats(); s.exams=[...(s.exams||[]), {belt:E_.belt.id, errors:ep.errors, passed:ok, at:Date.now(), type:'recheck'}]; if(ok) s.recheckAt=Date.now(); saveStats(s); E_.passed=ok; E_.next=E_.belt; }
  else { const r=finishExam(tstats(), E_.errors, ok); saveStats(r.s); E_.passed=r.passed; E_.next=BELTS[beltIndex(r.s)]; }
  E_.done=true; E_.by=ep.by;
  soundTone(E_.passed?[523,659,784,1047,1319]:[523,440,349]);
  T={mode:'puzzle', examResult:true}; enterTrain('puzzle');
}
async function startMotif(kind){
  const s=tstats(), items=(await allItems()).filter(x=>x.kind===kind); if(!items.length) return nextPuzzle();
  let pool=items.filter(x=>!s.seen.includes(puzzleId(x))); if(!pool.length) pool=items;
  startPuzzle(pool[Math.floor(Math.random()*pool.length)], 'puzzle', {motifLoop:kind});
}
function tourAct(a){
  const s=tstats();
  if(a==='tour-save'){ const d=$('tour-date')?.value, c=$('tour-cad')?.value, m=+($('tour-min')?.value||45);
    if(!d||daysBetween(iso(Date.now()),d)<0) return toast('Scegli una data futura');
    s.tourney={date:d, cadence:c, minutes:m, done:{}}; saveStats(s); return renderPanel(); }
  if(a==='tour-reset'){ delete s.tourney; saveStats(s); return renderPanel(); }
  if(a.startsWith('tour-done:')){ const k=a.slice(10); s.tourney.done={...(s.tourney.done||{})}; if(s.tourney.done[k]) delete s.tourney.done[k]; else s.tourney.done[k]=1; saveStats(s); return renderPanel(); }
  if(a==='tour-routine'){ stopTrain(); T={sub:'routine'}; return enterTrain('train'); }
  if(a==='tour-slow') return startGame(undefined, null, {tc:'long', elo:Math.max(800,Math.min(2400,Math.round(((s.rating||900)+100)/100)*100))});
  if(a.startsWith('tour-go:')){ const x=a.slice(8);
    if(x==='review'){ T=null; X=null; view='review'; flipped=false; buildSquares(); renderAll(); return; }
    if(x==='train-gm:replay'&&!mistakePuzzles().length) return toast('Prima analizza una tua partita');
    if(x==='train-mistakes'&&!mistakePuzzles().length) return toast('Prima analizza una tua partita');
    return act(x); }
}
function trainAct(a){
  if(a.startsWith('train-conf:')){ flushPending(a.slice(11)); return trainAct('train-next'); }
  flushPending();
  if(a==='train-smart') return startSession(tstats().sessLen||'media');
  if(a==='train-next' && SESS && T?.sessItem) return nextSessionItem();
  if(a==='train-exam') return startExam();
  if(a==='train-recheck') return startRecheck();
  if(a==='train-progress'){ stopTrain(); T={sub:'progress'}; return enterTrain('train'); }
  if(a==='train-backup-copy') return backupCopy();
  if(a==='train-backup-restore') return backupRestore();
  if(a==='train-belt-up'){ const r=finishExam(tstats(),0); saveStats(r.s); soundTone([523,659,784,1047,1319]); toast(r.s.belt>=BELTS.length-1?'Cintura nera!':'Nuova cintura!'); return renderPanel(); }
  if(a==='train-drills') return nextDrill();
  if(a.startsWith('train-level:')){ const s=tstats(); s.rating=+a.slice(12); s.levelSet=true; saveStats(s); return renderPanel(); }
  if(a==='train-hub'){ stopTrain(); clearInterval(examTimer); EXAMST=null; T=null; flipped=false; return enterTrain('train'); }
  if(a==='train-ends'){ stopTrain(); T={sub:'ends'}; if(P&&P.drill){ P=null; } flipped=false; return enterTrain('train'); }
  if(a==='train-puzzle') return nextPuzzle();
  if(a.startsWith('train-ans:')) return answerExchange(a.slice(10));
  if(a==='train-hawk-done') return checkHawk();
  if(a.startsWith('train-skill:')){ stopTrain(); return startSkill(a.slice(12), {loop:a.slice(12)}); }
  if(a.startsWith('train-lesson:')){ const l=TLESSONS.find(x=>x.id===a.slice(13)); return l&&startLesson(l,{loopLesson:true}); }
  if(a==='train-lessons'){ stopTrain(); T={sub:'lessons'}; return enterTrain('train'); }
  if(a==='train-warmup'){ WARM={q:['drill','threat','hawk','drill','threat','exchange','drill','hawk','threat','drill'],i:0}; return nextWarm(); }
  if(a==='train-next' && T?.warm) return nextWarm();
  if(a==='train-masters'){ stopTrain(); T={sub:'masters'}; return enterTrain('train'); }
  if(a.startsWith('train-master:')) return startMaster(a.slice(13));
  if(a==='train-gm:replay') return startReplay();
  if(a==='train-next' && T?.intense) return intenseNext();
  if(a==='train-next' && T?.wp) return wpAdvance();
  if(a==='train-next' && T?.tacLoop) return startTacTopic(T.tacLoop);
  if(a==='train-next' && T?.topicLoop) return startTopic(T.topicLoop);
  if(a==='train-next' && T?.labItem) return navTo('maestro');
  if(a==='train-tutor'){ if(!T||T.state!=='play') return; T.tutor=(T.tutor||0)+1; if(T.tutor===4){ T.tutorHint=true; T.tutorHintTxt=hintMotif(T.c.fen(), T.p.moves[T.idx])||'cerca fra le mosse forzanti: scacchi e catture'; } return renderPanel(); }
  if(a.startsWith('struct-file:')){ if(T?.task!=='struct') return; const f=a.slice(12); T.marks.has(f)?T.marks.delete(f):T.marks.add(f); return renderPanel(); }
  if(a==='struct-done') return structCheck(false);
  if(a.startsWith('struct-ans:')){ if(T?.task!=='struct') return; T.given=a.slice(11); return structCheck(false); }
  if(a==='mental-done') return mentalCheck();
  if(a.startsWith('mental-ans:')) return mentalCheck(a.slice(11));
  if(a==='train-profile'){ stopTrain(); T={sub:'profile'}; return enterTrain('train'); }
  if(a==='train-weekly'){ stopTrain(); T={sub:'weekly'}; return enterTrain('train'); }
  if(a==='train-tourney'){ stopTrain(); T={sub:'tourney'}; return enterTrain('train'); }
  if(a.startsWith('train-motif:')) return startMotif(a.slice(12));
  if(a==='train-next' && T?.motifLoop) return startMotif(T.motifLoop);
  if(a==='train-causes'){ stopTrain(); T={sub:'causes'}; return enterTrain('train'); }
  if(a.startsWith('train-pick:')){ T.brush=a.slice(11); return renderPanel(); }
  if(a==='train-recall-done'){ if(T?.task!=='recall'||T.state!=='place') return; T.res=reconstructScore(T.p.fen,T.placed); T.state='solved'; T.failed=!T.res.ok;
    const s=tstats(); s.recallLvl=Math.max(6,Math.min(30,(s.recallLvl||12)+(T.res.ok?2:-2))); saveStats(s); recordResult(T.res.ok); renderBoard(false); renderPanel(); return; }
  if(a==='train-cands-go') return compareCands();
  if(a==='train-line-undo'){ if((T?.task==='line'||(T?.task==='think'&&T.stage==='line'))&&T.state==='play'&&T.entered.length){ T.entered.pop(); T.c.undo(); lineArrows(); renderBoard(false); renderPanel(); } return; }
  if(a==='train-line-go') return checkLine();
  if(a==='train-think-cands'&&T?.labItem&&T.stage==='cands'&&T.cands.length){ T.stage='threat'; T.arrowsList=null; T.c=new Chess(flipFen(T.p.fen)); T.state='play'; renderBoard(false); return renderPanel(); }
  if(a==='lab-nothreat'){ if(T?.stage!=='threat') return; T.threatGuess=null; T.stage='line'; T.frozen=T.p.fen; T.c=new Chess(T.p.fen); T.entered=[]; renderBoard(false); return renderPanel(); }
  if(a==='train-think-cands'){ if(T?.task!=='think'||T.stage!=='cands'||!T.cands.length) return; T.stage='line'; T.frozen=T.p.fen; T.c=new Chess(T.p.fen); T.entered=[]; T.arrowsList=null; renderBoard(false); return renderPanel(); }
  if(a==='train-think-line'){ if(T?.task!=='think'||T.stage!=='line'||!T.entered.length) return; T.stage='eval'; T.state='choice'; return renderPanel(); }
  if(a.startsWith('train-think-eval:')){ if(T?.task!=='think'||T.stage!=='eval') return; T.given=+a.slice(17); return checkThink(); }
  if(a==='train-solution' && T?.task==='line'){ if(T.state!=='play') return; T.shownSol=true; T.failed=true; T.verdict={ok:false,firstBad:-1}; T.state='solved'; const s=tstats(); s.lineSt=nextLineLevel(s.lineSt,false); saveStats(s); recordResult(false); return animateLine(T.p.fen,T.p.moves); }
  if(a==='train-line-show'){ if(!['line','think'].includes(T?.task)||T.playing) return; return animateLine(T.p.fen, T.verdict?.ok?T.entered:T.p.moves); }
  if(a.startsWith('train-visans:')) return visAnswer(a.slice(13));
  if(a==='train-vis-show'){ if(T?.task!=='vis'||T.playing) return; return animateLine(T.p.fen,T.line); }
  if(a.startsWith('train-lp:')) return pickAnswer(a.slice(9));
  if(a==='train-lp-show'){ if(T?.task!=='pick'||T.playing) return; const b=T.pair.better===0?T.pair.a:T.pair.b; return animateLine(T.p.fen,b.pv); }
  if(a==='train-threat-skip'){ if(T?.task!=='threat'||T.state!=='guess') return; T.guessOk=false; T.c=new Chess(T.realFen); T.arrowU=T.p.threat; T.arrowC='var(--arrow-threat)'; T.state='play'; renderBoard(false); renderPanel(); return; }
  if(a.startsWith('train-evalans:')){ if(T?.task!=='eval'||!T.ev||T.state!=='choice') return; const b=+a.slice(14), ok=b===evalBucket(T.ev); T.given=b; T.state='solved'; T.failed=!ok; T.near=Math.abs(b-evalBucket(T.ev))===1; T.score=ok?1:T.near?0.4:0; recordResult(ok); return renderPanel(); }
  if(a==='train-next' && T?.loop) return startSkill(T.loop, {loop:T.loop});
  if(a==='train-next' && T?.loopLesson){ const s=tstats(); const l=TLESSONS.find(x=>!s.lessons?.[x.id])||TLESSONS[Math.floor(Math.random()*TLESSONS.length)]; return startLesson(l,{loopLesson:true}); }
  if(a==='train-next') return T?.smart ? startSmart() : T?.drill ? nextDrill() : T?.mode==='mistakes' ? nextMistake() : nextPuzzle();
  if(a==='train-rush') return startRush();
  if(a==='train-coords') return startCoords();
  if(a==='train-coords-go') return coordsGo();
  if(a==='train-mistakes'){ const list=mistakePuzzles(); if(!list.length) return; T={list, mi:-1}; return nextMistake(); }
  if(a==='train-hint'){ if(T?.state!=='play') return; T.hintSq=T.p.moves[T.idx].slice(0,2); if(!T.failed){ T.failed=true; T.usedHelp=true; recordResult(false); } renderBoard(false); renderPanel(); return; }
  if(a==='train-solution') return showSolution();
  if(a==='train-retry') return retryPuzzle();
  if(a.startsWith('train-end:')){ const d=ENDGAMES.find(e=>e.id===a.slice(10)); if(d) startGame(undefined,d); return; }
  if(a==='train-sess-next') return nextSessionItem();
  if(a==='train-sess-end') return endSession();
  if(a.startsWith('train-sess:')) return startSession(a.slice(11));
}
window.__trainState=()=>T&&T.p?{fen:T.p.fen,moves:T.p.moves,idx:T.idx,state:T.state,flipped,task:T.task||null,lesson:T.lesson?.id||null,answer:T.q?.answer||T.answer||null,threat:T.p.threat||null,smart:T.smart||null,stage:T.stage||null,askConf:!!T.askConf,sess:T.sessItem?.type||null,exam:!!T.exam,cands:T.cands||null,entered:T.entered||null,q:T.q||null,pair:T.pair||null,steps:T.steps||null,verdict:T.verdict||null}:null; // lettura per i test
let drillN=0;
async function nextDrill(){
  const list=await loadDrills(); if(!list.length){ T={mode:'puzzle',empty:true}; return enterTrain('puzzle'); }
  const s=tstats(), want=['mate1','free','save'][drillN++%3];
  const seen=new Set(s.seen); let pool=list.filter(d=>d.kind===want&&!seen.has(puzzleId(d))); if(!pool.length) pool=list.filter(d=>d.kind===want);
  startPuzzle(pool[Math.floor(Math.random()*pool.length)], 'puzzle', {drill:true});
}
function renderEnter(body){
  const h=E.c.history(); let rows=''; for(let i=0;i<h.length;i+=2) rows+=`<div class="n">${i/2+1}.</div><div class="mv"><span>${fig(h[i])}</span></div><div class="mv"><span>${h[i+1]?fig(h[i+1]):''}</span></div>`;
  body.innerHTML=`<div class="section">
    <div class="playhead"><b>Partita del circolo</b><span>Muovi i pezzi per entrambi i colori, seguendo il formulario.</span></div>
    <div class="enterf"><label>Hai giocato con<select id="en-me"><option value="w" ${E.me==='w'?'selected':''}>Bianco</option><option value="b" ${E.me==='b'?'selected':''}>Nero</option></select></label>
      <label>Avversario<input id="en-opp" type="text" value="${esc(E.opp||'')}" placeholder="Nome"></label>
      <label>Risultato<select id="en-res">${['*','1-0','0-1','1/2-1/2'].map(r=>`<option ${E.res===r?'selected':''} value="${r}">${r==='*'?'—':r}</option>`).join('')}</select></label>
      <label>Mosse<input type="text" value="${h.length?Math.ceil(h.length/2):0}" disabled></label></div>
    ${h.length?`<div class="moves plain" id="pmoves" style="max-height:220px;overflow-y:auto">${rows}</div>`:'<div class="hint">Comincia con la prima mossa del Bianco.</div>'}
    <div class="toolrow"><button class="btn-ghost" type="button" data-act="enter-undo">Annulla ultima</button><button class="btn-ghost" type="button" data-act="enter-flip">Gira</button></div>
    <button class="btn-main" type="button" data-act="enter-go" ${h.length<2?'disabled':''}>Analizza la partita</button>
  </div>`;
  const ml=$('pmoves'); if(ml) ml.scrollTop=ml.scrollHeight;
  $('en-me').onchange=e=>{ E.me=e.target.value; flipped=E.me==='b'; buildSquares(); renderBoard(false); renderPlayers(); };
  $('en-opp').oninput=e=>{ E.opp=e.target.value; renderPlayers(); };
  $('en-res').onchange=e=>{ E.res=e.target.value; };
}
function enterAct(a){
  if(a==='enter-start'){ if(job) job.cancel=true; X=null; SEL=null; T=null; stopTrain(); E=E&&!E.done?E:{c:new Chess(), me:'w', opp:'', res:'*'}; view='enter'; flipped=E.me==='b'; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{} return; }
  if(!E) return;
  if(a==='enter-undo'){ E.c.undo(); renderBoard(false); renderPanel(); return; }
  if(a==='enter-flip'){ flipped=!flipped; buildSquares(); renderBoard(false); renderPlayers(); return; }
  if(a==='enter-go'){
    const c=E.c, opp=(E.opp||'Avversario').trim();
    c.setHeader('Event','Partita al circolo'); c.setHeader('Date',new Date().toISOString().slice(0,10).replace(/-/g,'.'));
    c.setHeader('White',E.me==='w'?'Tu':opp); c.setHeader('Black',E.me==='b'?'Tu':opp); c.setHeader('Result',E.res||'*');
    const pgn=c.pgn(); E.done=true; view='new'; renderPanel(); startAnalysis(pgn);
  }
}
function answerExchange(ans){
  if(!T||T.task!=='exchange'||T.state!=='choice') return;
  const ok=ans===T.q.answer; T.state='solved'; T.failed=!ok; T.given=ans; recordResult(ok); sound({san:'x',captured:'p'}); renderPanel();
}
function checkHawk(){
  if(!T||T.task!=='hawk'||T.state!=='tap') return;
  const ok=T.answer.length===T.marks.size&&T.answer.every(s=>T.marks.has(s));
  T.check=true; T.state='solved'; T.failed=!ok; recordResult(ok); renderBoard(false); renderPanel();
}
function nextMistake(){ const list=T.list; T.mi=(T.mi+1)%list.length; startPuzzle(list[T.mi],'mistakes'); }
function trainCoach(){
  if(!T) return '';
  if(view==='coords'){
    if(T.over) return bubble(`${icon(T.record?'brilliant':'best',24)}<span class="t">${T.score} case in 30 secondi${T.record?' · nuovo record!':''}</span>`, cdesc('Più sei veloce a trovare le case, più velocemente leggi le varianti.'), '<button type="button" class="cbtn g" data-act="train-coords-go">Ancora</button>');
    if(!T.started) return bubble('<span class="t">Tocca la casa indicata, più veloce che puoi</span>', cdesc('Hai 30 secondi. Le coordinate sul bordo sono nascoste.'), '<button type="button" class="cbtn g" data-act="train-coords-go">Via!</button>');
    return bubble(`<span class="t">Tocca <b>${T.target}</b></span>`, cdesc(`Punti: <b id="t-score">${T.score}</b> · tempo <b id="t-time">${fmt(Math.max(0,T.end-performance.now()))}</b>`));
  }
  if(T.empty) return bubble('<span class="t">Nessun puzzle disponibile</span>', cdesc('Il file dei puzzle non si è caricato. Riprova più tardi.'));
  if(T.task==='rep') return repHTMLCoach();
  if(T.task==='struct'){
    const it=T.q, Q=T.Q, col=it.color==='w'?'Bianco':'Nero';
    if(T.state!=='solved'){
      const files=Q.files?`<div class="answers" style="grid-template-columns:repeat(8,1fr)">${'abcdefgh'.split('').map(f=>`<button type="button" class="cbtn ${T.marks.has(f)?'g':''}" data-act="struct-file:${f}">${f}</button>`).join('')}</div>`:'';
      const choice=Q.choice?Q.choice.map(c=>`<button type="button" class="cbtn" data-act="struct-ans:${c}">${c==='nessuna'?'Nessuna':'Lato di '+c}</button>`).join(''):'';
      return bubble(`<span class="t">${esc(Q.q(col))}</span>`, cdesc(Q.multi?`Tocca le case, poi Fatto. Segnati: ${T.marks.size}.`:Q.files?'Tocca le colonne, poi Fatto.':Q.choice?'':'Una casa basta.')+files, Q.choice?choice:(Q.multi||Q.files?'<button type="button" class="cbtn g" data-act="struct-done">Fatto</button>':''));
    }
    const ans=Q.choice?(it.answer==='nessuna'?'nessuna maggioranza':'lato di '+it.answer):it.answer.join(', ');
    const ex=T.lessonView?.example;
    return bubble(`${icon(ex?'book':T.structOk?'best':'mistake',24)}<span class="t">${ex?'Esempio':T.structOk?'Giusto':'Non esatto'}: ${esc(ans)}</span>`, cdesc(`${esc(Q.why[0].toUpperCase()+Q.why.slice(1))}.`)+(T.askConf?confAsk():''), ex?`<button type="button" class="cbtn g" data-act="lesson-open:${T.lessonView.id}">Alla lezione</button>`:'<button type="button" class="cbtn g" data-act="train-next">Avanti</button>');
  }
  if(T.task==='mental'){
    const col=T.q?.color==='w'?'bianchi':'neri';
    if(T.state==='memo') return bubble(`<span class="t">Memorizza: <span class="memo" id="memo-t">…</span></span>`, cdesc('Fra poco i pezzi spariscono: dovrai rispondere a memoria.'));
    const txt=T.text?`<div class="calcline" style="font-size:13.5px">${esc(T.text)}</div>`:'';
    if(T.state==='tap') return bubble(`<span class="t">Quali pezzi ${col} attaccano ${T.q.sq}?</span>`, txt+cdesc(`Tocca le case dei pezzi sulla scacchiera vuota, poi Fatto. Segnati: ${T.marks.size}.`), '<button type="button" class="cbtn g" data-act="mental-done">Fatto</button>');
    if(T.state==='choice') return bubble('<span class="t">Chi muove ha almeno uno scacco?</span>', txt+cdesc('Immagina la posizione: guarda ogni pezzo di chi muove.'), '<button type="button" class="cbtn" data-act="mental-ans:si">Sì</button><button type="button" class="cbtn" data-act="mental-ans:no">No</button>');
    const right = T.mk==='checks' ? (T.q.yes?`sì: ${T.q.checks.map(fig).join(', ')}`:'no, nessuno scacco') : T.q.answer.join(', ');
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No':'Giusto'}: ${right}</span>`, txt+cdesc(`Prossimo livello: ${MENTAL_LEVELS[tstats().mentalLvl||0].pieces} pezzi.`), '<button type="button" class="cbtn g" data-act="train-next">Avanti</button>');
  }
  if(T.task==='think'){
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero', san=u=>fig(uciToSan(T.p.fen,u));
    if(T.stage==='threat') return bubble(`<span class="t">2. Che cosa minaccia l’avversario?</span>`, cdesc('Se toccasse a lui, che cosa giocherebbe? Muovi un suo pezzo, oppure tocca “Nessuna minaccia”.'), '<button type="button" class="cbtn" data-act="lab-nothreat">Nessuna minaccia</button>');
    if(T.stage==='cands') return bubble(`<span class="t">1. Le tue candidate: tocca al ${side}</span>`, cdesc('Posizione critica. Prima di calcolare, scegli fino a 3 mosse da considerare: scacchi, catture, minacce, ma anche le mosse tranquille.')+`<div class="candlist">${T.cands.map(u=>`<span>${san(u)}</span>`).join('')||'<span>nessuna ancora</span>'}</div>`, T.cands.length?'<button type="button" class="cbtn g" data-act="train-think-cands">Ho le mie candidate</button>':'');
    if(T.stage==='line') return bubble('<span class="t">2. Calcola la variante della candidata migliore</span>', (T.entered.length?'':cdesc('La scacchiera resta ferma: inserisci la variante (tue mosse e risposte) fino a una posizione che sai giudicare.'))+`<div class="lsteps">${T.entered.map((u,i)=>`<span>${fig(pvToSan(T.p.fen,T.entered.slice(0,i+1),99).split(' ').slice(-1)[0])}</span>`).join('')||'<span class="pend">nessuna mossa</span>'}</div>`, `<button type="button" class="cbtn" data-act="train-line-undo" ${T.entered.length?'':'disabled'}>Annulla</button><button type="button" class="cbtn g" data-act="train-think-line" ${T.entered.length?'':'disabled'}>Fine variante</button>`);
    if(T.stage==='eval') return bubble('<span class="t">3. Alla fine della tua variante, chi sta meglio?</span>', cdesc(`Variante: ${fig(pvToSan(T.p.fen,T.entered,99))}`)+`<div class="answers" style="grid-template-columns:repeat(5,1fr)">${EVAL_BUCKETS.map((n,i)=>`<button type="button" class="cbtn" data-act="train-think-eval:${i}">${n.replace('Il ','').replace(' sta ',' ')}</button>`).join('')}</div>`);
    if(T.stage==='check') return bubble('<span class="t">Stockfish confronta il tuo ragionamento…</span>', cdesc('Candidate, variante e valutazione, una per una.'));
    if(T.noEngine) return bubble('<span class="t">Stockfish non è disponibile</span>', cdesc('Riprova tra poco.'), '<button type="button" class="cbtn g" data-act="train-next">Avanti</button>');
    const P_=T.parts, mk=v=>v>=1?'✓':v>0?'≈':'✗', bad=T.steps.find(x=>!x.ok);
    return bubble(`${icon(T.score>=0.85?'brilliant':T.score>=0.67?'best':T.score>=0.4?'good':'mistake',24)}<span class="t">Processo: ${Math.round(T.score*100)}%</span>`,
      cdesc(`<b>${mk(P_.cand)} Candidate:</b> ${T.cs.bestFound?'avevi considerato la mossa migliore':T.cs.found?`ne avevi ${T.cs.found} delle 3 migliori`:'le migliori ti erano sfuggite'}. Stockfish: ${T.top.map(san).join(', ')}.`)
      +cdesc(`<b>${mk(P_.line)} Variante:</b> ${bad?`${bad.own?'la tua mossa':'la risposta prevista'} ${fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,T.steps.indexOf(bad))),bad.u))} non va (meglio ${bad.best?fig(uciToSan(fenAfter(T.p.fen,T.entered.slice(0,T.steps.indexOf(bad))),bad.best)):'altro'})`:'corretta'}. Linea forzata: ${fig(lineNum(T.p.fen,T.p.moves))}.`)
      +(P_.threat!=null?cdesc(`<b>${mk(P_.threat)} Minaccia:</b> ${T.threatReal?`l’avversario minacciava ${fig(T.threatReal.san)}${T.threatReal.mate?' (matto)':''}`:'nessuna minaccia concreta'}; tu hai indicato ${T.threatGuess?fig(uciToSan(flipFen(T.p.fen),T.threatGuess)):'nessuna minaccia'}.`):'')
      +cdesc(`<b>${mk(P_.eval)} Valutazione:</b> hai detto “${EVAL_BUCKETS[T.given].toLowerCase()}”, Stockfish ${fmtEval(T.endEv)} (${EVAL_BUCKETS[evalBucket(T.endEv)].toLowerCase()}).`)
      +cdesc('Conta il processo, non solo la mossa: candidate complete, calcolo fino a una posizione chiara, giudizio corretto.'),
      `<button type="button" class="cbtn" data-act="train-line-show" ${T.playing?'disabled':''}>Guarda la linea</button><button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='line'||T.task==='vis'||T.task==='pick') return lineCoach();
  if(T.task==='eval'){
    const side=new Chess(T.p.fen).turn()==='w'?'al Bianco':'al Nero';
    if(T.state==='choice') return bubble(`<span class="t">Chi sta meglio? Tocca ${side}</span>`, cdesc(T.ev?'Conta il materiale, guarda la sicurezza dei re e le minacce. Poi scegli.':'Stockfish sta valutando la posizione…')+(T.ev?`<div class="answers" style="grid-template-columns:repeat(5,1fr)">${EVAL_BUCKETS.map((n,i)=>`<button type="button" class="cbtn" data-act="train-evalans:${i}">${n.replace('Il ','').replace(' sta ',' ')}</button>`).join('')}</div>`:''));
    const b=evalBucket(T.ev); return bubble(`${icon(T.failed?(T.near?'inaccuracy':'mistake'):'best',24)}<span class="t">${T.failed?(T.near?'Quasi: ':'No: ')+EVAL_BUCKETS[b].toLowerCase():'Giusto: '+EVAL_BUCKETS[b].toLowerCase()}</span>`, cdesc(`Stockfish: ${fmtEval(T.ev)}. Linea migliore: ${fig(pvToSan(T.p.fen,T.evLine||[],6))}.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='cands'){
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero';
    const list=`<div class="candlist">${T.cands.map(u=>`<span class="${T.top?.includes(u)?'hit':''}">${fig(uciToSan(T.p.fen,u))}</span>`).join('')||'<span>nessuna ancora</span>'}</div>`;
    if(T.state==='play') return bubble(`<span class="t">Mosse candidate: tocca al ${side}</span>`, cdesc('Prima di scegliere, elenca 3 mosse da considerare (Kotov). Muovi i pezzi: ogni mossa viene annotata e la posizione torna com’era.')+list, T.cands.length?'<button type="button" class="cbtn g" data-act="train-cands-go">Confronta con Stockfish</button>':'');
    if(T.state==='wait') return bubble('<span class="t">Stockfish cerca le sue 3 mosse migliori…</span>', list);
    return bubble(`${icon(T.sc.bestFound?'best':T.sc.found?'good':'mistake',24)}<span class="t">${T.sc.bestFound?'Avevi considerato la mossa migliore':T.sc.found?`Ne hai trovate ${T.sc.found} su 3`:'Le migliori ti erano sfuggite'}</span>`, list+cdesc(`Stockfish: ${T.topLines.map((l,i)=>`${i+1}) ${fig(uciToSan(T.p.fen,l.pv[0]))} ${fmtEval(scoreWhite(l,new Chess(T.p.fen).turn()))}`).join(' · ')}. Guarda sempre scacchi, catture e minacce prima delle mosse tranquille.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='recall'){
    if(T.state==='memo') return bubble(`<span class="t">Memorizza la posizione: <span class="memo" id="memo-t">7 s</span></span>`, cdesc('Non i singoli pezzi: cerca i gruppi (arrocco, catene di pedoni, pezzi che lavorano insieme). È così che ricordano i maestri.'));
    const pcs=['wk','wq','wr','wb','wn','wp','bk','bq','br','bb','bn','bp'];
    if(T.state==='place') return bubble('<span class="t">Ricostruisci la posizione</span>', `<div class="palette">${pcs.map(k=>`<button type="button" class="${T.brush===k?'on':''}" data-act="train-pick:${k}" style="background-image:url('${window.PIECES[k]}')" aria-label="${k}"></button>`).join('')}<button type="button" class="erase ${T.brush===''?'on':''}" data-act="train-pick:" aria-label="Gomma">✕</button></div>`+cdesc(`Scegli un pezzo e tocca le case. Pezzi messi: ${Object.keys(T.placed).length}.`), '<button type="button" class="cbtn g" data-act="train-recall-done">Verifica</button>');
    const r=T.res; return bubble(`${icon(r.ok?'best':r.pct>=60?'good':'mistake',24)}<span class="t">${r.pct}%: ${r.correct} pezzi su ${r.total} al posto giusto</span>`, cdesc(`In rosso le case sbagliate o vuote, in arancione i pezzi messi in più. Prossima posizione: ${tstats().recallLvl||12} pezzi circa.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='guess'){
    const G=T.game, g=G.g, side=g.side==='w'?'Bianco':'Nero', pct=G.max?Math.round(G.score/G.max*100):0, last=G.last;
    const head=`${esc(g.white)} – ${esc(g.black)}, ${esc(g.place)} ${g.year}`;
    if(T.state==='solved') return bubble(`${icon(pct>=70?'brilliant':pct>=45?'great':'good',24)}<span class="t">Partita finita: ${G.score}/${G.max} punti (${pct}%)</span>`, cdesc(esc(g.lesson)), '<button type="button" class="cbtn g" data-act="train-masters">Altre partite</button>');
    return bubble(`<span class="t">${T.state==='wait'?'Il maestro risponde…':`Gioca come il ${side}: mossa ${Math.floor(G.i/2)+1}`}</span>`, cdesc(head)+(last?cdesc(`Tu: ${fig(last.you)} · maestro: ${fig(last.master)} · <b>+${last.pts}</b>${last.you!==last.master&&last.loss<=10?' (buona quanto la sua)':last.pts<3&&last.loss>0?` (−${(last.loss/100).toFixed(1)})`:''}`):'')+cdesc(`Punti: ${G.score}/${G.max}`));
  }
  if(T.task==='exchange'){
    const q=T.q, nm={win:'Vinco materiale',equal:'Scambio alla pari',lose:'Perdo materiale'};
    if(T.state==='choice') return bubble(`<span class="t">Conviene ${fig(q.san)}?</span>`, cdesc('Conta attaccanti e difensori della casa e quanto vale ogni pezzo. Poi scegli.')+`<div class="answers">${['win','equal','lose'].map(k=>`<button type="button" class="cbtn" data-act="train-ans:${k}">${nm[k]}</button>`).join('')}</div>`);
    const res = q.net>0?`guadagni ${q.net} ${q.net===1?'punto':'punti'} di materiale`:q.net<0?`perdi ${-q.net} ${-q.net===1?'punto':'punti'} di materiale`:'il materiale resta pari';
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?'No: '+nm[q.answer].toLowerCase():'Giusto: '+nm[q.answer].toLowerCase()}</span>`, cdesc(`Tutte le catture possibili sulla casa: ${q.seq.map(fig).join(' ')}. Giocando al meglio (ognuno può fermarsi quando non conviene più) ${res}.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='hawk'){
    if(T.state==='tap') return bubble('<span class="t">Occhio di falco: tocca tutti i pezzi in presa</span>', cdesc(`Tuoi e dell’avversario: quelli che si possono catturare guadagnando materiale. Poi tocca Fatto. (${T.marks.size} segnati)`), '<button type="button" class="cbtn g" data-act="train-hawk-done">Fatto</button>');
    const found=T.answer.filter(s=>T.marks.has(s)).length;
    return bubble(`${icon(T.failed?'mistake':'best',24)}<span class="t">${T.failed?`Ne hai visti ${found} su ${T.answer.length}`:'Visti tutti!'}</span>`, cdesc(`In verde quelli trovati, in rosso quelli sfuggiti, in arancione i segni sbagliati. In presa: ${T.answer.join(', ')}.`), `<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='threat'){
    const side=new Chess(T.realFen||T.p.fen).turn(), oppName=(T.state==='guess'||T.state==='guessed')?(side==='w'?'Nero':'Bianco'):'';
    const lm=T.lastMv?fig(T.lastMv.san):'';
    if(T.state==='wait'||!T.realFen) return bubble('<span class="t">Guarda la mossa dell’avversario…</span>', '');
    if(T.state==='guess') return bubble(`<span class="t">L’avversario ha giocato ${lm}. Cosa minaccia?</span>`, cdesc('Muovi un suo pezzo come vorrebbe fare lui alla prossima mossa.'), '<button type="button" class="cbtn" data-act="train-threat-skip">Non la vedo</button>');
    if(T.state==='guessed') return bubble(`${icon(T.guessOk?'best':'mistake',24)}<span class="t">${T.guessOk?'Esatto, è quella la minaccia':'No: la minaccia è un’altra'}</span>`, cdesc('Ora la freccia rossa ti mostra la minaccia vera.'));
    if(T.state==='play') return bubble(`<span class="t">Ora difenditi</span>`, cdesc(`Freccia rossa: la minaccia ${fig(uciToSan(flipFen(T.realFen), T.p.threat))}. Trova una mossa che la neutralizza.`), '<button type="button" class="cbtn" data-act="train-hint">Suggerimento</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
    if(T.state==='solved') return bubble(`${icon(T.skillOk?'best':'good',24)}<span class="t">${T.skillOk?'Minaccia vista e parata':T.guessOk?'Minaccia vista, difesa al secondo tentativo':'Difesa trovata, ma la minaccia ti era sfuggita'}</span>`, (T.askConf?confAsk():cdesc(cardInfoText()))+cdesc('Dopo ogni mossa avversaria: cosa vuole fare? Questa domanda vale più di ogni apertura.'), T.askConf?confBtns():`<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.task==='calc'){
    const sh=new Chess(T.p.show), sans=[]; for(const u of T.p.line){ try{ sans.push(sh.move(uciObj(u)).san); }catch{} }
    const g0=new Chess(T.p.show); let num=g0.moveNumber(), white=g0.turn()==='w', txt='';
    sans.forEach((s,i)=>{ if(white) txt+=`${num}. ${fig(s)} `; else { txt+= (i===0?`${num}… `:'')+fig(s)+' '; num++; } white=!white; });
    const goal=T.p.task==='mate1'?'trova lo scacco matto':'trova la cattura che vince materiale';
    const side=new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero';
    if(T.state==='memo') return bubble(`<span class="t">Calcolo a mente: <span class="memo" id="memo-t">${Math.ceil(Math.max(0,T.memoEnd-performance.now())/1000)} s</span></span>`, `<div class="calcline">${txt}</div>`+cdesc(`Guarda la posizione e immagina la variante. Poi i pezzi spariscono: tocca al ${side}, ${goal}.`));
    if(T.state==='play'||T.state==='wrong') return bubble(`<span class="t">${T.state==='wrong'?'Non è questa. Riprova':`A mente: tocca al ${side}, ${goal}`}</span>`, `<div class="calcline">${txt}</div>`, '<button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
    if(T.state==='solved') return bubble(`${icon(T.failed?'good':'best',24)}<span class="t">${T.failed?'Ecco la soluzione':'Calcolato!'}</span>`, (T.askConf?confAsk():cdesc(cardInfoText()))+`<div class="calcline">${txt}</div>`+cdesc('Più calcoli a mente, più lontano vedi in partita. Quando ne indovini molti, le varianti si allungano.'), T.askConf?confBtns():`<button type="button" class="cbtn g" data-act="train-next">Avanti</button>`);
  }
  if(T.lesson){ const l=T.lesson;
    if(T.state==='solved') return bubble(`${icon('book',24)}<span class="t">${esc(l.title)}</span>`, cdesc(esc(l.after)), `<button type="button" class="cbtn g" data-act="train-next">Ho capito</button>`);
    return bubble(`${icon('book',24)}<span class="t">Lezione: ${esc(l.title)}</span>`, cdesc(esc(l.rule))+cdesc(`<b>Prova tu:</b> tocca al ${new Chess(T.p.fen).turn()==='w'?'Bianco':'Nero'}, gioca la mossa giusta.`), '<button type="button" class="cbtn" data-act="train-hint">Suggerimento</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>'); }
  if(T.examResult&&EXAMST?.recheck){ const E_=EXAMST; return E_.passed
      ? bubble(`${icon('best',24)}<span class="t">Verifica superata</span>`, cdesc(`Errori: ${E_.errors} su ${E_.set.length}. Gli schemi delle cinture precedenti sono ancora solidi: prossima verifica fra 30 giorni.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>')
      : bubble(`${icon('mistake',24)}<span class="t">Verifica non superata</span>`, cdesc(`Errori: ${E_.errors}. Qualcosa si è arrugginito: le sessioni daranno più spazio a questi temi. Riprova quando vuoi.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>'); }
  if(T.examResult){ const E_=EXAMST||{}; return E_.passed
      ? bubble(`${icon('brilliant',24)}<span class="t">${E_.next.n} conquistata!</span>`, cdesc(`Errori: ${E_.errors} su ${EXAM.n}. Ora si allena: ${E_.next.focus.toLowerCase()}.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>')
      : bubble(`${icon('mistake',24)}<span class="t">Esame non superato</span>`, cdesc(`Errori: ${E_.errors} (massimo ${EXAM.maxErr}). Allenati ancora sui temi della cintura e riprova quando vuoi.`), '<button type="button" class="cbtn g" data-act="train-hub">Al percorso</button>'); }
  if(T.exam){ const E_=EXAMST; const hud=`<div class="examhud"><span>Esame · ${E_.i}/${EXAM.n}</span><span>Errori ${E_.errors}/${EXAM.maxErr}</span><span id="exam-t">${EXAM.sec} s</span></div>`;
    const side0 = solverColor(T.p)==='w'?'Bianco':'Nero';
    if(T.state==='wrong') return bubble(`${icon('blunder',24)}<span class="t">${T.timeout?'Tempo scaduto':'Sbagliato'}</span>`, hud);
    if(T.state==='solved') return bubble(`${icon('best',24)}<span class="t">Giusto</span>`, hud);
    if(T.state==='wait') return bubble('<span class="t">Guarda la mossa dell’avversario…</span>', hud);
    return bubble(`<span class="t">Tocca al ${side0}: trova la mossa migliore</span>`, hud); }
  if(T.rush?.over){ const r=T.rush; return bubble(`${icon(r.record?'brilliant':'best',24)}<span class="t">Hai risolto ${r.score} puzzle${r.record?' · nuovo record!':''}</span>`, cdesc(`Record: ${tstats().rushBest}`), '<button type="button" class="cbtn g" data-act="train-rush">Ancora</button><button type="button" class="cbtn" data-act="train-hub">Allenamento</button>'); }
  const side = solverColor(T.p)==='w'?'Bianco':'Nero';
  const helpB = T.mode==='rush' ? '' : T.noHints ? (T.lessonRun?.phase==='test' ? '' : '<button type="button" class="cbtn" data-act="train-solution">Soluzione</button>') : '<button type="button" class="cbtn" data-act="train-tutor">Maestro</button><button type="button" class="cbtn" data-act="train-hint">Suggerimento</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>';
  const nextB = `<button type="button" class="cbtn g" data-act="train-next">${T.smart?'Avanti':T.mode==='mistakes'?'Prossimo errore':'Prossimo puzzle'}</button>`;
  const tag = T.smart==='twin' ? '<b>Esercizio gemello:</b> lo stesso schema del tuo errore. ' : T.smart==='review' ? '<b>Ripasso.</b> L’avevi sbagliato: ritrova la soluzione. ' : '';
  const intro = T.mode==='mistakes' ? cdesc(`${esc(T.p.game)}, mossa ${T.p.n}: in partita è stato giocato ${fig(T.p.played)} (${CL[T.p.cls].n.toLowerCase()}).`) : '';
  if(T.state==='wait') return bubble(`<span class="t">${T.idx===0?'Guarda la mossa dell’avversario…':'Risposta dell’avversario…'}</span>`, intro);
  if(T.state==='memo') return bubble(`<span class="t">Memorizza la posizione: <span class="memo" id="memo-t">${Math.ceil(Math.max(0,T.memoEnd-performance.now())/1000)} s</span></span>`, cdesc(`Tra poco i pezzi spariranno: tocca al ${side}, risolvi a memoria. Calcola tutta la variante prima di muovere.`));
  if(T.state==='wrong'){
    if(T.mode==='rush'||!T.why) return bubble(`${icon('blunder',24)}<span class="t">Non è questa${T.mode==='rush'?' · una vita in meno':'. Riprova'}</span>`, intro);
    const w=T.why, rp=w.reply;
    const body=`<div class="why"><b>Perché ${fig(w.san)} non va:</b> ${w.text?esc(w.text)+' ':''}${rp?`L’avversario risponde ${fig(rp.san)}${rp.ideas.length?' ('+rp.ideas.join(' e ')+')':''}: ${rp.res} (${rp.ev}).`:w.text?'':'Stockfish cerca la risposta dell’avversario…'}</div>`+(w.hint?cdesc(`Suggerimento: ${w.hint}.`):'');
    const tt=topicOf(T.p);
    return bubble(`${icon('mistake',24)}<span class="t">Non è questa</span>`, intro+(tt?theoryCard(tt,false):'')+body, '<button type="button" class="cbtn g" data-act="train-retry">Riprova</button><button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
  }
  if(T.state==='solved'){
    const d = T.mode==='puzzle' && T.delta!=null ? `Punteggio ${tstats().rating} (${T.delta>=0?'+':''}${T.delta})` : '';
    const th = (T.p.themes||[]).filter(x=>THEME[x]).map(x=>THEME[x]+(x==='mate'&&T.p.themes.find(y=>/^mateIn/.test(y))?' in '+T.p.themes.find(y=>/^mateIn/.test(y)).slice(6):'')).join(' · ');
    const kI = T.mode==='rush' ? '' : (T.keyI ??= keyIdea(T.p));
    const gi=T.gameItem?cdesc(`<b>Causa probabile dell’errore in partita:</b> ${CAUSE_NAMES[T.gameItem.cause]||'—'}. ${esc((T.gameItem.evidence||[]).join('; '))}.`):'';
    const nb2 = T.askConf ? confBtns() : nextB, ci=T.askConf?confAsk():cdesc(cardInfoText());
    if(T.p.kind) return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Al secondo tentativo':'Giusto!'}</span>${xpChip()}`, ci+kI+cdesc(DRILL_OK[T.p.kind])+cdesc(d), nb2);
    return bubble(`${icon(T.usedHelp?'book':T.failed?'good':'best',24)}<span class="t">${T.usedHelp?'Soluzione mostrata':T.failed?'Risolto al secondo tentativo':'Risolto!'}</span>${xpChip()}`, ci+gi+kI+cdesc([d, T.p.rating?`Difficoltà ${T.p.d||T.p.rating}`:'', th].filter(Boolean).join(' · ')), T.mode==='rush'?'':nb2);
  }
  if(T.state==='shown') return bubble('<span class="t">Ecco la soluzione…</span>', '');
  if(T.blindHidden&&T.gmMode) return bubble(`<span class="t">Modalità GM: finisci a memoria</span>`, cdesc('Hai visto la risposta: ora i pezzi sono nascosti. Calcola il resto della variante in testa.'), helpB);
  if(T.tutor&&T.state==='play') return tutorHTML(side, helpB);
  if(T.blindHidden) return bubble(`<span class="t">A memoria: tocca al ${side}</span>`, cdesc('Tocca la casa di partenza e poi quella di arrivo. La scacchiera ti mostra solo le case.'), helpB);
  const t1=topicOf(T.p), first=t1&&(tstats().tstat?.[t1]?.n||0)<3&&!T.noHints;
  if(T.p.kind) return bubble(`<span class="t">${DRILL_T[T.p.kind]}</span>`, cdesc(tag+`Tocca al ${side}.`)+(first?theoryCard(t1,true):''), helpB);
  return bubble(`<span class="t">${T.smart==='blind'?'Visualizzazione':'Tocca al '+side+': trova la mossa migliore'}</span>`, cdesc(tag)+intro+(first?theoryCard(t1,true):''), helpB);
}
function renderTrain(body){
  const s=tstats();
  let extra='';
  if(T?.rush){ const r=T.rush; extra=`<div class="tstats"><div><b id="t-score">${r.score}</b><span>Risolti</span></div><div><b class="lives">${'♥'.repeat(Math.max(0,r.lives))}${'♡'.repeat(Math.max(0,3-r.lives))}</b><span>Vite</span></div><div><b id="t-time">${fmt(Math.max(0,r.end-performance.now()))}</b><span>Tempo</span></div></div>`; }
  else if(view==='coords') extra=`<div class="tstats"><div><b id="t-score">${T?.score??0}</b><span>Punti</span></div><div><b>${s.coordsBest}</b><span>Record</span></div><div><b>30 s</b><span>Durata</span></div></div>`;
  else if(T?.task){ const st=tstats(), k=st.skills?.[T.task]; extra=`<div class="tstats"><div><b>${k&&k.n?Math.round(k.ok/k.n*100)+'%':'–'}</b><span>${SKILL_NAMES[T.task]}</span></div><div><b>${k?.n||0}</b><span>Esercizi fatti</span></div><div><b>${Math.min(todayCount(st,Date.now()),DAILY_GOAL)}/${DAILY_GOAL}</b><span>Oggi</span></div></div>`; }
  else if(T?.smart) extra=profileHTML();
  else if(T?.mode==='puzzle') extra=`<div class="tstats"><div><b>${s.rating}</b><span>Punteggio</span></div><div><b>${s.streak}</b><span>Di fila</span></div><div><b>${s.solved}</b><span>Risolti</span></div></div>`;
  else if(T?.mode==='mistakes') extra=`<div class="hint">Errore ${T.mi+1} di ${T.list.length} dalle tue partite analizzate.</div>`;
  const hud = SESS&&T?.sessItem ? `<div class="sesshud"><b>${SESS.tac?'Tattica':'Sessione '+(LENGTHS[SESS.len]?.n.toLowerCase()||'')} · ${SESS.i}/${SESS.plan.length}<em class="hudx">${SESS.run>=2?`${SESS.run} di fila · `:''}+${SESS.xp||0} punti</em></b><div class="bar"><i style="width:${Math.round(SESS.i/SESS.plan.length*100)}%"></i></div><span>${esc(T.sessItem.why||'')}</span><button class="btn-ghost" type="button" data-act="train-sess-end" style="align-self:flex-start">Termina la sessione</button></div>` : '';
  body.innerHTML=`<div class="section">${hud}${isMobile()?'':trainCoach()}${extra}<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
}
function profileHTML(){
  const s=tstats(), r=successRate(s.recent), due=dueCount(s);
  const rc = r==null ? '' : r>=TARGET_RATE-0.05 && r<=TARGET_RATE+0.08 ? 'good' : 'warn';
  return `<div class="prof"><div><b>${s.rating}</b><span>Punteggio</span></div><div><b class="${rc}">${r==null?'–':Math.round(r*100)+'%'}</b><span>Riuscita (obiettivo 85%)</span></div><div><b>${due}</b><span>Ripassi da fare</span></div></div>`;
}
/* ===== Maestro: tutor passo per passo nei puzzle ===== */
function tutorFacts(){
  const fen=T.c.fen(), g=new Chess(fen), me=g.turn(), opp=me==='w'?'b':'w';
  const mine=g.moves({verbose:true}), checks=mine.filter(m=>/[+#]/.test(m.san)), caps=mine.filter(m=>m.captured);
  const hang=hangingAll(fen), myHang=hang.filter(q=>g.get(q)?.color===me), oppHang=hang.filter(q=>g.get(q)?.color===opp);
  const md=materialDiff(fen, me);
  const ff=flipFen(fen); let oppThreats=[]; try{ const og=new Chess(ff); oppThreats=og.moves({verbose:true}).filter(m=>/[+#]/.test(m.san)||(m.captured&&see(ff,m.from+m.to+(m.promotion||'')).net>0)).map(m=>m.san); }catch{}
  return {checks, caps, myHang, oppHang, md, oppThreats};
}
function tutorHTML(side, helpB){
  const f=tutorFacts(), st=T.tutor;
  const steps=[
    ['1. Che cosa noti?', `Materiale: ${f.md===0?'pari':f.md>0?`sei avanti di ${f.md}`:`sei indietro di ${-f.md}`}. Pezzi avversari che si possono vincere: ${f.oppHang.length?f.oppHang.join(', '):'nessuno a prima vista'}. Tuoi pezzi in presa: ${f.myHang.length?f.myHang.join(', '):'nessuno'}.`],
    ['2. Che cosa vuole l’avversario?', f.oppThreats.length?`Se toccasse a lui avrebbe ${f.oppThreats.length} mosse forzanti (scacchi o catture vincenti), per esempio ${f.oppThreats.slice(0,3).map(fig).join(', ')}. Tienile presenti: la tua mossa deve funzionare anche contro queste.`:'Non ha scacchi né catture vincenti: puoi pensare al tuo attacco.'],
    ['3. Le tue candidate', `Hai ${f.checks.length} ${f.checks.length===1?'scacco':'scacchi'} e ${f.caps.length} ${f.caps.length===1?'cattura':'catture'}. Elencale mentalmente e scegline al massimo tre da calcolare fino in fondo: prima le più forzanti.`],
    ['4. Un indizio', T.tutorHintTxt||'—'],
  ];
  const shown=steps.slice(0, Math.min(st, 4)).map(([t,x])=>cdesc(`<b>${t}</b> ${x}`)).join('');
  const nextB = st<3 ? '<button type="button" class="cbtn g" data-act="train-tutor">Passo successivo</button>' : st===3 ? '<button type="button" class="cbtn" data-act="train-tutor">Un indizio</button>' : '<button type="button" class="cbtn" data-act="train-hint">Quale pezzo?</button>';
  return bubble(`<span class="t">Maestro: tocca al ${side}</span>`, shown+cdesc('Quando hai deciso, gioca la mossa: Stockfish la verifica.'), nextB+'<button type="button" class="cbtn" data-act="train-solution">Soluzione</button>');
}
/* ===== Il mio maestro ===== */
function miniBoard(fen, arrows=[], flip=false){
  const g=new Chess(fen), sq=s0=>{ const f='abcdefgh'.indexOf(s0[0]), r=+s0[1]-1; return flip?[7-f,r]:[f,7-r]; };
  let out='';
  for(let y=0;y<8;y++) for(let x=0;x<8;x++) out+=`<rect x="${x}" y="${y}" width="1" height="1" fill="${(x+y)%2?'#739552':'#ebecd0'}"/>`;
  for(const p of g.board().flat()) if(p){ const [x,y]=sq(p.square); out+=`<image href="${window.PIECES[p.color+p.type]}" x="${x}" y="${y}" width="1" height="1"/>`; }
  for(const a of arrows){ if(!a?.u) continue; const [x1,y1]=sq(a.u.slice(0,2)), [x2,y2]=sq(a.u.slice(2,4)); out+=`<line x1="${x1+.5}" y1="${y1+.5}" x2="${x2+.5}" y2="${y2+.5}" stroke="${a.c}" stroke-width=".16" stroke-linecap="round" opacity=".9"/><circle cx="${x2+.5}" cy="${y2+.5}" r=".2" fill="${a.c}"/>`; }
  return `<svg class="mini" viewBox="0 0 8 8" role="img" aria-label="Diagramma">${out}</svg>`;
}
function errorDetailHTML(e){
  const x=explainError({fen:e.fen, played:e.playedUci, bestPv:e.bestPv, replyPv:e.replyPv, wb:e.wb, wa:e.wa, cause:e.cause, evidence:e.evidence});
  const l=x.lesson&&ALESSONS.find(z=>z.id===x.lesson), flip=x.me==='b';
  const drillAct = x.drill.kind==='topic' ? `m-topic:${x.drill.topic}` : `train-skill:${x.drill.skill==='opening'?'eval':x.drill.skill}`;
  return `<div class="cardx" style="margin-top:6px">
    ${miniBoard(e.fen, [{u:e.playedUci,c:'#e0603c'},{u:e.bestPv?.[0],c:'#81b64c'}], flip)}
    <small style="color:var(--fg-3)">Rosso: la tua mossa. Verde: la migliore secondo Stockfish.</small>
    <div class="qa"><b>1–2. Hai giocato ${fig(x.playedSan)}; la migliore era ${fig(x.bestSan||'—')}</b><span>Linea migliore: ${fig(x.bestLine)}</span></div>
    <div class="qa"><b>3. Perché ${fig(x.playedSan)} è un errore</b><span>${fig(x.why)}</span></div>
    ${x.threat?`<div class="qa"><b>4. La minaccia che non hai visto</b><span>${fig(x.threat)}</span></div>`:''}
    ${x.idea?`<div class="qa"><b>5. L’idea da trovare</b><span>${fig(x.idea)}</span></div>`:''}
    <div class="qa"><b>6. Come ragionare</b><span>${x.reasoning.map(esc).join(' ')}</span></div>
    <div class="qa"><b>7. Il principio</b><span>${esc(x.principle)}</span></div>
    <div class="qa"><b>Causa probabile: ${esc(CAUSE_NAMES[e.cause]||'—')}</b><span>${esc((e.evidence||[]).join('; '))}. È una deduzione dalla posizione, non un giudizio su come hai pensato.</span></div>
    <div class="act"><button class="btn2" type="button" data-act="m-retry:${e.id}">8. Riprova la posizione</button><button class="btn2 alt" type="button" data-act="${drillAct}">9. Esercizi su questo schema</button><button class="btn2 alt" type="button" data-act="m-game:${e.gi}:${e.ply}">Nella partita</button></div></div>`;
}
function maestroHTML(){
  const s=tstats(), now=Date.now(), errs=gameErrors().val.filter(e=>e.kind!=='gthreat');
  const tab=PG.maestroTab||'errori';
  const tabs=`<div class="tabs2">${[['errori','Errori spiegati'],['enc','Enciclopedia'],['lab','Laboratorio']].map(([k,n])=>`<button type="button" data-act="m-tab:${k}" aria-pressed="${tab===k}">${n}</button>`).join('')}</div>`;
  const head=`<div class="pg-h"><h1>Il mio maestro</h1><p>Stockfish 19 analizza le tue partite; il maestro spiega ogni errore e lo trasforma in lezione ed esercizi.</p></div>`;
  if(!errs.length&&tab!=='lab') return `<div class="pg">${head}${tabs}<div class="cardx"><h2>Nessuna partita da spiegare</h2><p>Importa un PGN o gioca una partita nel simulatore, poi analizzala. Metti “Tu” come nome del tuo colore (le partite giocate nell’app lo fanno da sole).</p><div class="act"><button class="btn2" type="button" data-act="games-import">Importa una partita</button><button class="btn2 alt" type="button" data-act="games-classic">Partita lenta</button></div></div></div>`;
  if(tab==='enc'){
    const lib=store.get('games')||[], g30=lib.filter(g=>(g.when||0)>=now-30*864e5).length, g60=lib.filter(g=>(g.when||0)>=now-60*864e5&&(g.when||0)<now-30*864e5).length;
    const enc=encyclopedia(errs, {recent:g30, before:g60}, now);
    const TR={migliora:['In miglioramento','g'], peggiora:['Più frequente','r'], stabile:['Stabile','a'], nuovo:['Nuovo','b'], fermo:['Non recente','']};
    return `<div class="pg">${head}${tabs}<p style="margin:0;color:var(--fg-2);font-size:14px">Ogni tipo di errore con quante volte compare, negli ultimi 30 giorni rispetto ai 30 precedenti (in proporzione alle partite giocate).</p>
      <div class="list2">${enc.map(r=>{ const [kind,key]=r.key.split(':'), name=kind==='causa'?CAUSE_NAMES[key]:TOPIC_NAMES[key], tr=TR[r.trend];
        const lid=kind==='causa'?CAUSE_LESSON[key]:TOPIC_LESSON[key];
        return `<div class="lrow"><span><b>${esc(name||key)}</b><small>${r.n} ${r.n===1?'volta':'volte'} in tutto · ${r.recent} negli ultimi 30 giorni${kind==='schema'?' (schema della mossa che non hai trovato)':''}</small><span style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"><span class="chip2 ${tr[1]}">${tr[0]}</span>${kind==='schema'?`<button type="button" class="chip2 g" data-act="m-topic:${key}">Esercizi</button>`:''}</span></span></div>`; }).join('')}</div></div>`;
  }
  if(tab==='lab'){
    const custom=s.lab||[];
    return `<div class="pg">${head}${tabs}<p style="margin:0;color:var(--fg-2);font-size:14px">Le posizioni più importanti delle tue partite. Per ognuna: candidate, minaccia avversaria, variante, valutazione. Solo alla fine vedi l’analisi di Stockfish.</p>
      <div class="list2">${errs.slice().sort((a,b)=>b.when-a.when).slice(0,30).map(e=>`<button type="button" class="lrow" data-act="lab-start:${e.id}"><span><b>${esc(e.label)}, mossa ${e.n}</b><small>Prima di ${fig(e.played)} · ${esc(CAUSE_NAMES[e.cause]||'')}</small></span><span class="go">›</span></button>`).join('')}
      ${custom.map((c,k)=>`<button type="button" class="lrow" data-act="lab-custom:${k}"><span><b>${esc(c.label||'Posizione salvata')}</b><small>Aggiunta dalla revisione</small></span><span class="go">›</span></button>`).join('')}</div>
      <div class="note2">Per aggiungere una posizione qualsiasi: apri una partita in revisione, vai alla mossa e tocca “＋ Laboratorio”.</div></div>`;
  }
  // errori spiegati, per partita
  const byG={}; for(const e of errs) (byG[e.label+'|'+e.when] ??= []).push(e);
  const groups=Object.entries(byG).sort((a,b)=>b[1][0].when-a[1][0].when);
  return `<div class="pg">${head}${tabs}${groups.map(([k,es])=>`<section class="cardx"><h2>${esc(es[0].label)}</h2><small style="color:var(--fg-3)">${new Date(es[0].when).toLocaleDateString('it-IT')} · ${es.length} ${es.length===1?'errore':'errori'}</small>
    <div class="list2">${es.sort((a,b)=>a.ply-b.ply).map(e=>`<button type="button" class="lrow" data-act="m-open:${e.id}"><span><b>Mossa ${e.n}: ${fig(e.played)}</b><small>${esc(CAUSE_NAMES[e.cause]||'')} · ${CL[e.cls]?.n||''}</small></span><span class="go">${PG.open===e.id?'⌄':'›'}</span></button>${PG.open===e.id?errorDetailHTML(e):''}`).join('')}</div></section>`).join('')}</div>`;
}
async function startTopic(topic){
  await loadLearn(); const items=(LEARN.tactic?.[topic]||[]); if(!items.length) return toast('Nessun esercizio su questo schema');
  const s=tstats(), fresh=items.filter(x=>!s.seen.includes('A'+(x.id||x.fen))), it=(fresh.length?fresh:items)[Math.floor(Math.random()*Math.min(6,(fresh.length?fresh:items).length))];
  s.seen.push('A'+(it.id||it.fen)); saveStats(s);
  startPuzzle({fen:it.fen, moves:it.moves, accept:it.accept||[], setup:false, id:'A'+(it.id||it.fen), d:it.d, rating:it.d}, 'puzzle', {topicLoop:topic});
}
function startLab(item){
  flushPending();
  T={mode:'puzzle', task:'think', labItem:true, p:{fen:item.fen, moves:item.pv||[], setup:false, id:'K'+item.fen}, c:new Chess(item.fen), cands:[], entered:[], stage:'cands', state:'play', labSrc:item};
  flipped=new Chess(item.fen).turn()==='b'; enterTrain('puzzle');
}
/* ===== Repertorio ===== */
const REP_DEFAULTS=[['caro-kann',caroKann],['bianco-e4',whiteE4],['nero-d4',blackD4]];
/** Repertori: quelli dell'utente più quelli pronti non ancora aggiunti (un repertorio pronto eliminato non torna). */
function getReps(){ let r=store.get('rep2'); if(!r||!Array.isArray(r.list)) r={list:[]};
  let changed=false; r.defaults=r.defaults||r.list.filter(x=>REP_DEFAULTS.some(([id])=>id===x.id)).map(x=>x.id);
  for(const [id,f] of REP_DEFAULTS) if(!r.defaults.includes(id)){ if(!r.list.some(x=>x.id===id)) r.list.push(f()); r.defaults.push(id); changed=true; }
  if(changed||!store.get('rep2')) store.set('rep2', r); return r; }
function saveReps(r){ store.set('rep2', r); }
const repCardId=(rid,path)=>`R:${rid}:${path.join('.')}`;
function repDue(s){
  const now=Date.now(), r=getReps(); let due=0, fresh=0;
  for(const x of r.list) for(const d of drillPositions(x.tree, x.color)){ const c=s.cards?.[repCardId(x.id,d.path)]; if(!c) fresh++; else if(c.due<=now) due++; }
  return {due, fresh, names:r.list.map(x=>`${x.name} (${x.color==='w'?'Bianco':'Nero'})`).join(', ')};
}
function repHTML(){
  const s=tstats(), r=getReps(), now=Date.now();
  return `<div class="pg"><div class="pg-h"><h1>Repertorio</h1><p>Le tue aperture come albero di varianti, con le idee spiegate. Studiale mossa per mossa, allenale a memoria contro le risposte dell’avversario e ripassale quando stai per dimenticarle.</p></div>
    ${r.list.map(x=>{ const ps=drillPositions(x.tree, x.color); const due=ps.filter(d=>{ const c=s.cards?.[repCardId(x.id,d.path)]; return c&&c.due<=now; }).length, fresh=ps.filter(d=>!s.cards?.[repCardId(x.id,d.path)]).length;
      return `<section class="cardx"><h2>${esc(x.name)} <span class="chip2">${x.color==='w'?'col Bianco':'col Nero'}</span></h2>
        <p>${repLeaves(x.tree).length} varianti · ${countNodes(x.tree)} mosse · ${ps.length} posizioni in cui tocca a te. ${due?`<b>${due} da ripassare</b>.`:''} ${fresh?`${fresh} mai allenate.`:''}</p>
        <div class="act"><button class="btn2" type="button" data-act="rep-drill:${x.id}">Allena</button><button class="btn2 alt" type="button" data-act="rep-study:${x.id}">Studia e modifica</button>${r.list.length>1?`<button class="btn2 alt" type="button" data-act="rep-del:${x.id}">Elimina</button>`:''}</div></section>`; }).join('')}
    <section class="cardx"><h2>Nuovo repertorio</h2><div class="tform"><label>Nome<input id="rep-name" type="text" placeholder="Per esempio: Italiana col Bianco"></label><label>Colore<select id="rep-col"><option value="w">Bianco</option><option value="b">Nero</option></select></label></div>
      <div class="act"><button class="btn2 alt" type="button" data-act="rep-new">Crea</button></div><small style="color:var(--fg-3)">Poi aprilo con “Studia e modifica” e gioca le mosse sulla scacchiera: ogni mossa nuova viene aggiunta e controllata da Stockfish.</small></section></div>`;
}
function repStudy(id, path=[]){
  flushPending(); const r=getReps(), x=r.list.find(z=>z.id===id); if(!x) return;
  T={mode:'puzzle', task:'rep', repStudy:{id, path}, p:{fen:repFenAt(path), moves:[], setup:false}, c:new Chess(repFenAt(path)), state:'play'};
  flipped=x.color==='b'; enterTrain('puzzle');
}
function repStudyGo(path){ T.repStudy.path=path; T.c=new Chess(repFenAt(path)); T.p.fen=T.c.fen(); T.lastMv=null; T.repCheck=null; const h=new Chess(); for(const u of path) T.lastMv=h.move(uciObj(u)); renderBoard(false); renderPanel(); }
async function repEngineCheck(){
  if(!T?.repStudy) return; const myT=T, fen=T.c.fen(); T.repCheck={wait:true}; renderPanel();
  if(!(await ensureEngine())){ T.repCheck={err:true}; return renderPanel(); }
  const r=await engine.search(fen,'go depth 16 movetime 3000'); if(T!==myT) return;
  const node=repNodeAt(getReps().list.find(z=>z.id===T.repStudy.id).tree, T.repStudy.path);
  const res=[]; for(const ch of node?.children||[]){ let l=r.find(x=>x.pv[0]===ch.uci); if(!l){ const r2=await engine.search(fen,`go depth 14 movetime 1500 searchmoves ${ch.uci}`); l=r2?.[0]; } if(T!==myT) return; if(l) res.push({san:ch.san, lb:lineLabel(l, r[0]), ev:fmtEval(scoreWhite(l,new Chess(fen).turn()))}); }
  T.repCheck={best:r[0]?{san:uciToSan(fen,r[0].pv[0]), ev:fmtEval(scoreWhite(r[0],new Chess(fen).turn()))}:null, res, depth:Math.max(...r.map(l=>l.d||0))}; renderPanel();
}
/* allenamento: si gioca la variante dall'inizio, l'app risponde con le mosse salvate dell'avversario */
function repSubtreeNeed(tree, color, path, s, rid){ const now=Date.now(); let n=0; for(const d of drillPositions(tree, color)){ if(d.path.length<path.length||path.some((u,i)=>d.path[i]!==u)) continue; const c=s.cards?.[repCardId(rid,d.path)]; if(!c||c.due<=now) n++; } return n; }
function repDrill(id, atPath=null, extra={}){
  flushPending(); const r=getReps(), x=r.list.find(z=>z.id===id)||r.list[0]; if(!x) return;
  T={mode:'puzzle', task:'rep', repDrill:{id:x.id, path:[], target:atPath, ok:0, n:0}, p:{fen:new Chess().fen(), moves:[], setup:false}, c:new Chess(), state:'play', ...extra};
  flipped=x.color==='b'; enterTrain('puzzle'); repDrillStep();
}
function repDrillStep(){
  const D=T.repDrill, x=getReps().list.find(z=>z.id===D.id), node=repNodeAt(x.tree, D.path);
  if(!node||!node.children.length){ T.state='done'; renderBoard(false); return renderPanel(); }
  if(T.c.turn()===x.color){ T.state='play'; T.t0=performance.now(); T.repWrong=null; return renderPanel(); }
  // l'avversario: verso la posizione da ripassare, altrimenti la variante meno allenata
  const s=tstats(); let ch;
  if(D.target&&D.target.length>D.path.length) ch=node.children.find(c=>c.uci===D.target[D.path.length]);
  ch ??= opponentReply(node, c=>1/(0.2+repSubtreeNeed(x.tree, x.color, [...D.path,c.uci], s, x.id)));
  T.state='wait'; renderPanel(); const myT=T;
  setTimeout(()=>{ if(T!==myT) return; const mv=T.c.move(uciObj(ch.uci)); D.path.push(ch.uci); T.lastMv=mv; sound(mv); renderBoard(true); repDrillStep(); }, 450);
}
function repDrillMove(from,to,promotion){
  const D=T.repDrill, x=getReps().list.find(z=>z.id===D.id), u=from+to+(promotion||'');
  let mv; try{ mv=new Chess(T.c.fen()).move({from,to,promotion}); }catch{ return renderBoard(false); }
  const j=judgeRepMove(x.tree, D.path, u), cid=repCardId(x.id, D.path), s=tstats(), now=Date.now(), first=!T.repWrong;
  if(j.kind==='main'||j.kind==='alt'){
    if(first){ const prev=s.cards?.[cid]||newCard(cid,{rep:x.id}); s.cards={...(s.cards||{}), [cid]:srsReview(prev, 3, now, {ms:T.t0?Math.round(performance.now()-T.t0):undefined})}; D.ok++; }
    D.n+=first?1:0; s.repLog=[...(s.repLog||[]), {t:now, ok:first}].slice(-2000);
    s.model=applyResult(s.model,{task:'rep'},{score:first?1:0.3, d:900, now}); addTime(s, T.t0?Math.round(performance.now()-T.t0):0); Object.assign(s, recordDay(s, now, s.rating)); saveStats(s);
    const played=T.c.move({from,to,promotion}); D.path.push(j.node.uci===u?u:j.node.uci); T.lastMv=played; sound(played); T.repLast={san:played.san, note:j.node.note, alt:j.kind==='alt'?j.main.san:null};
    T.repWrong=null; renderBoard(true);
    if(D.target&&D.path.length>D.target.length&&T.sessItem){ T.state='done'; T.repSessDone=true; return renderPanel(); }
    return repDrillStep();
  }
  // fuori repertorio: si mostra la mossa giusta e la sua idea; Stockfish dice se la tua era comunque buona
  if(first){ const prev=s.cards?.[cid]||newCard(cid,{rep:x.id}); s.cards={...(s.cards||{}), [cid]:srsReview(prev, 1, now)}; D.n++; s.repLog=[...(s.repLog||[]), {t:now, ok:false}].slice(-2000); s.model=applyResult(s.model,{task:'rep'},{score:0, d:900, now}); saveStats(s); }
  T.repWrong={san:mv.san, uci:u, main:j.main}; T.arrowU=j.main.uci; T.arrowC='var(--arrow)'; renderBoard(false); renderPanel();
  const myT=T, fen=T.c.fen(), w0=T.repWrong;
  (async()=>{ if(!(await ensureEngine())) return; const r=await engine.search(fen,'go depth 14 movetime 2000'); if(T!==myT||T.repWrong!==w0||!r?.length) return; let l=r.find(z=>z.pv[0]===u); if(!l){ const r2=await engine.search(fen,`go depth 12 movetime 1500 searchmoves ${u}`); l=r2?.[0]; } if(T!==myT||T.repWrong!==w0||!l) return;
    const d=winOf(r[0].s)-winOf(l.s); T.repWrong.engine=d<=3?'Stockfish la considera buona quanto la mossa del repertorio: puoi aggiungerla come alternativa.':`Stockfish la considera ${d<=8?'imprecisa':'un errore teorico'} (perde circa ${Math.round(d)}% di probabilità di vittoria).`; T.repWrong.addable=d<=3; renderPanel(); })();
}
function repHTMLCoach(){
  const r=getReps();
  if(T.repStudy){ const x=r.list.find(z=>z.id===T.repStudy.id), path=T.repStudy.path, node=repNodeAt(x.tree, path)||x.tree;
    const g=new Chess(), sans=path.map(u=>g.move(uciObj(u)).san);
    const mine=new Chess(repFenAt(path)).turn()===x.color;
    const kids=node.children.map((c,i)=>`<button type="button" class="cbtn ${i===0&&mine?'g':''}" data-act="rep-go:${c.uci}">${fig(c.san)}${mine&&i>0?' (alt.)':''}</button>`).join('');
    const ck=T.repCheck;
    return bubble(`<span class="t">${esc(x.name)}${path.length?` · ${fig(lineSan(new Chess().fen(), path, 99).split(' ').slice(-2).join(' '))}`:''}</span>`,
      (node.note?cdesc(`<b>Idea:</b> ${esc(node.note)}`):cdesc(path.length?'Nessuna nota su questa mossa.':'Posizione iniziale. Tocca una mossa o giocala sulla scacchiera.'))
      +(kids?`<div class="answers" style="grid-template-columns:repeat(${Math.min(4,node.children.length)},1fr)">${kids}</div>`:cdesc('Fine della variante salvata: gioca una mossa sulla scacchiera per allungarla.'))
      +(ck?.wait?cdesc('Stockfish analizza…'):ck?.best?cdesc(`Stockfish (profondità ${ck.depth}): migliore ${fig(ck.best.san)} ${ck.best.ev}. ${ck.res.map(z=>`${fig(z.san)} ${z.ev} – ${z.lb[0].toLowerCase()}`).join('; ')}.`):''),
      `<button type="button" class="cbtn" data-act="rep-back" ${path.length?'':'disabled'}>Indietro</button><button type="button" class="cbtn" data-act="rep-check">Stockfish</button><button type="button" class="cbtn" data-act="rep-drill:${x.id}">Allena</button>`);
  }
  const D=T.repDrill, x=r.list.find(z=>z.id===D.id);
  if(T.state==='done') return bubble(`${icon(D.n&&D.ok===D.n?'best':'good',24)}<span class="t">${T.repSessDone?'Posizione ripassata':'Variante completata'}: ${D.ok}/${D.n} al primo colpo</span>`, cdesc(`Linea: ${fig(lineSan(new Chess().fen(), D.path, 30))}`), T.sessItem?'<button type="button" class="cbtn g" data-act="train-next">Avanti</button>':`<button type="button" class="cbtn g" data-act="rep-drill:${x.id}">Un’altra variante</button><button type="button" class="cbtn" data-nav-go="rep" data-act="nav-rep">Fine</button>`);
  if(T.repWrong){ const w=T.repWrong; return bubble(`${icon('mistake',24)}<span class="t">${fig(w.san)} non è nel tuo repertorio</span>`, cdesc(`La mossa del repertorio è <b>${fig(w.main.san)}</b>${w.main.note?`: ${esc(w.main.note)}`:'.'}`)+cdesc(w.engine||'Stockfish controlla la tua mossa…')+cdesc('Gioca la mossa giusta per continuare.'), w.addable?`<button type="button" class="cbtn" data-act="rep-addalt">Aggiungi la mia mossa come alternativa</button>`:''); }
  if(T.state==='wait') return bubble('<span class="t">L’avversario risponde…</span>', T.repLast?.note?cdesc(`<b>${fig(T.repLast.san)}:</b> ${esc(T.repLast.note)}`):'');
  return bubble(`<span class="t">${esc(x.name)}: tocca a te</span>`, (T.repLast?cdesc(`${T.repLast.alt?`Giusto, è una tua alternativa (la principale è ${fig(T.repLast.alt)}). `:''}${T.repLast.note?`<b>${fig(T.repLast.san)}:</b> ${esc(T.repLast.note)}`:''}`):cdesc('Gioca le mosse del tuo repertorio. L’app risponde con le varianti dell’avversario che hai salvato, preferendo quelle da ripassare.')));
}
/* ===== Tattica: pratica intensiva ===== */
let TPOOL=null;
/** Tutti gli esercizi tattici verificati, con i loro temi (un esercizio può avere più temi). */
async function tacticPool(){
  if(TPOOL) return TPOOL; await loadLearn(); const dr=await loadDrills();
  const m=new Map();
  for(const [t,a] of Object.entries(LEARN?.tactic||{})) for(const x of a){ const id='A'+(x.id||x.fen); const it=m.get(id)||{id, fen:x.fen, moves:x.moves, accept:x.accept||[], d:x.d||900, topics:[]}; if(!it.topics.includes(t)) it.topics.push(t); m.set(id,it); }
  const KT={mate1:'mate1'};   // pezzi indifesi e difesa ora vengono da puzzle reali (Lichess)
  for(const x of dr) if(KT[x.kind]){ const id=puzzleId(x); if(!m.has(id)) m.set(id,{id, fen:x.fen, moves:x.moves, accept:x.accept||[], d:x.d||x.rating||700, topics:[KT[x.kind]], kind:x.kind}); }
  TPOOL={all:[...m.values()], by:{}, byId:m}; for(const it of TPOOL.all) for(const t of it.topics) (TPOOL.by[t] ??= []).push(it);
  // esercizi tolti perché non erano vera tattica: i loro ripassi non avrebbero più una posizione
  try{ const s=tstats(); const dead=Object.keys(s.cards||{}).filter(k=>k.startsWith('A')&&!m.has(k)); if(dead.length){ s.cards={...s.cards}; for(const k of dead) delete s.cards[k]; saveStats(s); } }catch(e){ console.warn(e); }
  return TPOOL;
}
function tacMu(){ return Math.round(tstats().model?.tactics?.mu ?? 900); }
function tacItem(it, extra){ startPuzzle({fen:it.fen, moves:it.moves, accept:it.accept||[], setup:false, id:it.id, d:it.d, rating:it.d, kind:it.kind||null, themes:[], topics:it.topics}, 'puzzle', extra); }
async function pickTac(topic, target){
  const P_=await tacticPool(), s=tstats(), seen=new Set(s.seen), carded=new Set(Object.keys(s.cards||{}));
  const src=topic?(P_.by[topic]||[]):P_.all, fresh=src.filter(x=>!seen.has(x.id)&&!carded.has(x.id));
  const it=pickNear(fresh.length?fresh:src, target); if(it){ s.seen.push(it.id); if(s.seen.length>6000) s.seen=s.seen.slice(-5000); saveStats(s); } return it;
}
/* ===== Programma intensivo del giorno (come in un'accademia: blocchi fissi, ogni giorno) ===== */
function bumpDay(k, n=1){ const s=tstats(), dk=dayKey(Date.now()), d={...((s.prog||{})[dk]||{})}; d[k]=(d[k]||0)+n; s.prog=Object.fromEntries(Object.entries({...(s.prog||{}), [dk]:d}).slice(-60)); saveStats(s); }
function dayProg(s){ return {...((s.prog||{})[dayKey(Date.now())]||{}), int:intToday(s).n}; }
const PROGRAMS={
  30:[{k:'rush',of:1,n:'Riscaldamento: Sfida a tempo',d:'3 minuti a tutta velocità: gli schemi devono diventare riflessi.',act:'train-rush'},
      {k:'int',of:40,n:'Intensivo: 40 puzzle',d:'Il blocco principale, all’85% di riuscita.',act:'int-start'},
      {k:'threat',of:5,n:'Controllo minacce: 5 posizioni',d:'Prima di ogni mossa: cosa vuole fare l’avversario?',act:'train-skill:threat'},
      {k:'conv',of:1,n:'Converti il vantaggio: 1 posizione',d:'Vinci una posizione vinta contro Stockfish.',act:'train-skill:convert'}],
  60:[{k:'rush',of:2,n:'Riscaldamento: 2 Sfide a tempo',d:'Velocità e riconoscimento immediato.',act:'train-rush'},
      {k:'int',of:80,n:'Intensivo: 80 puzzle',d:'Meglio in due blocchi da 40 con una pausa.',act:'int-start'},
      {k:'streak',of:1,n:'Sopravvivenza: 1 serie',d:'Senza tempo, un errore e finisce: calcola tutto.',act:'streak-start'},
      {k:'threat',of:10,n:'Controllo minacce: 10 posizioni',d:'L’abitudine che toglie più errori sotto i 1500.',act:'train-skill:threat'},
      {k:'conv',of:2,n:'Converti il vantaggio: 2 posizioni',d:'Il punto vinto va portato a casa.',act:'train-skill:convert'}]};
function progCard(s){ const len=s.progLen||30, steps=PROGRAMS[len], d=dayProg(s), done=steps.filter(x=>(d[x.k]||0)>=x.of).length, next=steps.find(x=>(d[x.k]||0)<x.of);
  return `<section class="progcard"><div class="ph"><span class="kick">Programma di oggi · ${len} minuti</span><span class="pc">${done}/${steps.length}</span></div>
    ${steps.map((x,i)=>{ const v=Math.min(d[x.k]||0,x.of), ok=v>=x.of, cur=x===next; return `<button type="button" class="pstep${ok?' done':''}${cur?' cur':''}" data-act="${x.act}"><i>${ok?'✓':i+1}</i><span><b>${esc(x.n)}</b>${cur?`<small>${esc(x.d)}</small>`:''}</span><em>${v}/${x.of}</em></button>`; }).join('')}
    ${!next?'<div class="note2">Programma completato. Domani si ricomincia: la costanza è ciò che fa crescere.</div>':''}
    <div class="goalpick"><span>Tempo al giorno</span>${[30,60].map(n=>`<button type="button" data-act="prog-len:${n}" aria-pressed="${len===n}">${n} min</button>`).join('')}</div></section>`; }
/* ===== Allenamento intensivo: puzzle continui su tutti i temi ===== */
let INT=null; const INT_ADV=700;
function intToday(s){ return (s.intDay||{})[dayKey(Date.now())]||{n:0,ok:0}; }
async function startIntense(streak){
  await tacticPool(); SESS=null; PG={...PG, intDone:null};
  INT={n:0, ok:0, run:0, best:0, xp:0, t:streak?Math.max(500, tacMu()-350):Math.max(450, tacMu()-100), t0:null, start:Date.now(), retry:[], last:null, themes:{}, goalHit:false, streak:!!streak, over:false};
  INT.t0=INT.t; return intenseNext();
}
async function intenseNext(){
  if(!INT) return startIntense();
  if(INT.over) return endIntense();
  const P_=await tacticPool(), s=tstats(), now=Date.now();
  if(INT.streak){ const topics=Object.keys(P_.by).filter(t=>P_.by[t].length>=3), tp=intPickTopic([], topics, INT.last); INT.last=tp;
    const it=await pickTac(tp, INT.t); if(!it) return toast('Nessun esercizio disponibile'); return tacItem(it, {intense:true, noHints:true, intWhy:'streak', intItem:it, intTries:0}); }
  const r=intTakeRetry(INT.retry, INT.n); INT.retry=r.queue;
  if(r.item) return tacItem(r.item.it, {intense:true, noHints:true, intWhy:'retry', intItem:r.item.it, intTries:r.item.tries});
  if(INT.n%6===5){ const due=Object.values(s.cards||{}).filter(c=>c.id.startsWith('A')&&c.reps>0&&c.due<=now).sort((a,b)=>a.due-b.due)[0], it=due&&P_.byId.get(due.id);
    if(it) return tacItem(it, {intense:true, noHints:true, intWhy:'review', intItem:it, intTries:0}); }
  const topics=Object.keys(P_.by).filter(t=>P_.by[t].length>=3), wk=weakTopics(s.tstat||{}, topics).map(x=>x.t);
  const tp=intPickTopic(wk, topics, INT.last); INT.last=tp;
  const it=await pickTac(tp, INT.t); if(!it) return toast('Nessun esercizio disponibile');
  tacItem(it, {intense:true, noHints:true, intWhy:'new', intItem:it, intTries:0});
}
function intRecord(ok){
  if(!INT||T.intDone) return; T.intDone=true;
  const ms=T.recMs||null, s=tstats(), dk=dayKey(Date.now()), tp=(T.p.topics||[])[0];
  INT.n++; INT.xp+=T.xpGain||0;
  if(INT.streak){ if(ok){ INT.ok++; INT.run++; INT.best=INT.run; INT.t=Math.min(2600, INT.t+45); } else { INT.over=true; s.streakBest=Math.max(s.streakBest||0, INT.best); }
    if(tp){ const x=INT.themes[tp]||{n:0,ok:0}; INT.themes[tp]={n:x.n+1, ok:x.ok+(ok?1:0)}; }
    if(!ok){ saveStats(s); bumpDay('streak'); } return; }
  INT.t=intStep(INT.t, ok, ms);
  if(ok){ INT.ok++; INT.run++; INT.best=Math.max(INT.best, INT.run); }
  else { INT.run=0; INT.retry=intRetry(INT.retry, T.intItem, INT.n, T.intTries||0); }
  if(tp){ const x=INT.themes[tp]||{n:0,ok:0}; INT.themes[tp]={n:x.n+1, ok:x.ok+(ok?1:0)}; }
  const d=(s.intDay||{})[dk]||{n:0,ok:0};
  s.intDay=Object.fromEntries(Object.entries({...(s.intDay||{}), [dk]:{n:d.n+1, ok:d.ok+(ok?1:0)}}).slice(-120));
  s.intBest=Math.max(s.intBest||0, INT.best); s.intTotal=(s.intTotal||0)+1; saveStats(s);
  if(!INT.goalHit && d.n+1>=(s.intGoal||100)){ INT.goalHit=true; setTimeout(()=>toast(`Obiettivo di oggi raggiunto: ${d.n+1} puzzle. Continua finché sei lucido.`),300); }
}
function endIntense(){
  if(!INT) return navTo('tactics');
  const I=INT; INT=null; flushPending();
  const bad=Object.entries(I.themes).filter(([,x])=>x.ok<x.n).sort((a,b)=>(a[1].ok/a[1].n)-(b[1].ok/b[1].n)).slice(0,3).map(([t,x])=>`${(TACTIC_NAMES[t]||t).toLowerCase()} ${x.ok}/${x.n}`);
  if(I.streak){ const s=tstats(); if(!I.over&&I.n){ s.streakBest=Math.max(s.streakBest||0, I.best); saveStats(s); bumpDay('streak'); }
    PG={...PG, intDone:null, streakDone:{n:I.best, t:I.t, rec:tstats().streakBest||0, newRec:I.best>0&&I.best>=(tstats().streakBest||0)}}; return navTo('tactics'); }
  PG={...PG, intDone:{n:I.n, ok:I.ok, best:I.best, xp:I.xp, min:Math.max(1,Math.round((Date.now()-I.start)/60000)), t0:I.t0, t1:I.t, bad}};
  return navTo('tactics');
}
function intStrip(){ const acc=INT.n?Math.round(INT.ok/INT.n*100):null, s=tstats(), td=intToday(s), g=s.intGoal||100;
  if(INT.streak) return `<div class="intstrip"><span>Sopravvivenza</span><span>serie <b>${INT.run}</b></span><span>record <b>${s.streakBest||0}</b></span><span>diff <b>${INT.t}</b></span><span class="ig"></span><button type="button" data-act="int-end">Fine</button></div>`+(INT.over?'<div class="intnote">Errore: la serie è finita. Guarda la soluzione, poi Avanti.</div>':'');
  return `<div class="intstrip"><span><b>${INT.n}</b> fatti</span><span><b>${acc==null?'–':acc+'%'}</b></span><span>serie <b>${INT.run}</b></span><span>diff <b>${INT.t}</b></span><span class="ig" title="oggi ${td.n}/${g}"><i style="width:${Math.min(100,Math.round(td.n/g*100))}%"></i></span><button type="button" data-act="int-end">Fine</button></div>`
    +(T.intWhy==='retry'?'<div class="intnote">L’hai sbagliato poco fa: ora trovalo.</div>':T.intWhy==='review'?'<div class="intnote">Ripasso: l’avevi sbagliato nei giorni scorsi.</div>':''); }
function intCard(s){ const td=intToday(s), g=s.intGoal||100, I=INT;
  const sum=PG.intDone, sd=PG.streakDone;
  return `<section class="intcard">
    <div class="ih"><div><span class="kick">Allenamento intensivo</span><b>Puzzle continui su tutti i temi</b></div>${ring(td.n, g, `${td.n}`)}</div>
    <p>Difficoltà che si adatta per farti risolvere circa l’85%, gli errori che tornano dopo 3 puzzle, i temi deboli più spesso, avanti automatico. Niente aiuti: calcola fino in fondo prima di muovere.</p>
    ${sum?`<div class="note2"><b>Serie finita:</b> ${sum.n} puzzle in ${sum.min} min, ${sum.n?Math.round(sum.ok/sum.n*100):0}% giusti, ${sum.best} di fila, difficoltà da ${sum.t0} a ${sum.t1}${sum.xp?`, +${sum.xp} punti`:''}.${sum.bad.length?` Da curare: ${esc(sum.bad.join(', '))}.`:''}</div>`:''}
    ${sd?`<div class="note2"><b>Sopravvivenza finita:</b> ${sd.n} puzzle di fila, fino a difficoltà ${sd.t}. ${sd.newRec&&sd.n?'Nuovo record!':`Record: ${sd.rec}.`}</div>`:''}
    ${I?`<div class="act"><button class="btn2 big" type="button" data-act="int-go">Continua · ${I.n} fatti</button><button class="btn2 alt" type="button" data-act="int-end">Termina</button></div>`
       :`<div class="act"><button class="btn2 big" type="button" data-act="int-start">Inizia l’intensivo</button><button class="btn2 alt" type="button" data-act="streak-start">Sopravvivenza<small class="bsub">record ${s.streakBest||0}</small></button></div>`}
    <div class="goalpick"><span>Obiettivo al giorno</span>${[50,100,200].map(n=>`<button type="button" data-act="int-goal:${n}" aria-pressed="${g===n}">${n}</button>`).join('')}<em>record ${s.intBest||0} di fila</em></div>
  </section>`; }
async function startTacTopic(topic){ const it=await pickTac(topic, tacMu()-150); if(!it) return toast('Nessun esercizio su questo tema'); tacItem(it, {tacLoop:topic}); }
async function startTacSession(min){
  flushPending(); stopTrain(); const P_=await tacticPool(), s=tstats(), now=Date.now();
  const due=Object.values(s.cards||{}).filter(c=>c.reps>0&&c.due<=now&&!c.id.startsWith('R:')).sort((a,b)=>retrievability(a,now)-retrievability(b,now));
  const plan=tacticPlan({minutes:min, due:due.length, topics:Object.keys(P_.by).filter(t=>P_.by[t].length>=3), tstat:s.tstat||{}, mu:tacMu()});
  let k=0; for(const it of plan) if(it.type==='review'){ it.cardId=due[k++]?.id; it.min=1.2; } else it.min=it.type==='line'?3:1.4;
  SESS={plan, i:0, results:[], len:min>=25?'media':'breve', at:now, before:JSON.parse(JSON.stringify(s.model||{})), tac:true};
  nextSessionItem();
}
/* Metodo Woodpecker: stesso set, cicli sempre più veloci */
async function startWP(size){
  const P_=await tacticPool(), set=woodpeckerSet(P_.all, size, tacMu());
  if(set.length<Math.min(size,20)) return toast('Esercizi insufficienti per un set');
  const s=tstats(); s.wp={created:Date.now(), size:set.length, set:set.map(x=>x.id), items:Object.fromEntries(set.map(x=>[x.id,{fen:x.fen,moves:x.moves,accept:x.accept,d:x.d,topics:x.topics,kind:x.kind}])), cycles:[], cur:{k:1, i:0, res:[], start:Date.now()}};
  saveStats(s); wpNext();
}
function wpNext(){
  const s=tstats(), w=s.wp; if(!w) return navTo('tactics');
  const id=w.set[w.cur.i], it=w.items[id]; if(!it) return navTo('tactics');
  tacItem({id, ...it}, {wp:true, noHints:true});
}
function wpAdvance(){
  const s=tstats(), w=s.wp, ok=!T.failed&&!T.usedHelp, ms=T.recMs||(T.t0?Math.round(performance.now()-T.t0):0);
  w.cur.res.push({id:w.set[w.cur.i], ok, ms}); w.cur.i++;
  { const dk=dayKey(Date.now()); s.wpDay={...(s.wpDay||{}), [dk]:((s.wpDay||{})[dk]||0)+1}; saveStats(s); }
  if(w.cur.i>=w.set.length){ const prev=w.cycles[w.cycles.length-1]; const sum=cycleSummary(w.cur.res, prev);
    w.cycles.push({k:w.cur.k, n:sum.n, ok:sum.ok, acc:sum.acc, ms:sum.ms, avg:sum.avg, start:w.cur.start, end:Date.now(), advice:sum.advice, speedup:sum.speedup});
    w.cur={k:w.cur.k+1, i:0, res:[], start:Date.now()}; saveStats(s); soundTone([523,659,784,1047]);
    PG={...PG, wpDone:true}; return navTo('tactics'); }
  saveStats(s); wpNext();
}
function topicOf(p){ return (p?.topics||[]).find(t=>TACTIC_THEORY[t]); }
function theoryCard(t, first){ const th=TACTIC_THEORY[t]; if(!th) return ''; return `<div class="theory"><b>${first?'Nuovo tema':'Ricorda'} · ${esc(TACTIC_NAMES[t]||t)}:</b> ${esc(th[0])} <i>${esc(th[1])}</i></div>`; }
function starsHTML(n){ return `<span class="stars" aria-label="${n} stelle su 3">${[0,1,2].map(i=>`<i class="${i<n?'on':''}">★</i>`).join('')}</span>`; }
function xpChip(){ return T?.xpGain&&!T.usedHelp?`<span class="xpchip">+${T.xpGain} punti</span>`:''; }
function tacticsHTML(){
  const s=tstats(), now=Date.now(), e=estimate(s.model?.tactics, now), st=s.model?.tactics;
  const tl=(s.mlog||[]).filter(x=>x.t>=now-7*864e5), acc7=tl.length?Math.round(tl.filter(x=>x.ok).length/tl.length*100):null;
  const P_=TPOOL; if(!P_){ tacticPool().then(()=>{ if(view==='tactics') renderPanel(); }); return '<div class="pg"><div class="pg-h"><h1>Tattica</h1><p>Carico gli esercizi…</p></div></div>'; }
  const topics=Object.keys(P_.by).filter(t=>P_.by[t].length>=3), wk=weakTopics(s.tstat||{}, topics);
  const dueN=Object.values(s.cards||{}).filter(c=>c.reps>0&&c.due<=now&&!c.id.startsWith('R:')).length;
  const w=s.wp, last=w?.cycles?.[w.cycles.length-1];
  const fmtS=ms=>ms>=60000?`${Math.floor(ms/60000)} min ${Math.round(ms%60000/1000)} s`:`${Math.round(ms/1000)} s`;
  const ge=gameErrors().val.filter(x=>x.kind!=='gthreat'&&['tattico','calcolo','minaccia'].includes(x.cause));
  const wpCard = !w?.set?.length
    ? `<p>Scegli un set di esercizi alla tua difficoltà e risolvilo tutto, più volte. Ogni ciclo deve essere più veloce del precedente, finché gli schemi diventano automatici (metodo di Smith e Tikkanen).</p><div class="lenpick">${[30,60,100].map(n=>`<button type="button" data-act="wp-new:${n}" class="${n===60?'':'alt'}">${n}<small>esercizi</small></button>`).join('')}</div>`
    : `<p>Ciclo <b>${w.cur.k}</b> · ${w.cur.i}/${w.set.length} risolti${w.cur.res.length?` · ${Math.round(w.cur.res.filter(r=>r.ok).length/w.cur.res.length*100)}% giusti finora`:''}.</p>
      ${w.cycles.length?`<div class="list2">${w.cycles.slice(-4).map(c=>`<div class="lrow"><span><b>Ciclo ${c.k}: ${Math.round(c.acc*100)}% giusti</b><small>${fmtS(c.avg)} a esercizio${c.speedup?` · ${c.speedup>=1?Math.round((c.speedup-1)*100)+'% più veloce':Math.round((1-c.speedup)*100)+'% più lento'} del ciclo prima`:''}</small></span></div>`).join('')}</div>`:''}
      ${last?.advice==='harder'?'<div class="note2">Ultimo ciclo quasi perfetto e più veloce: questo set è assimilato. Crea un set nuovo, più difficile.</div>':last?.advice==='repeat-slow'?'<div class="warn2">Sotto il 70%: ripeti il ciclo con calma, calcolando ogni esercizio fino in fondo prima di muovere.</div>':''}
      <div class="act"><button class="btn2" type="button" data-act="wp-go">${w.cur.i?'Continua il ciclo':'Inizia il ciclo '+w.cur.k}</button><button class="btn2 alt" type="button" data-act="wp-reset">Nuovo set</button></div>`;
  return `<div class="pg"><div class="pg-h"><h1>Tattica</h1><p>Molti esercizi alla difficoltà giusta, gli sbagliati che tornano, i temi deboli per primi.</p><small style="color:var(--fg-3)">${P_.all.length} esercizi: puzzle reali giocati su Lichess (database pubblico, licenza CC0) e posizioni controllate con Stockfish 19: in ognuno c’è un colpo vero da trovare, che le altre mosse non valgono.</small></div>
    ${intCard(s)}
    ${PG.wpDone&&last?`<div class="note2"><b>Ciclo ${last.k} completato:</b> ${last.ok}/${last.n} giusti, ${fmtS(last.avg)} a esercizio.</div>`:''}
    <div class="kpis"><div><b>${st?.n?e.mu:'–'}</b><span>Livello tattico${st?.n?` (±${2*e.rd})`:''}</span><em>stima interna, non un rating ufficiale</em></div><div><b>${acc7==null?'–':acc7+'%'}</b><span>Riuscita 7 giorni</span><em>${tl.length} esercizi</em></div><div><b>${dueN}</b><span>Da ripassare</span><em>sbagliati o a fatica</em></div></div>
    <section class="cardx"><h2>Tattica di oggi</h2><p>Prima i ripassi, poi molti esercizi sui tuoi temi più deboli${wk[0]?` (ora: ${wk.slice(0,3).map(x=>(TACTIC_NAMES[x.t]||x.t).toLowerCase()).join(', ')})`:''}, qualche esercizio sopra il livello e una combinazione da calcolare a scacchiera ferma.</p>
      <div class="lenpick"><button type="button" data-act="tac-sess:15">Breve<small>15 minuti</small></button><button type="button" class="alt" data-act="tac-sess:30">Intensa<small>30 minuti</small></button><button type="button" class="alt" data-act="tac-sess:45">Lunga<small>45 minuti</small></button></div></section>
    <section class="cardx"><h2>Metodo Woodpecker</h2>${wpCard}</section>
    <section class="cardx"><h2>Temi</h2><small style="color:var(--fg-3)">Dal più debole. Stelle: 1 = 60% giusti, 2 = 75% su 18 prove, 3 = 85% su 30 prove in meno di 30 s.</small>
      <div class="list2">${wk.map((x,ix)=>{ const t=s.tstat?.[x.t]; const pc=t?.n?Math.round(t.ok/t.n*100):null; const row=`<button type="button" class="lrow" data-act="tac-topic:${x.t}"><span><b>${esc(TACTIC_NAMES[x.t]||x.t)} ${starsHTML(stars(t))}</b><small class="idea">${esc(TACTIC_THEORY[x.t]?.[0]||'')}</small><small>${t?.n?`${pc}% giusti su ${t.n}${t.ms?` · ${Math.round(t.ms/1000)} s`:''}`:'mai provato'} · ${P_.by[x.t].length} esercizi</small></span><span class="go">›</span></button>`; return ix===6?`<details class="more"><summary>Tutti i temi (${wk.length})</summary><div class="list2">${row}`:ix===wk.length-1&&ix>=6?row+'</div></details>':row; }).join('')}</div></section>
    <section class="cardx"><h2>Velocità e calcolo</h2><div class="list2">
      <button type="button" class="lrow" data-act="train-rush"><span><b>Sfida a tempo</b><small>3 minuti, 3 vite, sempre più difficile, su tutti i puzzle verificati. Record: ${s.rushBest||0}</small></span><span class="go">›</span></button>
      <button type="button" class="lrow" data-act="train-skill:line"><span><b>Calcola fino in fondo</b><small>Tutta la combinazione sul diagramma fermo, poi Stockfish la controlla</small></span><span class="go">›</span></button>
      <button type="button" class="lrow" data-act="train-skill:calc"><span><b>Calcolo a mente</b><small>Leggi la variante, i pezzi spariscono, trova il colpo</small></span><span class="go">›</span></button>
      <button type="button" class="lrow" data-act="train-skill:threat"><span><b>Cosa minaccia?</b><small>Trova la minaccia avversaria, poi difenditi</small></span><span class="go">›</span></button></div></section>
    <section class="cardx"><h2>Dalle tue partite</h2><p>${ge.length?`${ge.length} errori tattici, di calcolo o minacce non viste nelle tue partite: ognuno è un esercizio.`:'Analizza le tue partite: gli errori tattici diventano esercizi qui.'}</p>${ge.length?'<div class="act"><button class="btn2 alt" type="button" data-act="train-mistakes">Rigioca i tuoi errori</button></div>':''}</section></div>`;
}
/* ===== Pagine della piattaforma ===== */
const ICBG={tattica:'#3a2a4d',strategia:'#1d4f4c',aperture:'#4a3b28',calcolo:'#24394d'};
function renderPage(body){
  try{
    if(view==='home') body.innerHTML=homeHTML();
    else if(view==='games') body.innerHTML=gamesHTML();
    else if(view==='progressp') body.innerHTML=progressPageHTML();
    else if(view==='tactics') body.innerHTML=tacticsHTML();
    else if(view==='maestro') body.innerHTML=maestroHTML();
    else if(view==='rep') body.innerHTML=repHTML();
  }catch(e){ console.error(e); body.innerHTML=`<div class="pg"><div class="warn2">Questa pagina non si è caricata (${esc(String(e.message||e))}). I tuoi dati non sono stati toccati.</div><button class="btn2" type="button" data-nav-go="home">Torna alla Home</button></div>`; }
}
function ring(v, max, label){ const f=Math.max(0,Math.min(1,v/max)); return `<div class="ring"><svg viewBox="0 0 56 56"><circle cx="28" cy="28" r="23" fill="none" stroke="#3a3835" stroke-width="7"/><circle cx="28" cy="28" r="23" fill="none" stroke="${f>=1?'#a3d160':'#81b64c'}" stroke-width="7" stroke-linecap="round" stroke-dasharray="${(f*144.5).toFixed(1)} 200" transform="rotate(-90 28 28)"/></svg><b>${label}</b></div>`; }
function skillBars(s, keys){ const now=Date.now(), tg=beltTargets(BELTS[beltIndex(s)].id), pc=v=>Math.max(0,Math.min(100,(v-200)/1600*100));
  return keys.map(k=>{ const st=s.model?.[k], e=estimate(st,now), n=st?.n||0;
    return `<div class="skbar"><span>${SKILL_NAME[k]}</span><span style="color:var(--fg-3)">${n?`${e.mu} <small>±${2*e.rd}</small>`:'da misurare'}</span><div class="range"><i style="left:${pc(e.lo)}%;width:${Math.max(2,pc(e.hi)-pc(e.lo))}%"></i><s style="left:${pc(tg[k]??1000)}%"></s>${n?`<u style="left:${pc(e.mu)}%"></u>`:''}</div></div>`; }).join(''); }
function homeHTML(){
  const s=tstats(), now=Date.now(), today=todayCount(s,now), st=streak(s,now), belt=BELTS[beltIndex(s)];
  let plan=[]; try{ plan=sessionPlan(s.sessLen||'media'); }catch(e){ console.warn(e); }
  const tg=beltTargets(belt.id);
  const weakest=Object.keys(SKILL_NAME).map(k=>({k, p:needScore(s.model?.[k], tg[k]??1000, now)})).sort((a,b)=>b.p-a.p).slice(0,4).map(x=>x.k);
  const ge=gameErrors().val.filter(e=>e.kind!=='gthreat'), causes={}; for(const e of ge) causes[e.cause]=(causes[e.cause]||0)+1;
  const topC=Object.entries(causes).sort((a,b)=>b[1]-a[1])[0];
  const rd=repDue(s), wp=s.wp;
  const tn=s.tourney&&daysBetween(iso(now),s.tourney.date)>=0?daysBetween(iso(now),s.tourney.date):null;
  const why=plan.filter(x=>x.why).slice(0,3);
  const dk=dayKey(now), lv=levelOf(s.xp||0), xpT=(s.xpDay||{})[dk]||0;
  const dueN=Object.values(s.cards||{}).filter(c=>c.reps>0&&c.due<=now&&!c.id.startsWith('R:')).length;
  const iG=s.intGoal||100, iT=intToday(s);
  const ms_=missions({today, goal:DAILY_GOAL, tacToday:s.tacDay===dk, due:dueN, wpToday:(s.wpDay||{})[dk]||0, intGoal:iG, intToday:iT.n});
  const mAct={int:INT?'int-go':'int-start', goal:`train-sess:${s.sessLen||'media'}`, tac:'tac-sess:15', rev:'tac-sess:15', wp:wp?.set?.length?'wp-go':'wp-new:30'};
  const mDone=ms_.filter(m=>m.done).length;
  return `<div class="pg">
    <section class="hero">
      <div class="lvrow"><div class="lvbadge"><small>liv.</small>${lv.lv}</div><div class="lvinfo"><b>${esc(belt.n)}${st?` <span class="streak">${st} ${st===1?'giorno':'giorni'} di fila</span>`:''}</b><div class="xpbar"><i style="width:${Math.round(lv.into/lv.need*100)}%"></i></div><small>${lv.into}/${lv.need} punti al livello ${lv.lv+1}${xpT?` · oggi +${xpT}`:''}</small></div>${ring(today, DAILY_GOAL, `${Math.min(today,DAILY_GOAL)}/${DAILY_GOAL}`)}</div>
      <button type="button" class="cta" data-act="${INT?'int-go':'int-start'}"><span><b>${INT?'Continua l’intensivo':'Allenamento intensivo'}</b><small>${INT?`${INT.n} puzzle in questa serie`:`Puzzle continui su tutti i temi · oggi ${iT.n}/${iG}`}</small></span><span class="go">›</span></button>
      ${progCard(s)}
    </section>
    <section class="cardx"><h2>Sessione guidata <small class="h2s">tattica, calcolo, finali, aperture</small></h2>
      <div class="lenpick">${Object.entries(LENGTHS).map(([k,v])=>`<button type="button" data-act="train-sess:${k}" class="${(s.sessLen||'media')===k?'':'alt'}">${v.n}<small>${v.min} minuti</small></button>`).join('')}</div></section>
    <div class="grid2">
      <button type="button" class="tile" data-nav-go="maestro"><span class="kick">Il mio maestro</span><b>${ge.length?`${ge.length} errori spiegati dalle tue partite`:'Analizza una tua partita'}</b><small>${topC?`Causa più frequente: ${CAUSE_NAMES[topC[0]].toLowerCase()} (${topC[1]}).`:'Ogni errore diventa una spiegazione, una lezione ed esercizi.'}</small></button>
      <button type="button" class="tile" data-nav-go="progress"><span class="kick">Progressi</span><b>${weakest[0]?`Da curare: ${esc(SKILL_NAME[weakest[0]].toLowerCase())}`:'Le tue competenze'}</b><small>Stime con incertezza, temi tattici, settimana.</small></button>
      <button type="button" class="tile" data-act="rep-drill"><span class="kick">Repertorio</span><b>${rd.due?`${rd.due} posizioni da ripassare`:rd.fresh?`${rd.fresh} posizioni nuove`:'Repertorio in ordine'}</b><small>${esc(rd.names)}</small></button>
      ${tn!=null?`<button type="button" class="tile" data-act="train-tourney"><span class="kick">Torneo</span><b>${tn===0?'Oggi si gioca!':`Tra ${tn} giorni`}</b><small>Apri il programma di oggi.</small></button>`:`<button type="button" class="tile" data-act="games-classic"><span class="kick">Partita lenta</span><b>Simulatore 60+30 / 90+30</b><small>Senza aiuti, con i tempi di ogni mossa da studiare dopo.</small></button>`}
    </div></div>`;
}
function gamesHTML(){
  const lib=store.get('games')||[];
  return `<div class="pg"><div class="pg-h"><h1>Partite</h1><p>Gioca, importa e rivedi. Ogni partita analizzata alimenta Il mio maestro e l’allenamento.</p></div>
    <div class="grid2">
      <button type="button" class="tile" data-act="games-classic"><span class="kick">Simulatore</span><b>Partita a cadenza classica</b><small>60+30 o 90+30 contro Stockfish, senza suggerimenti né controllo di sicurezza. Alla fine: analisi e studio dei tempi.</small></button>
      <button type="button" class="tile" data-act="games-play"><span class="kick">Gioca</span><b>Contro Stockfish 19</b><small>Scegli forza e tempo, con il controllo di sicurezza se vuoi.</small></button>
      <button type="button" class="tile" data-act="games-import"><span class="kick">PGN</span><b>Importa e analizza</b><small>Incolla la partita da chess.com, lichess o un file .pgn.</small></button>
      ${R?`<button type="button" class="tile" data-act="games-review"><span class="kick">Revisione</span><b>${R.meta?.demo?'Partita d’esempio: Morphy 1858':'Riprendi l’ultima revisione'}</b><small>${esc((R.headers?.White||'Bianco')+' – '+(R.headers?.Black||'Nero'))}</small></button>`:''}
      <button type="button" class="tile" data-act="enter-start"><span class="kick">Circolo</span><b>Inserisci una partita giocata</b><small>Muovi i pezzi seguendo il formulario.</small></button>
    </div>
    <div class="cardx"><h2>Storico</h2>${lib.length?`<div class="list2">${lib.slice(0,30).map((g,k)=>`<button type="button" class="lrow" data-act="games-open:${k}"><span><b>${esc(g.label||'Partita')}</b><small>${g.when?new Date(g.when).toLocaleDateString('it-IT'):''}</small></span><span class="go">›</span></button>`).join('')}</div>`:'<p>Nessuna partita analizzata. Le partite che analizzi compaiono qui.</p>'}</div></div>`;
}
function progressPageHTML(){
  const s=tstats(), now=Date.now(), belt=BELTS[beltIndex(s)];
  const r=weeklyReport(s, now, gameMotifLog(), beltTargets(belt.id));
  const d=(a,b,f=x=>x)=>b==null||a==null?'':` <em>${a>=b?'▲':'▼'} ${f(Math.abs(a-b))} rispetto alla settimana scorsa</em>`;
  const pctx=v=>v==null?'–':Math.round(v*100)+'%';
  return `<div class="pg"><div class="pg-h"><span class="kick">Settimana dal ${new Date(r.weekStart).toLocaleDateString('it-IT',{day:'numeric',month:'long'})}</span><h1>Rapporto settimanale</h1><p>Numeri presi dai tuoi esercizi e dalle tue partite. I livelli sono stime interne con incertezza, distinte da qualsiasi rating ufficiale.</p></div>
    <div class="kpis"><div><b>${r.minutes>=60?(r.minutes/60).toFixed(1).replace('.',',')+' h':r.minutes+' min'}</b><span>Allenamento</span>${d(r.minutes,r.minutesPrev,x=>x+' min')}</div><div><b>${r.exercises}</b><span>Esercizi</span>${d(r.exercises,r.exercisesPrev)}</div><div><b>${pctx(r.success)}</b><span>Riuscita sui motivi${r.attempts?` (${r.attempts})`:''}</span>${r.success!=null&&r.successPrev!=null?d(Math.round(r.success*100),Math.round(r.successPrev*100),x=>x+' punti'):''}</div></div>
    <section class="cardx"><h2>Le sei domande</h2>
      <div class="qa"><b>Quali sono i miei punti deboli?</b><span>${esc(r.answers.weak)}</span></div>
      <div class="qa"><b>Quali errori sto ripetendo?</b><span>${esc(r.answers.repeating)}</span></div>
      <div class="qa"><b>Quali capacità sono migliorate?</b><span>${esc(r.answers.improved)}</span></div>
      <div class="qa"><b>Quali argomenti devo studiare?</b><span>${esc(r.answers.study)}</span></div>
      <div class="qa"><b>Quali esercizi sono più utili per me?</b><span>${esc(r.answers.exercises)}</span></div>
      <div class="qa"><b>Come organizzo la prossima settimana?</b><span>${esc(r.answers.organize)}</span></div></section>
    <section class="cardx"><h2>Piano della prossima settimana</h2><div class="list2">${r.plan.map(x=>`<div class="lrow"><span><b>${x.day}</b><small>${esc(x.what)}</small></span></div>`).join('')}</div></section>
    <section class="cardx"><h2>Questa settimana</h2><p>${r.openings?`Posizioni di repertorio allenate: ${r.openings}.`:'Repertorio non allenato.'} ${r.acquired.length?`Competenze acquisite e verificate: ${r.acquired.join(', ').toLowerCase()}.`:''}</p></section>
    ${progressHTML(s).replace('<div class="section">','<div class="section" style="padding:0">')}
  </div>`;
}
/* ===== Esercizi verificati (learn.json): usati dalla sezione Tattica ===== */
let LEARN=null;
async function loadLearn(){ if(LEARN) return LEARN; try{ const r=await fetch('learn.json'); LEARN=r.ok?await r.json():{}; }catch{ LEARN={}; } return LEARN; }
loadLearn();
/* ---- Struttura pedonale: domande con risposta calcolata ---- */
const STRUCT_Q={
  isolated:{multi:true, q:c=>`Tocca tutti i pedoni isolati del ${c}`, why:'nessun pedone dello stesso colore sulle colonne vicine'},
  doubled:{multi:true, q:c=>`Tocca tutti i pedoni doppiati del ${c}`, why:'due o più pedoni dello stesso colore sulla stessa colonna'},
  backward:{multi:true, q:c=>`Tocca il pedone arretrato del ${c}`, why:'non può essere difeso da pedoni e la casa davanti è controllata da un pedone avversario'},
  passed:{multi:true, q:c=>`Tocca i pedoni passati del ${c}`, why:'nessun pedone avversario davanti, né sulla sua colonna né su quelle vicine'},
  outpost:{multi:false, q:c=>`Tocca una casa che è un avamposto per il ${c}`, why:'casa nella metà avversaria, difesa da un tuo pedone, che nessun pedone avversario potrà più attaccare'},
  worst:{multi:false, q:c=>`Tocca il pezzo peggiore del ${c} (cavallo, alfiere o torre)`, why:'è il pezzo con meno mosse disponibili'},
  files:{files:true, q:c=>`Quali colonne sono aperte o semiaperte per il ${c}?`, why:'aperta: senza pedoni; semiaperta: senza pedoni tuoi'},
  majority:{choice:['donna','re','nessuna'], q:()=>'Dove ha la maggioranza di pedoni il Bianco?', why:'si contano i pedoni sulle colonne a–d (lato di donna) ed e–h (lato di re)'},
};
function startStruct(it, extra={}){
  flushPending(); const Q=STRUCT_Q[it.struct];
  T={mode:'puzzle', task:'struct', q:it, Q, p:{fen:it.fen, moves:[], setup:false, id:it.id}, c:new Chess(it.fen), marks:new Set(), state:Q.choice||Q.files?'choice':'tap', ...extra};
  flipped=it.color==='b'&&it.struct!=='majority'; enterTrain('puzzle');
}
function structCheck(show){
  if(T?.task!=='struct') return; const it=T.q, Q=T.Q;
  let ok;
  if(Q.choice) ok = T.given===it.answer;
  else if(Q.files) ok = [...T.marks].sort().join()===it.answer.join();
  else if(Q.multi) ok = [...T.marks].sort().join()===[...it.answer].sort().join();
  else ok = T.marks.size===1 && it.answer.includes([...T.marks][0]);
  T.state='solved'; T.failed=!show&&!ok; T.structOk=ok;
  if(!Q.choice&&!Q.files){ T.vmark={}; for(const sq of it.answer) T.vmark[sq]='rgba(129,182,76,.85)'; for(const sq of T.marks) if(!it.answer.includes(sq)) T.vmark[sq]='rgba(224,80,60,.8)'; }
  if(!show) recordResult(ok);
  renderBoard(false); renderPanel();
}
/* ---- Scacchiera mentale ---- */
async function startMental(extra={}){
  flushPending(); const s=tstats(), lvl=s.mentalLvl||0, L_=MENTAL_LEVELS[lvl];
  const pool=(await loadCalcs()).map(x=>x.show).concat((await loadLines()).map(x=>x.fen));
  const base=pool[Math.floor(Math.random()*pool.length)];
  const kind=Math.random()<0.5?'attackers':'words';
  if(kind==='attackers'){ const q=attackersQuestion(base); if(!q) return startMental(extra);
    T={mode:'puzzle', task:'mental', mk:'attackers', q, lvl, p:{fen:base, moves:[], setup:false}, c:new Chess(base), marks:new Set(), state:'memo', ...extra};
    flipped=false; enterTrain('puzzle'); const myT=T; T.memoEnd=performance.now()+L_.memo; clearInterval(memoTimer);
    memoTimer=setInterval(()=>{ if(T!==myT){ clearInterval(memoTimer); return; } const left=T.memoEnd-performance.now(); const el=$('memo-t'); if(el) el.textContent=Math.ceil(Math.max(0,left)/1000)+' s'; if(left<=0){ clearInterval(memoTimer); T.blindHidden=true; T.state='tap'; T.t0=performance.now(); renderBoard(false); renderPanel(); } },100);
    return; }
  const mini=miniPosition(base, L_.pieces); if(!mini) return startMental(extra);
  const chk=checksQuestion(mini), aq=attackersQuestion(mini), useAtt=aq&&Math.random()<0.5;
  T={mode:'puzzle', task:'mental', mk:useAtt?'wattackers':'checks', q:useAtt?aq:chk, lvl, text:describePos(mini), p:{fen:mini, moves:[], setup:false}, c:new Chess(mini), marks:new Set(), blindHidden:true, state:useAtt?'tap':'choice', ...extra};
  flipped=false; enterTrain('puzzle');
}
function mentalCheck(ans){
  if(T?.task!=='mental'||T.state==='solved') return; let ok;
  if(T.mk==='checks') ok = (ans==='si')===T.q.yes; else ok = [...T.marks].sort().join()===T.q.answer.join();
  T.state='solved'; T.failed=!ok; T.given=ans; T.blindHidden=false;
  if(T.mk!=='checks'){ T.vmark={}; for(const sq of T.q.answer) T.vmark[sq]='rgba(129,182,76,.85)'; for(const sq of T.marks) if(!T.q.answer.includes(sq)) T.vmark[sq]='rgba(224,80,60,.8)'; T.vmark[T.q.sq]='rgba(92,139,176,.85)'; }
  const s=tstats(); s.mentalLvl=nextMental(s.mentalLvl||0, ok); saveStats(s); recordResult(ok); renderBoard(false); renderPanel();
}
/* ---- Progressi: le cinque domande dell'allenatore ---- */
function progressHTML(s){
  const now=Date.now(), belt=BELTS[beltIndex(s)], tg=beltTargets(belt.id), cards=s.cards||{};
  const STAT_CLS={'acquisita':'acq','da verificare':'ver','in regressione':'reg','in apprendimento':'app','da valutare':''};
  const rows=SKILLS.map(k=>{ const st=s.model?.[k.id], e=estimate(st,now), stt=skillStatus(st,now); return {k, st, e, stt, gap:(tg[k.id]??1000)-e.mu}; });
  const pc=v=>Math.max(0,Math.min(100,(v-200)/(1800-200)*100));
  const skillRow=r=>{ const st=r.st||{}, acc=st.n?Math.round(st.ok/st.n*100):null, stb=stability(st), rc=reach(st);
    return `<div class="skrow"><div class="top"><b>${r.k.n}</b><span class="chip ${STAT_CLS[r.stt]||''}">${r.stt}</span></div>
      <div class="range"><i style="left:${pc(r.e.lo)}%;width:${Math.max(2,pc(r.e.hi)-pc(r.e.lo))}%"></i><s style="left:${pc(tg[r.k.id]??1000)}%" title="Obiettivo"></s><u style="left:${pc(r.e.mu)}%"></u></div>
      <small>${st.n?`Stima ${r.e.mu}, probabilmente tra ${r.e.lo} e ${r.e.hi} · obiettivo ${tg[r.k.id]??1000}`:'Nessuna prova ancora'}${st.n?` · ${st.n} prove, ${acc}% giuste`:''}${st.tMs?` · tempo medio ${Math.round(st.tMs/1000)} s`:''}${stb!=null?` · stabilità ${Math.round(stb*100)}%`:''}${rc?` · difficoltà raggiunta ${rc}`:''}${st.last?` · ultima prova ${new Date(st.last).toLocaleDateString('it-IT')}`:''}${st.lastVerify?` · verificata il ${new Date(st.lastVerify).toLocaleDateString('it-IT')} (${st.verifyOk?'superata':'non superata'})`:''}${Object.keys(st.errs||{}).length?` · errori ricorrenti: ${Object.entries(st.errs).sort((a,b)=>b[1]-a[1]).slice(0,2).map(([m,n])=>`${(MOTIF_NAMES[m]||m).toLowerCase()} ×${n}`).join(', ')}`:''}${st.seeded?' · stima iniziale ricavata dai vecchi dati':''}</small></div>`; };
  // 1) cosa non so fare
  const measured=r=>(r.st?.n||0)>=6, weak=rows.filter(measured).sort((a,b)=>b.gap-a.gap), unknown=rows.filter(r=>!measured(r));
  // 2) perché sbaglio
  const ge=gameErrors().val.filter(e=>e.kind!=='gthreat'), causes={}; for(const e of ge) causes[e.cause]=(causes[e.cause]||0)+1;
  const ws=weeklyStats([...(s.mlog||[]),...gameMotifLog()], now);
  // 3) cosa mi serve adesso
  let plan=[]; try{ plan=sessionPlan(s.sessLen||'media').slice(0,4); }catch{}
  // 4) quando ripasso
  const cv=Object.values(cards).filter(c=>c.reps>0), dueNow=cv.filter(c=>c.due<=now).length;
  const next7=Array.from({length:7},(_,i)=>cv.filter(c=>c.due>now+i*SDAY&&c.due<=now+(i+1)*SDAY).length);
  const cons=cv.filter(c=>c.S>=21).length, learn=cv.filter(c=>c.S<4).length, mid=cv.length-cons-learn, later=cv.filter(c=>c.due>now+7*SDAY).length;
  const ret=measuredRetention(cards, 2), ret30=measuredRetention(cards, 2, now-30*SDAY);
  // 5) sono migliorato davvero?
  const hist=(s.mhist||[]).slice(-60), ex=(s.exams||[]).slice(-6).reverse(), sess=(s.sessions||[]).slice(-10);
  const chartSkill=['tactics','calculation','visualization','threats'].filter(k=>hist.some(h=>h.v[k]));
  let chart='<small>Il grafico compare dopo qualche giorno di allenamento.</small>';
  if(hist.length>=2&&chartSkill.length){ const W=300,H=90, all=hist.flatMap(h=>chartSkill.map(k=>h.v[k]?.[0]).filter(Boolean)), lo=Math.min(...all)-50, hi=Math.max(...all)+50, x=i=>i*(W/(hist.length-1)), y=v=>H-(v-lo)/(hi-lo)*H, col=['#81b64c','#5c8bb0','#ffa459','#e0503c'];
    chart=`<svg viewBox="0 0 ${W} ${H}" style="width:100%;height:auto" aria-label="Evoluzione delle competenze">${chartSkill.map((k,j)=>`<polyline fill="none" stroke="${col[j]}" stroke-width="2" vector-effect="non-scaling-stroke" points="${hist.map((h,i)=>h.v[k]?`${x(i).toFixed(1)},${y(h.v[k][0]).toFixed(1)}`:'').filter(Boolean).join(' ')}"/>`).join('')}</svg><small>${chartSkill.map((k,j)=>`<b style="color:${col[j]}">■</b> ${SKILL_NAME[k]}`).join(' · ')} · ${hist[0].day} → ${hist[hist.length-1].day}</small>`; }
  const wl=ret.n?wilsonLow(ret.k,ret.n):null;
  return `<div class="section"><div class="playhead"><b>Progressi</b><span>Le stime sono stime: livello sulla scala di difficoltà degli esercizi, con l’intervallo in cui probabilmente si trova. Non sono un Elo FIDE e non derivano dalla precisione delle partite.</span></div>
    <div class="q5">1. Che cosa non so ancora fare?</div>
    ${weak.length?`<div class="hint">Fra le competenze già misurate, le più lontane dall’obiettivo della ${belt.n.toLowerCase()}: <b>${weak.slice(0,3).map(r=>r.k.n.toLowerCase()).join(', ')}</b>.${unknown.length?` Ancora da misurare: ${unknown.slice(0,4).map(r=>r.k.n.toLowerCase()).join(', ')}${unknown.length>4?'…':''}.`:''}</div>`:'<div class="hint">Ancora nessuna prova: fai una sessione e l’allenatore comincia a misurarti.</div>'}
    ${weak.map(skillRow).join('')}${unknown.length?`<div class="hint">Da misurare (meno di 6 prove: la stima non è ancora affidabile)</div>${unknown.sort((a,b)=>(b.st?.n||0)-(a.st?.n||0)).map(skillRow).join('')}`:''}
    <div class="q5">2. Perché commetto questi errori?</div>
    ${ge.length?`<div class="hint">Cause probabili dei tuoi errori in partita (${ge.length}, dedotte dagli indizi della posizione, non certezze): ${Object.entries(causes).sort((a,b)=>b[1]-a[1]).map(([c,n])=>`<b>${CAUSE_NAMES[c]}</b> ×${n}`).join(', ')}.</div>`:'<div class="hint">Analizza le tue partite (con “Tu” come nome del tuo colore): ogni errore viene classificato e trasformato in esercizi.</div>'}
    ${ws.stubborn.length?`<div class="hint">Motivi che continui a sbagliare (3 settimane su 4): <b>${ws.stubborn.map(m=>MOTIF_NAMES[m].toLowerCase()).join(', ')}</b>.</div>`:''}
    <div class="q5">3. Quale esercizio mi aiuterebbe adesso?</div>
    ${plan.length?`<ul class="plan">${plan.map(x=>`<li><b>›</b>${esc(x.why)}</li>`).join('')}</ul>`:''}
    <div class="lenpick">${Object.entries(LENGTHS).map(([k,v])=>`<button type="button" data-act="train-sess:${k}" class="${(s.sessLen||'media')===k?'':'alt'}">${v.n}<small>${v.min} minuti</small></button>`).join('')}</div>
    <div class="q5">4. Quando devo ripassare?</div>
    <div class="stat3"><div><b>${dueNow}</b><span>Da ripassare oggi</span></div><div><b>${learn} · ${mid}</b><span>In apprendimento · in consolidamento</span></div><div><b>${cons}</b><span>Consolidati (≥ 3 settimane)</span></div></div>
    <div class="wk">${next7.map((n,i)=>`<div>${i===0?'Domani':'+'+(i+1)+' g'}<b>${n}</b></div>`).join('')}</div>${later?`<div class="hint">Più avanti di una settimana: ${later} ${later===1?'esercizio':'esercizi'}.</div>`:''}
    <div class="hint">Ogni esercizio ha la sua scadenza: si allunga quando lo risolvi bene e con sicurezza, si accorcia quando fatichi, torna fra 10 minuti quando sbagli.</div>
    <div class="q5">5. Come verifico di essere migliorato davvero?</div>
    <div class="stat3"><div><b>${ret.n?Math.round(ret.rate*100)+'%':'–'}</b><span>Ritenzione misurata${ret.n?` (${ret.k}/${ret.n})`:''}</span></div><div><b>${ret30.n?Math.round(ret30.rate*100)+'%':'–'}</b><span>Ultimi 30 giorni</span></div><div><b>${ex.filter(e=>e.passed).length}/${ex.length}</b><span>Esami e verifiche superati</span></div></div>
    ${ret.n?`<div class="hint">Ritenzione = esercizi rivisti dopo almeno 2 giorni e risolti bene al primo colpo. Con ${ret.n} prove, il valore vero è probabilmente sopra il ${Math.round(wl*100)}%.</div>`:'<div class="hint">La ritenzione si misura quando rivedi esercizi a distanza di giorni: serve qualche giorno di sessioni.</div>'}
    <div class="growth">${chart}</div>
    ${sess.length?`<div class="hint">Ultime sessioni: ${sess.map(x=>`${new Date(x.at).toLocaleDateString('it-IT',{day:'numeric',month:'numeric'})} ${x.n?Math.round(x.ok/x.n*100):0}%${x.rev?.n?` (ripassi ${x.rev.k}/${x.rev.n})`:''}`).join(' · ')}</div>`:''}
    ${ex.length?`<div class="hint">Esami: ${ex.map(e=>`${new Date(e.at).toLocaleDateString('it-IT')} ${e.type==='recheck'?'verifica':'esame'} ${e.passed?'superato':'non superato'} (${e.errors} errori)`).join(' · ')}</div>`:''}
    <div class="q5">Copia di sicurezza</div>
    <div class="backup"><div class="hint">I dati restano su questo dispositivo. Copia il backup e incollalo in un posto sicuro; per ripristinarlo incollalo qui e tocca Ripristina.</div>
      <textarea id="bk-in" placeholder="Incolla qui un backup per ripristinarlo"></textarea>
      <div class="toolrow"><button class="btn-ghost" type="button" data-act="train-backup-copy">Copia backup</button><button class="btn-ghost" type="button" data-act="train-backup-restore">Ripristina</button></div></div>
    <button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
}
function backupCopy(){
  const data=JSON.stringify({app:'scacchi-sf19', v:DATA_V, at:Date.now(), train:store.get('train'), prefs:store.get('prefs'), games:store.get('games')});
  const ta=$('bk-in'); if(ta) ta.value=data;
  (navigator.clipboard?.writeText(data)||Promise.reject()).then(()=>toast('Backup copiato negli appunti')).catch(()=>{ if(ta){ ta.select(); toast('Seleziona e copia il testo nel riquadro'); } });
}
function backupRestore(){
  const t=$('bk-in')?.value?.trim(); if(!t) return toast('Incolla prima un backup');
  let d; try{ d=JSON.parse(t); }catch{ return toast('Il testo non è un backup valido'); }
  if(d?.app!=='scacchi-sf19'||!d.train) return toast('Il testo non è un backup di questa app');
  store.set('train_backup_before_restore',{at:Date.now(), data:store.get('train')});
  STORE_CACHE.clear(); store.set('train', d.train); if(d.prefs) store.set('prefs', d.prefs); if(d.games) store.set('games', d.games);
  try{ migrateTrain(); }catch{}
  MP_CACHE={key:null,val:[]}; GE_CACHE={key:null,val:[],games:0}; toast('Backup ripristinato'); renderPanel();
}
function renderTrainHub(body){
  const s=tstats();
  if(T?.sub==='masters'){
    body.innerHTML=`<div class="section"><div class="hint">Giochi dalla parte di chi vince: prima di ogni mossa del maestro, prova a indovinarla. Stockfish dà i punti: 3 se è la sua mossa, meno se la tua è peggiore.</div>${MASTER_GAMES.map(g=>`<button type="button" class="end-row" data-act="train-master:${g.id}"><span><b>${esc(g.white)} – ${esc(g.black)}</b><small>${esc(g.place)} ${g.year} · ${esc(g.lesson.slice(0,60))}…</small></span>${s.masters?.[g.id]!=null?`<span class="ok">${s.masters[g.id]}%</span>`:''}</button>`).join('')}<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  if(T?.sub==='sessend'){
    const sm=T.sum, back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>';
    body.innerHTML=`<div class="section"><div class="playhead"><b>Sessione finita</b><span>${sm.n} esercizi in ${T.min} minuti · ${sm.ok} risolti al primo colpo</span></div>
      <div class="stat3"><div><b>${sm.n?Math.round(sm.ok/sm.n*100)+'%':'–'}</b><span>Al primo colpo</span></div><div><b>${sm.reviews.n?sm.reviews.k+'/'+sm.reviews.n:'–'}</b><span>Ripassi ricordati</span></div><div><b>${T.min}</b><span>Minuti</span></div></div>
      ${sm.reviews.n?`<div class="hint">I ripassi ricordati misurano quello che resta davvero nel tempo: è il dato più onesto sui tuoi progressi.</div>`:''}
      <div class="lbl">Competenze allenate (stima, non Elo ufficiale)</div>
      ${T.deltas.map(d=>{ const a=d.after, dv=d.before==null?null:a.mu-d.before; return `<div class="planrow"><span><b>${SKILL_NAME[d.k]}</b>${a.mu} (tra ${a.lo} e ${a.hi})${dv==null?'':` · ${dv>=0?'+':''}${dv} rispetto a inizio sessione`}</span></div>`; }).join('')||'<div class="hint">Nessun esercizio completato.</div>'}
      <div class="hint">Una sessione sposta poco la stima, ed è giusto così: conta la tendenza su settimane, non il singolo giorno.</div>
      <button class="btn-main" type="button" data-act="train-progress">Vedi i progressi</button>${back}</div>`;
    return;
  }
  if(T?.sub==='progress'){ body.innerHTML=progressHTML(s); return; }
  if(T?.sub==='profile'){
    const pr=myProfile(), back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>';
    if(!pr.games){ body.innerHTML=`<div class="section"><div class="playhead"><b>Il tuo piano dalle partite</b><span>Qui l’app studia le tue partite vere e costruisce l’allenamento su quello che sbagli tu.</span></div><div class="hint">Analizza almeno una tua partita: da <b>Revisione</b> (incolla il PGN) o da <b>Partita del circolo</b> (inserisci le mosse). Metti “Tu” come nome del tuo colore, così l’app sa quali errori sono tuoi.</div><button class="btn-main" type="button" data-act="enter-start">Inserisci una partita del circolo</button>${back}</div>`; return; }
    const pc=pr.n?Math.round(pr.calc/pr.n*100):0, PH={open:'Apertura',mid:'Mediogioco',end:'Finale'};
    const SKN={threat:'Cosa minaccia?',hawk:'Occhio di falco',line:'Calcola fino in fondo',eval:'Valuta la posizione',cands:'Mosse candidate',convert:'Converti il vantaggio'};
    const KN={fork:'forchette',pin:'inchiodature',skewer:'infilate',discovered:'attacchi di scoperta',backrank:'matti sulla traversa',mate1:'matti'};
    body.innerHTML=`<div class="section"><div class="playhead"><b>Il tuo piano dalle partite</b><span>${pr.games} ${pr.games===1?'partita analizzata':'partite analizzate'} · ${pr.n} errori gravi (${String(pr.perGame.toFixed(1)).replace('.',',')} a partita). Allenati ora usa già questi dati.</span></div>
      ${pr.n?`<div class="lbl">Che tipo di errori fai</div><div class="split"><i style="width:${pc}%;background:#5c8bb0"></i><i style="width:${100-pc}%;background:#c9a14a"></i></div>
      <div class="hint"><b style="color:#8fb4d4">${pr.calc} di calcolo</b> (tattiche, pezzi in presa, matti) e <b style="color:#d9b866">${pr.strategy} di strategia</b> (nessuna tattica: posizione, piano, struttura). ${pc>=60?'Prima di tutto devi calcolare meglio: è lì che perdi i punti.':pc<=40?'La tattica regge: ora serve il giudizio sulla posizione.':'Metà e metà: alterna calcolo e valutazione.'}</div>
      <div class="stat3">${['open','mid','end'].map(k=>`<div><b>${pr.phases[k]}</b><span>${PH[k]}</span></div>`).join('')}</div>`:'<div class="hint">Nessun errore grave nelle tue partite analizzate. Ottimo: analizzane altre per avere un quadro più preciso.</div>'}
      ${pr.motifs.length?`<div class="hint">Tattiche che non hai visto: ${pr.motifs.slice(0,4).map(x=>`<b>${(THEME_NAMES[x.m]||x.m).toLowerCase()}</b> ×${x.n}`).join(', ')}.</div>`:''}
      ${pr.plan.length?`<div class="lbl">Il tuo piano</div>${pr.plan.map(x=>`<div class="planrow"><span><b>${SKN[x.skill]}</b>${esc(x.why)}</span><button type="button" class="cbtn g" data-act="train-skill:${x.skill}">Allena</button></div>`).join('')}`:''}
      ${pr.kinds.slice(0,2).map(k=>`<div class="planrow"><span><b>Esercizi sulle ${KN[k]}</b>Il motivo che ti è sfuggito nelle tue partite.</span><button type="button" class="cbtn g" data-act="train-motif:${k}">Allena</button></div>`).join('')}
      ${back}</div>`;
    return;
  }
  if(T?.sub==='weekly'){
    const log=[...(s.mlog||[]), ...gameMotifLog()], ws=weeklyStats(log, Date.now()), back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>';
    const cur=ws.weeks[ws.weeks.length-1], mx=Math.max(1,...ws.weeks.map(w=>w.err));
    const bars=`<svg viewBox="0 0 300 76" aria-label="Errori per settimana" style="width:100%;height:auto">${ws.weeks.map((w,i)=>{ const h=Math.round(w.err/mx*50), x=i*50+8; const d=new Date(w.start); return `<rect x="${x}" y="${58-h}" width="34" height="${Math.max(h,1)}" rx="4" fill="${i===ws.weeks.length-1?'#81b64c':'#5a5754'}"/><text x="${x+17}" y="${54-h}" text-anchor="middle" font-size="11" font-weight="800" fill="#c3c2c1">${w.err||''}</text><text x="${x+17}" y="72" text-anchor="middle" font-size="10" fill="#8b8987">${d.getDate()}/${d.getMonth()+1}</text>`; }).join('')}</svg>`;
    const TK={fork:'fork',pin:'pin',skewer:'skewer',discovered:'discovered',doubleCheck:'discovered',backrank:'backrank',mate:'mate1',hanging:'free',defend:'save'};
    const SK={threat:'train-skill:threat',count:'train-skill:exchange',long:'train-skill:line'};
    const trainOf=m=>TK[m]?`train-motif:${TK[m]}`:SK[m]||null;
    body.innerHTML=`<div class="section"><div class="playhead"><b>Statistiche settimanali</b><span>Motivi tattici sbagliati negli esercizi e nelle tue partite analizzate, settimana per settimana (da lunedì).</span></div>
      <div class="stat3"><div><b>${cur.err}</b><span>Errori questa settimana</span></div><div><b>${cur.n}</b><span>Esercizi con un motivo</span></div><div><b>${cur.n?Math.round((cur.n-(cur.err-ws.rows.reduce((a,r)=>a+r.games,0)))/cur.n*100)+'%':'–'}</b><span>Riuscita</span></div></div>
      <div class="growth">${bars}</div>
      ${ws.stubborn.length?`<div class="hint" style="border-left:3px solid #ff8a7a;padding-left:10px">Continui a sbagliare: <b>${ws.stubborn.map(m=>MOTIF_NAMES[m].toLowerCase()).join(', ')}</b> (in almeno 3 delle ultime 4 settimane). Mettili al primo posto.</div>`:''}
      ${ws.rows.length?`<div>${ws.rows.map(r=>`<div class="wrow"><span><b>${r.name}</b><br><small>${r.n?`${r.err-r.games}/${r.n} sbagliati negli esercizi`:'nessun esercizio'}${r.games?` · ${r.games} in partita`:''}</small></span><span class="rate">${r.rate==null?'–':Math.round(r.rate*100)+'%'}</span><span class="${r.trend}" title="Settimana scorsa: ${r.prevErr}">${r.trend==='up'?'▲':r.trend==='down'?'▼':'='} ${r.prevErr}</span>${trainOf(r.m)?`<button type="button" class="cbtn" data-act="${trainOf(r.m)}">Allena</button>`:'<span></span>'}</div>`).join('')}</div><div class="hint">Percentuale = esercizi risolti di quel motivo questa settimana. ▲/▼ = errori rispetto alla settimana scorsa.</div>`
        :'<div class="hint">Ancora nessun dato: fai qualche esercizio (Allenati ora, Fondamentali, Puzzle) e analizza le tue partite.</div>'}
      ${back}</div>`;
    return;
  }
  if(T?.sub==='routine'){
    const c=CADENCES.find(x=>x.id===s.tourney?.cadence)||CADENCES[0], tb=timeBudget(c);
    body.innerHTML=`<div class="section"><div class="playhead"><b>Routine per la partita lenta</b><span>Da rileggere prima di ogni turno. Cadenza: ${esc(c.n)}.</span></div>
      <div class="lbl">A ogni mossa</div><ol class="routine">${ROUTINE.map(x=>`<li>${esc(x)}</li>`).join('')}</ol>
      <div class="lbl">Il tempo</div><ul class="routine">${tb.text.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>
      <div class="lbl">Tra un turno e l’altro</div><ul class="routine"><li>Mangia qualcosa e cammina un po’: niente partite blitz.</li><li>Inserisci la partita e guarda solo i 2 errori più grossi, senza rimuginare.</li><li>Se hai perso: la prossima partita è nuova. Scegli un’apertura che conosci bene.</li></ul>
      <button class="btn-ghost" type="button" data-act="train-tourney" style="align-self:flex-start">‹ Programma del torneo</button></div>`;
    return;
  }
  if(T?.sub==='tourney'){
    const back='<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button>', today=iso(Date.now());
    const tn=s.tourney;
    if(!tn){
      const def=iso(Date.now()+35*864e5);
      body.innerHTML=`<div class="section"><div class="playhead"><b>Preparazione al torneo</b><span>Un programma giorno per giorno fino al primo turno: fase base, preparazione specifica con partite lente, scarico negli ultimi 3 giorni, routine per il giorno di gara.</span></div>
        <div class="tform"><label>Data del primo turno<input type="date" id="tour-date" min="${today}" value="${def}"></label>
        <label>Cadenza<select id="tour-cad">${CADENCES.map(c=>`<option value="${c.id}">${esc(c.n)}</option>`).join('')}</select></label>
        <label>Tempo al giorno<select id="tour-min">${[30,45,60,90].map(m=>`<option value="${m}" ${m===45?'selected':''}>${m} minuti</option>`).join('')}</select></label></div>
        <button class="btn-main" type="button" data-act="tour-save">Crea il programma</button>${back}</div>`;
      return;
    }
    const plan=tournamentPlan(today, tn.date, tn.minutes), c=CADENCES.find(x=>x.id===tn.cadence)||CADENCES[0];
    if(!plan.length){ body.innerHTML=`<div class="section"><div class="hint">Il torneo del ${esc(tn.date)} è passato. Com’è andata? Inserisci le partite e analizzale: diventano il tuo prossimo allenamento.</div><button class="btn-main" type="button" data-act="tour-reset">Nuovo torneo</button><button class="btn-main" type="button" data-act="enter-start">Inserisci una partita</button>${back}</div>`; return; }
    const d0=plan[0], done=tn.done||{}, nd=d0.tasks.filter(t=>t.act&&done[d0.date+':'+t.id]).length, nt=d0.tasks.filter(t=>t.act).length;
    const DOW=['Lun','Mar','Mer','Gio','Ven','Sab','Dom'];
    const dl=new Date(tn.date+'T12:00').toLocaleDateString('it-IT',{weekday:'long',day:'numeric',month:'long'});
    body.innerHTML=`<div class="section"><div class="playhead"><b>${d0.left===0?'Oggi si gioca!':`Torneo tra ${d0.left} ${d0.left===1?'giorno':'giorni'}`}</b><span>${esc(dl)} · ${esc(c.n)} · ${tn.minutes} minuti al giorno</span></div>
      <div class="hint"><b>Fase: ${PHASE_NAMES[d0.phase]}.</b> ${PHASE_TEXT[d0.phase]}</div>
      <div class="lbl">Oggi${nt?` · ${nd}/${nt} fatti`:''}</div>
      ${d0.tasks.map(t=>{ const k=d0.date+':'+t.id, on=!!done[k]; return `<div class="trow">${t.act?`<button type="button" class="chk ${on?'on':''}" data-act="tour-done:${k}" aria-label="Fatto">${on?'✓':''}</button>`:''}<span><b>${esc(t.label)}</b>${t.min?`${t.min} minuti`:''}</span>${t.act?`<button type="button" class="cbtn g go" data-act="tour-go:${t.act}">Vai</button>`:''}</div>`; }).join('')}
      <div class="lbl">Prossimi giorni</div>
      <div class="wk">${plan.slice(0,7).map((d,i)=>`<div class="ph-${d.phase} ${i===0?'today':''}" title="${esc(d.tasks.map(t=>t.label).join(' · '))}">${DOW[d.dow]}<b>${+d.date.slice(8)}</b>${d.tasks.some(t=>t.act==='tour-slow')?'♞':d.tasks.some(t=>!t.act&&t.id==='rest')?'riposo':d.phase==='gara'?'gara':'•'}</div>`).join('')}</div>
      <div class="hint">♞ = partita lenta contro Stockfish (45+15): è l’allenamento più vicino al torneo. Analizzala sempre il giorno dopo.</div>
      <button class="btn-main" type="button" data-act="tour-routine">Routine di pensiero e piano del tempo</button>
      <div class="toolrow"><button class="btn-ghost" type="button" data-act="tour-reset">Cambia torneo</button></div>
      ${back}</div>`;
    return;
  }
  if(T?.sub==='causes'){
    const tot=Object.values(s.causes||{}).reduce((a,b)=>a+b,0)||1;
    body.innerHTML=`<div class="section"><div class="playhead"><b>Diario degli errori</b><span>Ogni volta che in revisione dici perché hai sbagliato, la causa finisce qui. Allenati ora dà più spazio all’abilità che corregge la causa più frequente.</span></div>
      <div class="cbars">${CAUSES.map(c=>{ const n=s.causes?.[c.id]||0; return `<div><span>${c.n}<i style="width:${Math.round(n/tot*100)}%"></i></span><b>${n}</b></div>`; }).join('')}</div>
      ${topCause(s.causes)?`<div class="hint">Causa principale: <b>${topCause(s.causes).n.toLowerCase()}</b>. Allenamento consigliato: ${({threat:'Cosa minaccia?',exchange:'Conta gli scambi',hawk:'Occhio di falco',calc:'Calcolo a mente',line:'Calcola fino in fondo',eval:'Valuta la posizione',cands:'Mosse candidate'})[topCause(s.causes).skill]}.</div>`:'<div class="hint">Ancora vuoto: apri una tua partita in Revisione e, sui tuoi errori, tocca il motivo.</div>'}
      <button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  if(T?.sub==='lessons'){
    body.innerHTML=`<div class="section"><div class="hint">Ogni lezione: la regola, poi un esempio da giocare.</div>${TLESSONS.map(l=>`<button type="button" class="end-row" data-act="train-lesson:${l.id}"><span><b>${esc(l.title)}</b><small>${esc(l.rule.slice(0,70))}…</small></span>${s.lessons?.[l.id]?'<span class="ok">✓</span>':''}</button>`).join('')}<button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  if(T?.sub==='ends'){
    body.innerHTML=`<div class="section"><div class="hint">Giochi contro Stockfish 19 alla massima forza: non regala niente.</div>
      ${ENDGAMES.map(e=>`<button type="button" class="end-row" data-act="train-end:${e.id}"><span><b>${esc(e.n)}</b><small>Obiettivo: ${e.goal==='win'?'vinci':'pareggia'}</small></span>${s.ends[e.id]?'<span class="ok">✓</span>':''}</button>`).join('')}
      <button class="btn-ghost" type="button" data-act="train-hub" style="align-self:flex-start">‹ Tutti gli allenamenti</button></div>`;
    return;
  }
  const nm = mistakePuzzles().length, done=ENDGAMES.filter(e=>s.ends[e.id]).length;
  const card=(act,ic,bg,title,sub,cls='',dis=false)=>`<button type="button" class="tcard ${cls}" data-act="${act}" ${dis?'disabled':''}><span class="ti" style="background:${bg}">${ic}</span><span><b>${title}</b><small>${sub}</small></span></button>`;
  const weak=weakThemes(s.th).map(x=>({fork:'forchette',hanging:'pezzi indifesi',mate:'matti',check:'scacchi',long:'combinazioni lunghe',own:'i tuoi errori',defend:'difesa dei pezzi'}[x]||x));
  const due=dueCount(s), nmis=mistakePuzzles().filter(m=>!s.seen.includes(puzzleId(m))).length;
  const why = due ? `Prima ${due} ${due===1?'ripasso':'ripassi'} di puzzle che avevi sbagliato.` : nmis ? `Prima ${nmis===1?'un tuo errore':nmis+' tuoi errori'} dalle partite analizzate.` : 'Puzzle alla tua misura, con temi mescolati e qualche esercizio a memoria.';
  const bp=beltProgress(s), bi=beltIndex(s), today=todayCount(s,Date.now()), st=streak(s,Date.now());
  const hist=history(s,30);
  let chart='<small>Il grafico comparirà dopo il secondo giorno di allenamento.</small>';
  if(hist.length>=2){ const W=300,H=70,rs=hist.map(h=>h.r), lo=Math.min(...rs)-20, hi=Math.max(...rs)+20, x=i=>i*(W/(hist.length-1)), y=r=>H-(r-lo)/(hi-lo)*H;
    chart=`<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" aria-label="Crescita del punteggio"><path d="M0 ${H} ${hist.map((h,i)=>`L${x(i).toFixed(1)} ${y(h.r).toFixed(1)}`).join(' ')} L${W} ${H}Z" fill="rgba(129,182,76,.25)"/><polyline points="${hist.map((h,i)=>`${x(i).toFixed(1)},${y(h.r).toFixed(1)}`).join(' ')}" fill="none" stroke="#81b64c" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><small>${hist[0].r} → <b style="color:#a3d160">${hist[hist.length-1].r}</b> in ${hist.length} giorni di allenamento</small>`; }
  const pathHTML=`<div class="beltcard" style="--bc:${bp.belt.color}">
      <div class="bh"><span class="beltdot"></span><b>${bp.belt.n}</b></div>
      <div class="belts">${BELTS.map((b,i)=>`<span style="--bc:${b.color}" class="${i===bi?'on':i<bi?'done':''}" title="${b.n}"></span>`).join('')}</div>
      <p>${esc(bp.belt.focus)}</p>
      ${(()=>{ const rd=beltReadiness(s.model, bp.belt.id, st0=>estimate(st0,Date.now())); if(!rd.rows.length) return '';
        const endOk = !bp.belt.endgames || bp.complete;
        return `<small style="color:var(--fg-3);font-size:12.5px">Per l’esame servono competenze misurate, non un numero di puzzle: il valore basso della stima (livello − incertezza) deve superare la soglia, con almeno 8 prove.</small>
        ${rd.rows.map(r=>{ const lo=300, hi=1700, pc=v=>Math.max(0,Math.min(100,(v-lo)/(hi-lo)*100)); return `<div class="reqrow"><span>${SKILL_NAME[r.skill]} ${r.ok?'✓':''}</span><span>${r.n<8?`${r.n}/8 prove`:`${r.low} / ${r.min}`}</span><div class="range"><i style="left:${pc(r.low)}%;width:${Math.max(2,pc(r.mu)-pc(r.low))}%"></i><s style="left:${pc(r.min)}%"></s></div></div>`; }).join('')}
        ${bp.belt.endgames?`<small style="color:var(--fg-3);font-size:12.5px">Traguardi: ${bp.done}/${bp.need} (finali base e Stockfish 1200 battuto)</small>`:''}
        <small style="color:var(--fg-3);font-size:12.5px">Preparazione: ${esc((BELT_PREP[bp.belt.id]||[]).join(' · '))}</small>
        ${rd.ready&&endOk?(bp.belt.endgames?'<button class="btn-main" type="button" data-act="train-belt-up">Conquista la cintura nera</button>':`<button class="btn-main" type="button" data-act="train-exam">Esame: ${EXAM.n} esercizi mai visti, max ${EXAM.maxErr} errori e 1 per tema</button>`):''}`; })()}
      ${recheckDue(s, Date.now())?'<button class="btn-main" type="button" data-act="train-recheck" style="background:#5c8bb0">Verifica di mantenimento (8 esercizi delle cinture già conquistate)</button>':''}
    </div>
    <div class="daily"><svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="19" fill="none" stroke="#3a3835" stroke-width="6"/><circle cx="23" cy="23" r="19" fill="none" stroke="${today>=DAILY_GOAL?'#a3d160':'#81b64c'}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${(Math.min(1,today/DAILY_GOAL)*119.4).toFixed(1)} 200" transform="rotate(-90 23 23)"/></svg>
      <div><b>Oggi ${Math.min(today,DAILY_GOAL)}/${DAILY_GOAL} esercizi${today>=DAILY_GOAL?' · obiettivo raggiunto':''}</b><small>${st?`Serie: ${st} ${st===1?'giorno':'giorni'} di fila`:'Raggiungi l’obiettivo ogni giorno per iniziare una serie'}</small></div></div>`;
  body.innerHTML=`<div class="section">
    ${!s.levelSet&&!s.played?`<div class="lbl">Che punteggio hai? Così parto dal livello giusto</div><div class="levels">${[['Sotto 800',650],['800–1000',850],['1000–1200',1100],['1200–1500',1350],['Oltre 1500',1650]].map(([n,v])=>`<button type="button" data-act="train-level:${v}">${n}</button>`).join('')}</div>`:''}

    ${pathHTML}
    ${(()=>{ let plan=[]; try{ plan=sessionPlan(s.sessLen||'media'); }catch(e){ console.warn(e); }
      const cnt=t=>plan.filter(x=>x.type===t).length, rev=cnt('review'), gm=cnt('game')+cnt('gthreat'), ver=plan.find(x=>x.verify);
      const sk=[...new Set(plan.filter(x=>x.skill&&!x.verify&&!['review','game','gthreat'].includes(x.type)).map(x=>SKILL_NAME[x.skill]))].slice(0,3);
      return `<div class="smart"><h3>Allenati ora</h3><p>L’allenatore sceglie per te in base al tuo profilo. Oggi:</p><ul class="plan">
        ${rev?`<li><b>${rev} ripass${rev===1?'o':'i'}</b> esercizi che stai per dimenticare</li>`:''}
        ${gm?`<li><b>${gm} dalle partite</b> posizioni in cui hai sbagliato davvero</li>`:''}
        ${sk.length?`<li><b>Punti deboli</b> ${sk.map(x=>x.toLowerCase()).join(', ')}</li>`:''}
        <li><b>Calcolo e visualizzazione</b> varianti sul diagramma fermo</li>
        ${ver?`<li><b>Verifica</b> ${SKILL_NAME[ver.skill].toLowerCase()}: sembra acquisita, controlliamo</li>`:''}</ul>
        <div class="lenpick">${Object.entries(LENGTHS).map(([k,v])=>`<button type="button" data-act="train-sess:${k}" class="${(s.sessLen||'media')===k?'':'alt'}">${v.n}<small>${v.min} minuti</small></button>`).join('')}</div>
        <button class="btn-ghost" type="button" data-act="train-progress" style="margin-top:8px;align-self:flex-start">Progressi: le 5 domande dell’allenatore ›</button></div>`; })()}
    ${profileHTML()}
    <div class="growth"><div class="subh" style="margin:0">La tua crescita</div>${chart}</div>
    <div class="subh">Allenamenti liberi</div>
    <div class="tcards">
    ${card('train-puzzle',icon('brilliant',28),'#1d4f4c','Puzzle',`Tattiche create con Stockfish 19, una dopo l’altra. Risolti: <b>${s.solved}</b>`)}
    </div><div class="subh">Su misura per te</div><div class="tcards">
    ${card('train-profile',icon('great',28),'#24394d','Il tuo piano dalle partite',(()=>{ const pr=myProfile(); return pr.games?`${pr.games} ${pr.games===1?'partita':'partite'}: ${pr.calc} errori di calcolo, ${pr.strategy} di strategia. Ecco cosa allenare.`:'Analizza le tue partite: l’allenamento si costruisce sui tuoi errori veri.'; })())}
    ${card('train-weekly',icon('inaccuracy',28),'#4a4020','Statistiche settimanali',(()=>{ const ws=weeklyStats([...(s.mlog||[]),...gameMotifLog()],Date.now()); return ws.stubborn.length?`Continui a sbagliare: <b>${ws.stubborn.map(m=>MOTIF_NAMES[m].toLowerCase()).join(', ')}</b>`:'I motivi tattici che sbagli, settimana per settimana.'; })())}
    ${card('train-tourney',icon('book',28),'#3d3326','Preparazione al torneo',s.tourney&&daysBetween(iso(Date.now()),s.tourney.date)>=0?`Torneo tra <b>${daysBetween(iso(Date.now()),s.tourney.date)} giorni</b>: apri il programma di oggi.`:'Programma per un torneo a cadenza classica, giorno per giorno.')}
    </div><div class="subh">Metodi dei grandi maestri</div><div class="tcards">
    ${card('train-warmup',icon('great',28),'#3a4a22','Riscaldamento pre-partita','10 esercizi rapidi prima di una partita al circolo: minacce, pezzi in presa, fondamentali.')}
    ${card('train-gm:replay',icon('blunder',28),'#4d2622','Rigioca il momento critico',`Dvoretsky e Yusupov: torna alla posizione in cui hai sbagliato e rigiocala contro Stockfish. Da rigiocare: <b>${criticalMoments().length}</b>`,'',!mistakePuzzles().length)}
    ${card('train-masters',icon('brilliant',28),'#1d4f4c','Partite dei maestri','Indovina le mosse di Morphy, Anderssen, Réti e altri nelle partite immortali.')}
    ${card('train-skill:cands',icon('book',28),'#24394d','Mosse candidate','Kotov: elenca 3 mosse prima di decidere, poi confrontale con le 3 migliori di Stockfish.')}
    ${card('train-skill:eval',icon('excellent',28),'#2e4420','Valuta la posizione','Chi sta meglio e di quanto? Allena il giudizio, non solo la tattica.')}
    ${card('train-skill:recall',icon('best',28),'#3d3326','Ricostruisci la posizione','De Groot: guarda 7 secondi, poi rimetti i pezzi a memoria. È ciò che distingue i maestri.')}
    ${card('train-causes',icon('mistake',28),'#4a4020','Diario degli errori',topCause(s.causes)?`Causa principale: <b>${topCause(s.causes).n.toLowerCase()}</b>`:'Annota perché sbagli: l’allenamento si adatta alla tua causa principale.')}
    </div><div class="subh">Calcolo sui diagrammi</div><div class="hint" style="margin-top:-2px">Come nei libri di calcolo: la scacchiera non si muove, la variante la giochi solo in testa. È l’allenamento che fa vedere più lontano in partita.</div><div class="tcards">
    ${card('train-skill:think',icon('great',28),'#3d3326','Processo completo','Candidate, poi la variante, poi il giudizio sulla posizione finale. Stockfish confronta il tuo ragionamento passo per passo, non solo la mossa.')}
    ${card('train-skill:line',icon('brilliant',28),'#24394d','Calcola fino in fondo',`Inserisci tutta la variante sul diagramma fermo, mosse tue e risposte. Stockfish la controlla mossa per mossa. Livello: <b>${LINE_LEVELS[s.lineSt?.lvl||0].n}</b>`)}
    ${card('train-skill:vis',icon('great',28),'#1d4f4c','Visualizza la variante',`Leggi una variante e rispondi: dov’è finito il pezzo, cosa c’è su quella casa, quella mossa è possibile? Ora: <b>${VIS_STEPS[Math.min(s.visLvl||0,VIS_STEPS.length-1)]} semimosse</b>`)}
    ${card('train-skill:pick',icon('excellent',28),'#3a4a22','Quale variante è migliore?','Due varianti dallo stesso diagramma: calcolale entrambe e scegli quella che funziona.')}
    </div><div class="subh">Palestra delle abilità</div>
    <div class="skills">${Object.entries(SKILL_NAMES).map(([k,n])=>{ const st=s.skills?.[k]; return `<div><b>${st&&st.n?Math.round(st.ok/st.n*100)+'%':'–'}</b><span>${n}</span></div>`; }).join('')}</div>
    <div class="tcards">
    ${card('train-skill:threat',icon('mistake',28),'#4d2622','Cosa minaccia?','L’avversario muove: trova la sua minaccia, poi difenditi. L’abitudine che evita più sviste.')}
    ${card('train-skill:exchange',icon('inaccuracy',28),'#4a4020','Conta gli scambi','Questa cattura fa vincere, pareggiare o perdere materiale? Impara a contare attaccanti e difensori.')}
    ${card('train-skill:hawk',icon('best',28),'#2e4420','Occhio di falco','Tocca tutti i pezzi in presa, tuoi e dell’avversario.')}
    ${card('train-skill:calc',icon('great',28),'#24394d','Calcolo a mente','Leggi una variante, i pezzi spariscono: trova il colpo nella posizione finale.')}
    ${card('train-skill:convert',icon('excellent',28),'#3a4a22','Converti il vantaggio','Sei in vantaggio: portalo a casa contro Stockfish 1500.')}
    ${card('train-lessons',icon('book',28),'#3d3326','Lezioni',`La regola e un esempio per ogni tema. Lette: <b>${Object.keys(s.lessons||{}).length}/${TLESSONS.length}</b>`)}
    </div><div class="subh">Altri allenamenti</div><div class="tcards">
    ${card('train-drills',icon('excellent',28),'#3a4a22','Fondamentali','Matto in 1, cattura il pezzo gratis, salva il tuo pezzo: le tre domande da farsi prima di ogni mossa.')}
    ${card('enter-start',icon('book',28),'#3d3326','Partita del circolo','Inserisci le mosse dal formulario muovendo i pezzi, poi analizzala.')}
    ${card('train-rush',icon('great',28),'#24394d','Sfida a tempo',`3 minuti, 3 vite, sempre più difficili. Record: <b>${s.rushBest}</b>`)}
    ${card('train-mistakes',icon('blunder',28),'#4d2622','I tuoi errori', nm?`${nm} ${nm===1?'posizione':'posizioni'} dalle partite che hai analizzato: trova la mossa giusta.`:'Analizza una partita: qui ritroverai i tuoi errori da correggere.','',!nm)}
    ${card('train-ends',icon('book',28),'#4a3b28','Finali',`Matti base, re e pedone, Lucena contro Stockfish al massimo. Completati: <b>${done}/${ENDGAMES.length}</b>`)}
    ${card('train-coords',icon('best',28),'#2e4420','Coordinate',`Trova le case a colpo d’occhio. Record: <b>${s.coordsBest}</b> in 30 secondi`)}
  </div></div>`;
}
$('nav').onclick=e=>{ const b=e.target.closest('[data-nav]'); if(b) navTo(b.dataset.nav); };
$('modes').onclick=e=>{
  try{ flushPending(); }catch{}
  const b=e.target.closest('[data-mode]'); if(!b||view==='progress') return; const m=b.dataset.mode;
  stopTrain(); document.querySelector('.gameover')?.remove();
  if(m==='train'){ T=null; flipped=false; return enterTrain('train'); }
  if(m==='review'){ T=null; X=null; view='review'; flipped=false; buildSquares(); renderAll(); return; }
  if(m==='play'){ T=null; if(P&&!P.over&&!P.drill){ view='play'; flipped=P.me==='b'; buildSquares(); renderAll(); return; }
    X=null; engine.halt(); view='playsetup'; flipped=false; buildSquares(); renderAll(); try{ scrollTo(0,0); }catch{} }
};

/* ---- suoni ---- */
let AC=null, soundOn = prefs.sound!==false;
function sound(mv){
  if(!soundOn||!mv) return;
  try{
    AC ??= new (window.AudioContext||window.webkitAudioContext)(); const t=AC.currentTime;
    const cap=!!mv.captured, chk=/[+#]/.test(mv.san), len=cap?.09:.055;
    const buf=AC.createBuffer(1,Math.floor(AC.sampleRate*len),AC.sampleRate), d=buf.getChannelData(0);
    for(let i=0;i<d.length;i++) d[i]=(Math.random()*2-1)*Math.pow(1-i/d.length,cap?3:6);
    const src=AC.createBufferSource(); src.buffer=buf; const f=AC.createBiquadFilter(); f.type='bandpass'; f.frequency.value=cap?700:1300; f.Q.value=1.1;
    const g=AC.createGain(); g.gain.value=cap?1.6:1.1; src.connect(f).connect(g).connect(AC.destination); src.start(t);
    if(chk){ const o=AC.createOscillator(), og=AC.createGain(); o.type='triangle'; o.frequency.value=740; og.gain.setValueAtTime(.12,t+.03); og.gain.exponentialRampToValueAtTime(.001,t+.25); o.connect(og).connect(AC.destination); o.start(t+.03); o.stop(t+.27); }
  }catch{}
}
function renderSoundBtn(){ $('btn-sound').innerHTML = `<svg width="16" height="16" viewBox="0 0 20 20" aria-hidden="true"><path fill="currentColor" d="M3 7.5h3.2L11 3.6v12.8l-4.8-3.9H3z"/>${soundOn?'<path d="M13.5 7a4 4 0 0 1 0 6M15.6 4.8a7 7 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>':'<path d="M13.5 7.5l5 5M18.5 7.5l-5 5" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/>'}</svg>`; $('btn-sound').setAttribute('aria-label', soundOn?'Disattiva suoni':'Attiva suoni'); }
$('btn-sound').onclick=()=>{ soundOn=!soundOn; prefs.sound=soundOn; store.set('prefs',prefs); renderSoundBtn(); };

/* ---- navigazione ---- */
function go(p, animate){
  if(!R) return;
  if(X){ X=null; engine.halt(); }
  SEL=null;
  p=Math.max(0,Math.min(R.moves.length,p));
  const anim = animate ?? (p===ply+1);
  ply=p; if(anim&&p>0) sound(R.hist[p-1]);
  renderBoard(anim); renderPanel(); updateControls(); boardIntoView();
}
function boardIntoView(){ if(!isMobile()) return; const c=$('mcoach').hidden?$('ptop'):$('mcoach'); const r=c.getBoundingClientRect(); if(r.top<0||r.top>innerHeight*0.4) scrollTo({top:Math.max(0,scrollY+r.top-8),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'}); }
function updateControls(){
  if(X){ $('c-first').disabled=$('c-prev').disabled=$('c-last').disabled=false; $('c-next').disabled=!X.live?.lines?.[0]?.pv?.[0]; return; }
  $('c-first').disabled=$('c-prev').disabled=!R||ply===0; $('c-next').disabled=$('c-last').disabled=!R||ply===R.moves.length;
}
function renderAll(){ buildSquares(); renderPlayers(); renderBoard(false); renderPanel(); updateControls(); }
function exitExplore(){ X=null; SEL=null; engine.halt(); renderBoard(false); renderPanel(); updateControls(); }
function undoX(){
  if(X.moves.length>1){ X.fens.pop(); X.moves.pop(); X.mode='free'; X.result=null; X.live=null; SEL=null; renderBoard(false); renderPanel(); updateControls(); startLive(); }
  else exitExplore();
}
function xNext(){ const u=X?.live?.lines?.[0]?.pv?.[0]; if(u) applyMove(u.slice(0,2),u.slice(2,4),u[4]); }
function nextKey(){ const m=R.moves.find(m=>m.i>ply&&KEY.has(m.cls)); if(m) go(m.i,false); }
function afterX(anim){ SEL=null; tab='rev'; document.querySelectorAll('.tab').forEach(b=>b.setAttribute('aria-selected',b.dataset.tab==='rev'));
  renderBoard(anim); renderPanel(); updateControls(); boardIntoView(); if(X&&X.mode!=='retry') startLive(); }
function playUci(fen,uci){ return new Chess(fen).move({from:uci.slice(0,2),to:uci.slice(2,4),promotion:uci[4]}); }
function act(a){
  if(a==='int-start'||a==='int-go') return INT&&a==='int-go'?intenseNext():startIntense();
  if(a==='int-end') return endIntense();
  if(a==='streak-start') return startIntense(true);
  if(a.startsWith('prog-len:')){ const s=tstats(); s.progLen=+a.slice(9); saveStats(s); return renderPanel(); }
  if(a.startsWith('int-goal:')){ const s=tstats(); s.intGoal=+a.slice(9); saveStats(s); return renderPanel(); }
  if(a.startsWith('tac-sess:')) return startTacSession(+a.slice(9));
  if(a.startsWith('tac-topic:')) return startTacTopic(a.slice(10));
  if(a.startsWith('wp-new:')) return startWP(+a.slice(7));
  if(a==='wp-go'){ PG={...PG, wpDone:false}; return wpNext(); }
  if(a==='wp-reset'){ const s=tstats(); delete s.wp; saveStats(s); PG={...PG, wpDone:false}; return renderPanel(); }
  if(a==='nav-rep') return navTo('rep');
  if(a==='rep-drill') return repDrill(getReps().list[0]?.id);
  if(a.startsWith('rep-drill:')) return repDrill(a.slice(10));
  if(a.startsWith('rep-study:')) return repStudy(a.slice(10));
  if(a.startsWith('rep-go:')){ if(T?.repStudy) repStudyGo([...T.repStudy.path, a.slice(7)]); return; }
  if(a==='rep-back'){ if(T?.repStudy) repStudyGo(T.repStudy.path.slice(0,-1)); return; }
  if(a==='rep-check') return repEngineCheck();
  if(a==='rep-addalt'){ if(!T?.repWrong) return; const r=getReps(), x=r.list.find(z=>z.id===T.repDrill.id), g=new Chess(); const line=[...T.repDrill.path, T.repWrong.uci].map(v=>g.move(uciObj(v)).san); repAddLine(x.tree, line); saveReps(r); toast('Alternativa aggiunta al repertorio'); T.repWrong.addable=false; return renderPanel(); }
  if(a==='rep-new'){ const n=$('rep-name')?.value?.trim(), c=$('rep-col')?.value||'w'; if(!n) return toast('Dai un nome al repertorio'); const r=getReps(); const id='r'+Date.now().toString(36); r.list.push({id, name:n, color:c, tree:repEmpty()}); saveReps(r); return repStudy(id); }
  if(a.startsWith('rep-del:')){ const r=getReps(); r.list=r.list.filter(z=>z.id!==a.slice(8)); saveReps(r); return renderPanel(); }
  if(a.startsWith('m-tab:')){ PG={...PG, maestroTab:a.slice(6)}; return renderPanel(); }
  if(a.startsWith('m-open:')){ PG={...PG, open:PG.open===a.slice(7)?null:a.slice(7)}; return renderPanel(); }
  if(a.startsWith('m-retry:')){ const e=gameErrors().val.find(x=>x.id===a.slice(8)); if(e) startPuzzle(e.p,'puzzle',{gameItem:e}); return; }
  if(a.startsWith('m-topic:')) return startTacTopic(a.slice(8));
  if(a.startsWith('m-game:')){ const [,gi,pl]=a.split(':'); const g=(store.get('games')||[])[+gi]; if(g){ loadEntry(g); setTimeout(()=>{ try{ setTab('rev'); go(+pl,false); }catch{} },50); } return; }
  if(a.startsWith('lab-start:')){ const e=gameErrors().val.find(x=>x.id===a.slice(10)); if(e) startLab({fen:e.fen, pv:(e.bestPv||[]).slice(0,5), label:e.label}); return; }
  if(a.startsWith('lab-custom:')){ const c=(tstats().lab||[])[+a.slice(11)]; if(c) startLab(c); return; }
  if(a==='lab-add'){ if(!R) return; const s=tstats(), fen=R.fens[ply], h=R.headers||{}; s.lab=[...(s.lab||[]).filter(x=>x.fen!==fen), {fen, pv:(R.an[ply]?.[0]?.pv||[]).slice(0,5), label:`${h.White||'Bianco'} – ${h.Black||'Nero'}, dopo ${ply?R.moves[ply-1].san:'l’inizio'}`, at:Date.now()}].slice(-60); saveStats(s); return toast('Posizione aggiunta al Laboratorio (Il mio maestro)'); }
  if(a==='nav-tactics') return navTo('tactics');
  if(a==='games-review'){ T=null; X=null; view='review'; flipped=false; buildSquares(); renderAll(); return; }
  if(a==='games-import'){ T=null; view='new'; renderAll(); return; }
  if(a==='games-play'){ T=null; X=null; engine.halt(); view='playsetup'; flipped=false; buildSquares(); renderAll(); return; }
  if(a==='games-classic'){ const s=tstats(); return startGame(undefined, null, {tc:'c90', classical:true, elo:Math.max(1320,Math.min(2400,Math.round(((s.model?.tactics?.mu||s.rating||1000)+300)/100)*100))}); }
  if(a.startsWith('games-open:')){ const g=(store.get('games')||[])[+a.slice(11)]; if(g){ loadEntry(g); } return; }
  if(a.startsWith('cause:')){ const [,id,...k]=a.split(':'); return recordCause(id,k.join(':')); }
  if(a.startsWith('enter-')) return enterAct(a);
  if(a.startsWith('play-')) return playAct(a);
  if(a.startsWith('train-')||/^(struct-|mental-|lab-nothreat)/.test(a)) return trainAct(a);
  if(a.startsWith('tour-')) return tourAct(a);
  if(!R) return;
  if(a==='best'||a==='solution'){
    const i = a==='best' ? ply-1 : X.target; const u=R.moves[i]?.bestUci || R.an[i]?.[0]?.pv?.[0]; if(!u) return;
    const mv=playUci(R.fens[i],u); engine.halt();
    X={base:i,fens:[R.fens[i],mv.after],moves:[mv],mode:'best',live:null,result:null,target:i}; sound(mv); afterX(true);
  } else if(a==='retry'){
    const i = X ? X.target : ply-1; engine.halt();
    X={base:i,fens:[R.fens[i]],moves:[],mode:'retry',live:null,result:null,target:i}; afterX(false);
  } else if(a==='hint'){ X.hint=(R.moves[X.target].bestUci||'').slice(0,2)||null; renderBoard(false); }
  else if(a==='exit'){ exitExplore(); }
  else if(a==='key'){ nextKey(); }
  else if(a.startsWith('play-')){ playAct(a); }
  else if(a==='new'){ view='new'; renderPanel(); try{ scrollTo(0,0); }catch{} }
  else if(a==='explain'){ askCoach(''); }
  else if(a==='ask'){ const v=$('ask-in')?.value.trim(); if(v) askCoach(v.slice(0,400)); }
  else if(a==='speak'){ const e=R.exp?.[ply]; if(TTS&&e?.text) TTS.speak(e.text.slice(0,2000)).catch(()=>{}); }
  else if(a==='copy-pgn'){ const txt=annotatedPgn();
    try{ navigator.clipboard.writeText(txt).then(()=>toast('PGN annotato copiato'),()=>showPaste(txt)); }catch{ showPaste(txt); } }
  else if(a==='dl-pgn'){ const nm=((R.headers.White||'bianco')+'-'+(R.headers.Black||'nero')).replace(/[^\w-]+/g,'_').slice(0,60)+'.pgn';
    DL?.save({filename:nm,data:annotatedPgn()}).then(()=>toast('File salvato'),e=>{ if(e?.code!=='declined') toast('Download non riuscito'); }); }
}
$('pbody').addEventListener('click',e=>{ const ng=e.target.closest('[data-nav-go]'); if(ng){ navTo(ng.dataset.navGo); return; } const g=e.target.closest('[data-goto]'); if(g){ setTab('rev'); go(+g.dataset.goto,false); return; } const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });
$('mcoach').addEventListener('click',e=>{ const b=e.target.closest('[data-act]'); if(b) act(b.dataset.act); });
$('mcoach').addEventListener('keydown',e=>{ if(e.target.id==='ask-in'&&e.key==='Enter'){ e.preventDefault(); act('ask'); } });
matchMedia('(max-width:900px)').addEventListener?.('change',()=>{ renderPanel(); drawGraph(); });
$('pbody').addEventListener('keydown',e=>{ if(e.target.id==='ask-in'&&e.key==='Enter'){ e.preventDefault(); act('ask'); } });
function showPaste(txt){ const s=document.querySelector('#pbody .section'); if(!s) return; const ta=document.createElement('textarea'); ta.className='pastebox'; ta.value=txt; ta.readOnly=true; s.appendChild(ta); ta.focus(); ta.select(); toast('Seleziona e copia il testo'); }

/* ---- mosse sulla scacchiera (clic o trascinamento) ---- */
const boardEl=$('board'); let drag=null, promoOpen=false;
function sqFromPoint(x,y){ const r=boardEl.getBoundingClientRect(); const cx=Math.floor((x-r.left)/r.width*8), cy=Math.floor((y-r.top)/r.height*8);
  if(cx<0||cx>7||cy<0||cy>7) return null; const f=flipped?7-cx:cx, rk=flipped?cy:7-cy; return FILES[f]+(rk+1); }
boardEl.addEventListener('pointerdown',e=>{
  if(promoOpen||e.button>0) return;
  if(view==='coords'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq) coordsTap(sq); e.preventDefault(); return; }
  if(view==='enter'){ if(!E||E.c.isGameOver()) return; }
  else if(view==='puzzle'||view==='rush'){
    if(T?.task==='recall'){ if(T.state==='place'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq){ if(!T.brush||T.placed[sq]===T.brush) delete T.placed[sq]; else T.placed[sq]=T.brush; renderBoard(false); } } return; }
    if(T?.task==='struct'||T?.task==='mental'){ if(T.state==='tap'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq){
        if(T.task==='struct'&&!T.Q.multi){ T.marks=new Set([sq]); structCheck(false); } else { T.marks.has(sq)?T.marks.delete(sq):T.marks.add(sq); renderBoard(false); renderPanel(); } } } return; }
    if(T?.task==='vis'||T?.task==='pick'){ if(T.task==='vis'&&T.state==='answer'&&T.q.kind==='where'){ const sq=sqFromPoint(e.clientX,e.clientY); if(sq) visAnswer(sq); } return; }
    if(T?.task==='hawk'){ if(T.state==='tap'){ const sq=sqFromPoint(e.clientX,e.clientY); const pc=sq&&new Chess(T.q.fen).get(sq); if(pc&&pc.type!=='k'){ T.marks.has(sq)?T.marks.delete(sq):T.marks.add(sq); renderBoard(false); } } return; }
    if(!T?.c||(T.state!=='play'&&T.state!=='guess')) return; }
  else if(view==='play'){ if(!P||P.over||P.c.turn()!==P.me) return; } else if(!R||view!=='review') return;
  const sq=sqFromPoint(e.clientX,e.clientY); if(!sq) return;
  if(X?.mode==='retry' && X.moves.length && X.result && !X.result.ok) return; // dopo un tentativo: usa Riprova
  const pos=new Chess(curFen());
  if(SEL && SEL.targets.has(sq)){ tryMove(SEL.from,sq,false); return; }
  const p=pos.get(sq);
  if(p && p.color===pos.turn() && !pos.isGameOver()){
    const ms=pos.moves({square:sq,verbose:true});
    SEL={from:sq,targets:new Set(ms.map(m=>m.to)),caps:new Set(ms.filter(m=>m.captured).map(m=>m.to))};
    renderBoard(false);
    const el=pieceEls[sq]; if(el&&!(TRAIN_BOARD.has(view)&&T?.frozen)){ drag={el,from:sq,id:e.pointerId,moved:false,sx:e.clientX,sy:e.clientY}; try{boardEl.setPointerCapture(e.pointerId);}catch{} }
    e.preventDefault();
  } else if(SEL){ SEL=null; renderBoard(false); }
});
boardEl.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id) return;
  if(!drag.moved && Math.hypot(e.clientX-drag.sx,e.clientY-drag.sy)<5) return;
  drag.moved=true; const r=boardEl.getBoundingClientRect(), s=r.width/8;
  drag.el.classList.add('drag'); drag.el.style.transform=`translate(${(e.clientX-r.left-s/2)/s*100}%,${(e.clientY-r.top-s/2)/s*100}%)`;
});
boardEl.addEventListener('pointerup',e=>{
  if(!drag||e.pointerId!==drag.id) return; const d=drag; drag=null; if(!d.moved) return;
  const sq=sqFromPoint(e.clientX,e.clientY);
  if(sq && SEL && SEL.targets.has(sq)) tryMove(d.from,sq,true); else renderBoard(false);
});
boardEl.addEventListener('pointercancel',()=>{ if(drag){ drag=null; renderBoard(false); } });
function tryMove(from,to,dragged){
  const p=new Chess(curFen()).get(from);
  if(p?.type==='p' && (to[1]==='8'||to[1]==='1')){
    promoOpen=true; const o=document.createElement('div'); o.className='promo';
    o.innerHTML=['q','r','b','n'].map(k=>`<button type="button" data-t="${k}" style="background-image:url('${window.PIECES[p.color+k]}')" aria-label="${{q:'Donna',r:'Torre',b:'Alfiere',n:'Cavallo'}[k]}"></button>`).join('');
    boardEl.appendChild(o);
    o.addEventListener('pointerdown',ev=>ev.stopPropagation());
    o.onclick=ev=>{ const k=ev.target.dataset?.t; o.remove(); promoOpen=false; if(k) applyMove(from,to,k,dragged); else { SEL=null; renderBoard(false); } };
    return;
  }
  applyMove(from,to,undefined,dragged);
}
function applyMove(from,to,promotion,dragged){
  SEL=null;
  if(view==='enter'){ let mv; try{ mv=E.c.move({from,to,promotion}); }catch{ return renderBoard(false); } sound(mv); renderBoard(!dragged); renderPanel(); return; }
  if(view==='puzzle'||view==='rush'){ puzzleMove(from,to,promotion,dragged); return; }
  if(view==='play'){ playMove({from,to,promotion},dragged); return; }
  const fen=curFen(); let mv; try{ mv=new Chess(fen).move({from,to,promotion}); }catch{ renderBoard(false); return; }
  if(!X && R.hist[ply] && R.hist[ply].from===from && R.hist[ply].to===to && (R.hist[ply].promotion||'')===(promotion||'')){ go(ply+1,!dragged); return; }
  if(!X) X={base:ply,fens:[fen],moves:[],mode:'free',live:null,result:null,target:ply};
  X.hint=null; X.fens.push(mv.after); X.moves.push(mv); X.live=null;
  sound(mv);
  if(X.mode==='retry' && X.moves.length===1){ X.result={pending:true}; tab='rev'; renderBoard(!dragged); renderPanel(); updateControls(); judgeRetry(X); return; }
  if(X.mode!=='free'){ X.mode='free'; X.result=null; }
  afterX(!dragged);
}
async function judgeRetry(myX){
  const i=myX.target, m=R.moves[i], lines=R.an[i]||[], mv=myX.moves[0];
  const uci=mv.from+mv.to+(mv.promotion||''), played=R.hist[i]; const wb=winOf(lines[0].s);
  const done=(cls,ok,msg)=>{ if(X!==myX) return; X.result={cls,ok,msg}; renderBoard(false); renderPanel(); updateControls(); startLive(); };
  if(uci===played.from+played.to+(played.promotion||'')) return done(m.cls,false,'È la mossa giocata in partita. Prova un’altra mossa.');
  let wa=null;
  if(uci===lines[0].pv[0]) wa=wb; else { const ln=lines.find(l=>l.pv[0]===uci); if(ln) wa=winOf(ln.s); }
  if(wa===null){
    const p=new Chess(mv.after);
    if(p.isCheckmate()) wa=100; else if(p.isGameOver()) wa=50;
    else {
      const ok=await ensureEngine(s=>{ if(X===myX){ X.result={pending:true,msg:s}; renderPanel(); } });
      if(X!==myX) return; if(!ok) return done('good',false,'Il motore non è disponibile su questo dispositivo.');
      const res=await engine.search(mv.after,'go depth 18 movetime 5000');
      if(X!==myX||!res||!res.length) return;
      wa=100-winOf(res[0].s);
    }
  }
  const loss=Math.max(0,wb-wa);
  const cls = uci===lines[0].pv[0]?'best': loss<=2?'excellent': loss<=5?'good': loss<=10?'inaccuracy': loss<=20?'mistake':'blunder';
  const ok = cls==='best'||cls==='excellent';
  done(cls, ok, ok?'Ben fatto, hai trovato una mossa forte.':(loss<m.loss-2?'Meglio della mossa giocata, ma c’è di più. Riprova.':'Non è la mossa giusta. Riprova.'));
}

/* ---- analisi dal vivo durante l'esplorazione ---- */
let liveT=0;
async function startLive(){
  if(!X) return; const myX=X, fen=curFen();
  if(new Chess(fen).isGameOver()){ X.live={over:true}; renderLive(); renderEvalBar(); return; }
  if(!engine.w){
    X.live={loading:true}; renderLive();
    const ok=await ensureEngine(s=>{ if(X===myX&&curFen()===fen){ X.live={loading:true,msg:s}; renderLive(); } });
    if(!ok||X!==myX||curFen()!==fen) return;
  }
  X.live={depth:0,lines:[],fen}; renderLive();
  engine.search(fen,'go depth 24 movetime 30000',(d,lines)=>{
    if(X!==myX||curFen()!==fen) return; X.live={depth:d,lines,fen};
    const now=performance.now(); if(now-liveT>200){ liveT=now; renderLive(); liveVisuals(); }
  }).then(lines=>{ if(lines&&lines.length&&X===myX&&curFen()===fen){ X.live={depth:lines[0].d,lines,fen,done:true}; renderLive(); liveVisuals(); } });
}
function liveVisuals(){
  const top=X?.live?.lines?.[0];
  $('arrows').innerHTML = top?.pv?.[0] && (X.mode!=='retry'||(X.result&&!X.result.pending)) ? arrowSVG(top.pv[0].slice(0,2),top.pv[0].slice(2,4),'var(--arrow-live)') : '';
  renderEvalBar(); updateControls();
}

$('c-first').onclick=()=>go(0);
$('c-prev').onclick=()=>{ if(X) undoX(); else go(ply-1); };
$('c-next').onclick=()=>{ if(X) return xNext(); if(tab==='sum'&&ply===0) setTab('rev'); go(ply+1); };
$('c-last').onclick=()=>go(R.moves.length);
$('c-flip').onclick=()=>{flipped=!flipped;renderAll();};
$('btn-new').onclick=()=>{ if(view==='progress') return; if(X){X=null;engine.halt();} view='new'; renderPanel(); };
document.querySelectorAll('.tab').forEach(b=>b.onclick=()=>{ if(X&&b.dataset.tab==='sum'){ X=null; engine.halt(); renderBoard(false); updateControls(); } setTab(b.dataset.tab); });
addEventListener('keydown',e=>{ if(view!=='review'||!R||/TEXTAREA|INPUT/.test(e.target.tagName)) return;
  if(e.key==='ArrowRight'){ e.preventDefault(); if(X) return xNext(); if(tab==='sum') setTab('rev'); go(ply+1); }
  else if(e.key==='ArrowLeft'){ e.preventDefault(); if(X) undoX(); else go(ply-1); }
  else if(e.key==='Escape'&&X){ exitExplore(); }
  else if(e.key==='Home'){ go(0); } else if(e.key==='End'){ go(R.moves.length); }
  else if(e.key==='f'){ flipped=!flipped; renderAll(); } });
let rz; addEventListener('resize',()=>{clearTimeout(rz);rz=setTimeout(drawGraph,80);});
renderSoundBtn();
window.__back=()=>{
  if(PAGES[view]&&view!=='home'){ navTo('home'); return true; }
  if(view==='review'&&!X&&tab!=='rev'){ navTo('maestro'); return true; }
  if(view==='enter'){ view='new'; flipped=false; buildSquares(); renderAll(); return true; }
  if(document.querySelector('.warnbox')){ document.querySelector('.warnbox').remove(); return true; }
  if(promoOpen) return true;
  if(TRAIN_BOARD.has(view)||(view==='train'&&T?.sub)){ trainAct('train-hub'); return true; }
  if(view==='train'){ view='review'; flipped=false; buildSquares(); renderAll(); return true; }
  const ov=document.querySelector('.gameover'); if(ov){ ov.remove(); return true; }
  if(view==='play'){ if(P&&!P.over) return true; view='review'; flipped=false; buildSquares(); renderAll(); return true; }
  if(view==='new'||view==='playsetup'){ if(P&&!P.over&&view==='playsetup'){ view='play'; flipped=P.me==='b'; buildSquares(); renderAll(); return true; } view='review'; flipped=false; buildSquares(); renderAll(); return true; }
  if(view==='progress') return true;
  if(X){ exitExplore(); return true; }
  if(tab==='rev'){ setTab('sum'); try{ scrollTo(0,0); }catch{} return true; }
  return false;
};

/* ---- avvio: ultima partita analizzata, altrimenti l'esempio ---- */
(async()=>{
  renderAll();
  await openingsReady;
  const last=store.get('last');
  try{
    if(last&&last.pgn&&last.an) R=buildReview(last.pgn,last.an,{label:last.label},last.pm);
  }catch{R=null}
  if(!R){ const s=JSON.parse($('sample').textContent); R=buildReview(s.pgn,s.an,{label:'NNUE completo · prof. 22 · esempio',demo:true}); }
  view='home'; renderAll();
  // prepara Stockfish in sottofondo: quando tocchi "Analizza" è già pronto
  const pre=()=>{ const inApp=location.host==='app.sf19.local';
    if(prefs.engine==='lite' || inApp) getPool(prefs.engine).catch(()=>{});
    else idbGet('sf19-full-v1').then(b=>{ if(b) getPool('full').catch(()=>{}); }); };
  setTimeout(()=>{ if(window.requestIdleCallback) requestIdleCallback(pre,{timeout:2000}); else pre(); }, 800);
})();
