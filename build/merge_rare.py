# Unisce gli esercizi generati (rare2-*.jsonl) ai set dell'Accademia e alle varianti di calcolo, senza doppioni.
import json, glob, collections, os
learn = json.load(open('../app/learn.json'))
lines = json.load(open('../app/lines.json'))
key = lambda f: ' '.join(f.split(' ')[:2])
have = {key(x['fen']) for t in learn['tactic'].values() for x in t} | {key(x['fen']) for x in lines}
haveS = {key(x['fen']) for t in learn['strategy'].values() for x in t}
added = collections.Counter(); addedLines = 0
for f in sorted(glob.glob(os.environ.get('SRC','rare2')+'-*.jsonl')):
    for l in open(f):
        r = json.loads(l); k = key(r['fen'])
        if r['kind'] == 'tactic':
            if k in have: continue
            have.add(k); plies = len(r['moves'])
            item = {'id': 'G' + str(abs(hash(k)) % 10**9), 'fen': r['fen'], 'moves': r['moves'], 'accept': [], 'd': 800 + 100 * plies}
            for t in r['topics']:
                learn['tactic'].setdefault(t, []).append(item); added[t] += 1
            if plies >= 3:
                side = r['fen'].split(' ')[1]
                lines.append({'fen': r['fen'], 'line': r['moves'], 'plies': plies, 'mate': False, 'side': side, 'gen': 'selfplay'}); addedLines += 1
        else:
            if k in haveS: continue
            haveS.add(k)
            for t in r['tags']:
                learn['strategy'].setdefault(t, []).append({'fen': r['fen'], 'moves': r['moves'], 'accept': r['accept'], 's': r['s'], 'pv': r['pv']}); added['strategia:' + t] += 1
for k in learn['tactic']: learn['tactic'][k].sort(key=lambda x: x.get('d', 900))
json.dump(learn, open('../app/learn.json', 'w'), separators=(',', ':'), ensure_ascii=False)
json.dump(lines, open('../app/lines.json', 'w'), separators=(',', ':'))
print('aggiunti', dict(added), 'varianti di calcolo', addedLines)
print('totali', {k: len(v) for k, v in learn['tactic'].items()}, {k: len(v) for k, v in learn['strategy'].items()})
