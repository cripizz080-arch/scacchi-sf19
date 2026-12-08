import json,glob,hashlib,collections
A='/tmp/claude-0/-home-user/5bc8b060-d45f-5680-8fc2-de9ddc8dbea5/scratchpad'
for pat,outn,pre in [('threats-[0-9].jsonl','threats.json','t'),('calc-[0-9].jsonl','calc.json','c')]:
    seen=set(); out=[]
    for f in sorted(glob.glob(A+'/build/'+pat)):
        for line in open(f):
            try: d=json.loads(line)
            except: continue
            key=d['fen']+(d.get('setupMove') or '')+''.join(d.get('line',[]))
            if key in seen: continue
            seen.add(key); d['id']=pre+hashlib.sha1(key.encode()).hexdigest()[:8]; out.append(d)
    json.dump(out,open(A+'/app/'+outn,'w'),separators=(',',':'))
    print(outn,len(out), dict(collections.Counter((d.get('task') or ('matto' if d.get('mate') else 'materiale'))+str(len(d.get('line',[]))) for d in out)))
