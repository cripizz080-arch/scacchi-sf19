// Profilo costruito sulle tue partite vere: dove sbagli (fase), come sbagli (calcolo o strategia, pezzi in presa, matti)
// e quali motivi tattici ti sfuggono. Da qui gli allenamenti personalizzati.
const KIND_OF = { fork: 'fork', pin: 'pin', skewer: 'skewer', discovered: 'discovered', doubleCheck: 'discovered', backrank: 'backrank', mate: 'mate1' };

/**
 * @param {{kind:'calc'|'strategy', code:string, phase:string, motifs:string[]}[]} errs errori (sbagli e sviste) delle tue partite
 * @param {number} games numero di partite analizzate
 */
export function gameProfile(errs, games) {
  const n = errs.length;
  const count = f => errs.filter(f).length;
  const calc = count(e => e.kind === 'calc'), strategy = n - calc;
  const phases = { open: count(e => e.phase === 'open'), mid: count(e => e.phase === 'mid'), end: count(e => e.phase === 'end') };
  const blunders = count(e => ['hangs', 'allowsMate', 'allowsMateLine', 'allowsTactic'].includes(e.code));
  const missed = count(e => ['missedMate', 'missedTactic', 'missedMaterial'].includes(e.code));
  const mot = {};
  for (const e of errs) if (e.code === 'missedTactic' || e.code === 'missedMate') for (const m of e.motifs) mot[m] = (mot[m] || 0) + 1;
  const motifs = Object.entries(mot).sort((a, b) => b[1] - a[1]).map(([m, k]) => ({ m, n: k }));
  // piano: dalle cause più frequenti all'allenamento che le corregge
  const plan = [];
  if (blunders) plan.push({ w: blunders * 1.3, skill: 'threat', why: `${blunders} ${blunders === 1 ? 'volta' : 'volte'} hai lasciato all’avversario una tattica o un pezzo in presa` });
  if (blunders) plan.push({ w: blunders, skill: 'hawk', why: 'guardare tutti i pezzi in presa prima di muovere' });
  if (missed) plan.push({ w: missed * 1.1, skill: 'line', why: `${missed} ${missed === 1 ? 'volta' : 'volte'} c’era una tattica o un matto che non hai visto fino in fondo` });
  if (strategy) plan.push({ w: strategy * 0.8, skill: 'eval', why: `${strategy} ${strategy === 1 ? 'errore' : 'errori'} di strategia: allena il giudizio sulla posizione` });
  if (strategy) plan.push({ w: strategy * 0.6, skill: 'cands', why: 'confrontare più mosse prima di scegliere' });
  if (phases.end >= Math.max(2, n * 0.25)) plan.push({ w: phases.end, skill: 'convert', why: `${phases.end} ${phases.end === 1 ? 'errore' : 'errori'} nel finale` });
  plan.sort((a, b) => b.w - a.w);
  const skills = [...new Set(plan.map(p => p.skill))];
  const kinds = [...new Set(motifs.map(x => KIND_OF[x.m]).filter(Boolean))];
  return { games, n, perGame: games ? n / games : 0, calc, strategy, phases, blunders, missed, motifs, skills, kinds, plan: plan.filter((p, i) => plan.findIndex(q => q.skill === p.skill) === i).slice(0, 3) };
}
