# Unisce i pezzi prodotti da genlab.mjs in app/lab.json, senza doppioni.
import json, sys
cond, cand, seen = [], [], set()
for f in sys.argv[2:]:
    d = json.load(open(f))
    for x in d['cond']:
        if x['id'] in seen: continue
        seen.add(x['id'])
        for e in x['ess']: e['em'] = round(e['em']); e['pv'] = e['pv'][:5]
        cond.append(x)
    for x in d['cand']:
        if x['id'] in seen: continue
        t = next(o for o in x['opts'] if o.get('tempt'))
        if len(t['u']) == 5 and t['u'][4] != 'q': continue  # niente sottopromozioni come trappola
        seen.add(x['id']); cand.append(x)
json.dump({'v': 1, 'engine': 'Stockfish 19 (NNUE completo), profondità 13', 'cond': cond, 'cand': cand}, open(sys.argv[1], 'w'), separators=(',', ':'))
print(len(cond), len(cand))
