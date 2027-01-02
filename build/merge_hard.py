# Unisce i pezzi verificati da genhard.mjs in app/hard.json (Sfida avanzata).
import json, sys, glob
parts = sorted(glob.glob(sys.argv[1] + '/h*.json'))
out, seen = [], set()
for p in parts:
    for x in json.load(open(p)):
        if x['id'] in seen: continue
        seen.add(x['id'])
        out.append({k: x[k] for k in ('id', 'fen', 'moves', 'accept', 'd', 'topics', 'tags', 'cx', 'v')})
out.sort(key=lambda x: x['d'])
json.dump(out, open(sys.argv[2], 'w'), separators=(',', ':'), ensure_ascii=False)
print(len(out), 'puzzle in', sys.argv[2])
