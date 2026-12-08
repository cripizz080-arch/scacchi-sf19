import json,glob,hashlib
seen=set(); out=[]
for f in sorted(glob.glob('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/build/puzzles-[0-9].jsonl')):
    for line in open(f):
        try: p=json.loads(line)
        except: continue
        key=p['fen'].split(' ')[0]+p['moves'][0]
        if key in seen or len(p['moves'])<2: continue
        seen.add(key); p['id']=hashlib.sha1(key.encode()).hexdigest()[:8]; out.append(p)
out.sort(key=lambda p:p['rating'])
json.dump(out,open('/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad/app/puzzles.json','w'),separators=(',',':'))
import collections
print(len(out),'puzzle; difficoltà:',collections.Counter(p['rating']//300*300 for p in out).most_common(),'; temi:',collections.Counter(t for p in out for t in p['themes'] if not t.startswith('mateIn')).most_common())
