import json,glob,collections
R=[json.loads(l) for f in glob.glob('audit-*.jsonl') for l in open(f)]
L=json.load(open('../app/learn.json'))
src={}
for t,arr in L['tactic'].items():
  for x in arr: src.setdefault(x['fen'],(x.get('id',''),[]))[1].append(t)
def ok(r): return r['sameBest'] and r['b']>=200 and (r['b']-r['s2']>=150)
c=collections.Counter(); bad=collections.Counter(); bt=collections.Counter(); tt=collections.Counter()
for r in R:
  i,ts=src[r['fen']]; kind='gen' if i.startswith('G') else 'db'
  c[kind]+=1
  for t in ts: tt[t]+=1
  if not ok(r):
    bad[kind]+=1
    for t in ts: bt[t]+=1
print('totale',len(R),dict(c),'non tattici',dict(bad))
print('motivi:', dict(collections.Counter(('soluzione diversa' if not r['sameBest'] else 'vantaggio <2' if r['b']<200 else 'non unica') for r in R if not ok(r))))
print('per tema (tenuti/totale):', {t:f"{tt[t]-bt[t]}/{tt[t]}" for t in tt})
def ok2(r):
  if not r['sameBest'] or r['b']<200: return False
  if r['b']>9000 and r['s2']>9000: return True          # più matti: va bene
  return r['s2']<150 or r['b']-r['s2']>=300
k=[r for r in R if ok2(r)]
print('\nCRITERIO 2: tenuti',len(k),'di',len(R))
bt=collections.Counter()
for r in R:
  if not ok2(r):
    for t in src[r['fen']][1]: bt[t]+=1
print({t:f"{tt[t]-bt[t]}/{tt[t]}" for t in tt})
for r in R:
  if r['fen'].startswith('2rqkb1r/1p2npp1/p3bP1p'): print('ESEMPIO fxe7:', r)
import random; random.seed(1)
print('campione scartati:'); [print(' ',r['sol'],r['best'],r['b'],r['s2'],src[r['fen']][1]) for r in random.sample([r for r in R if not ok2(r)],8)]
def ok3(r):
  if not r['sameBest'] or r['b']<200: return False
  if r['b']>9000: return r['s2']>9000 or r['s2']<=150   # matto: altri matti ok, altrimenti le altre mosse non vincono
  return r['s2']<=100
k=[r for r in R if ok3(r)]
print('\nCRITERIO 3 (rigoroso): tenuti',len(k),'di',len(R))
bt=collections.Counter()
for r in R:
  if not ok3(r):
    for t in src[r['fen']][1]: bt[t]+=1
print({t:f"{tt[t]-bt[t]}/{tt[t]}" for t in tt})
print('db tenuti', sum(1 for r in k if not src[r['fen']][0].startswith('G')), 'gen tenuti', sum(1 for r in k if src[r['fen']][0].startswith('G')))
json.dump(sorted(r['fen'] for r in k), open('tac_keep.json','w'))
