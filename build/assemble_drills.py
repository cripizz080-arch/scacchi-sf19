import json,glob,hashlib,collections
seen=set(); out=[]
TH={'mate1':['mate','mateIn1'],'free':['hanging'],'save':['defend']}
for f in sorted(glob.glob('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/build/drills-[0-9].jsonl')):
    for line in open(f):
        try: d=json.loads(line)
        except: continue
        key=d['fen'].split(' ')[0]+d['fen'].split(' ')[1]
        if key in seen: continue
        seen.add(key); d['id']='d'+hashlib.sha1(key.encode()).hexdigest()[:8]; d['themes']=TH[d['kind']]; d.pop('target',None); out.append(d)
json.dump(out,open('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/drills.json','w'),separators=(',',':'))
print(len(out),'esercizi:',dict(collections.Counter(d['kind'] for d in out)))
