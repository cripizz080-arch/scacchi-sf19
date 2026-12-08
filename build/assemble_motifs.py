import json,glob,hashlib,collections
seen=set(); out=[]
for f in sorted(glob.glob('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/build/motifs-[0-9].jsonl')):
    for line in open(f):
        try: d=json.loads(line)
        except: continue
        key=d['fen'].split(' ')[0]+d['fen'].split(' ')[1]
        if key in seen: continue
        seen.add(key); d['id']='m'+hashlib.sha1(key.encode()).hexdigest()[:8]; d['themes']=[d['kind']]; d.pop('motifs',None); out.append(d)
json.dump(out,open('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/motifs.json','w'),separators=(',',':'))
print(len(out),'esercizi a tema:',dict(collections.Counter(d['kind'] for d in out)))
