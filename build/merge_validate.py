# Applica i risultati della validazione ai file degli esercizi (dai backup originali in data_backup/).
# - aggiunge d (difficoltà stimata) e le soluzioni alternative valide trovate da Stockfish (mai rimossa la principale)
# - mette in quarantena (bad: motivo) gli esercizi con soluzione sbagliata, tema non presente o minaccia non reale:
#   restano nel file, ma l'app non li propone
# - toglie dalle difese accettate quelle che Stockfish considera perdenti
# - segna i doppioni (dup: true) dopo il primo
import json, glob, collections
R = {}
for f in glob.glob('val-*.jsonl'):
    for l in open(f):
        r = json.loads(l); R[(r['f'], r['i'])] = r
report = {'totale': 0, 'quarantena': collections.Counter(), 'alternative_aggiunte': 0, 'difese_tolte': 0, 'doppioni': 0, 'tema_riclassificato': 0, 'difficolta_scostamento': 0, 'per_file': {}}
seen = {}
QUAR = {'wrong-solution': 'soluzione sbagliata', 'wrong-continuation': 'seguito sbagliato', 'invalid': 'posizione o mosse non valide', 'weak-threat': 'minaccia non reale', 'game-over': 'partita già finita', 'calc-line-mismatch': 'variante incoerente'}
for f in ['puzzles', 'drills', 'motifs', 'threats', 'calc', 'lines']:
    data = json.load(open(f'data_backup/{f}.json'))
    st = collections.Counter()
    for i, x in enumerate(data):
        r = R.get((f, i)); report['totale'] += 1
        if not r: st['non_validato'] += 1; continue
        flags = [z.split(':')[0] for z in r['flags']]
        if 'd' in r: x['d'] = r['d']
        if 'difficulty-mismatch' in flags: report['difficolta_scostamento'] += 1
        q = next((QUAR[z] for z in flags if z in QUAR), None)
        if not q and 'theme-mismatch' in flags:
            kind = x.get('kind'); mot = r.get('motifs') or []
            alt = next((m for m in ['fork', 'pin', 'skewer', 'discovered', 'doubleCheck'] if m in mot), None)
            if kind in ('fork', 'pin', 'skewer', 'discovered', 'doubleCheck') and alt:
                x['kind'] = alt; x['themes'] = [alt]; report['tema_riclassificato'] += 1; st['riclassificati'] += 1
            else: q = 'tema dichiarato non presente'
        if q: x['bad'] = q; report['quarantena'][q] += 1; st['quarantena'] += 1
        if f == 'threats':
            badacc = [z.split(':')[1] for z in r['flags'] if z.startswith('bad-accept:')]
            if badacc:
                x['accept'] = [a for a in x.get('accept', []) if a not in badacc or a == x['moves'][0]]; report['difese_tolte'] += len(badacc)
        elif r.get('alts') and f != 'lines':
            acc = list(dict.fromkeys((x.get('accept') or [x['moves'][0] if f != 'puzzles' else x['moves'][1]]) + r['alts']))
            before = len(x.get('accept') or [])
            x['accept'] = acc; report['alternative_aggiunte'] += max(0, len(acc) - max(before, 1)); st['con_alternative'] += 1
        k = (f if f in ('lines',) else 'ex', r.get('key'))
        if r.get('key'):
            if k in seen: x['dup'] = True; report['doppioni'] += 1; st['doppioni'] += 1
            else: seen[k] = (f, i)
    json.dump(data, open(f'../app/{f}.json', 'w'), separators=(',', ':'), ensure_ascii=False)
    report['per_file'][f] = {'esercizi': len(data), **st}
report['quarantena'] = dict(report['quarantena'])
json.dump(report, open('validation_report.json', 'w'), indent=1, ensure_ascii=False)
print(json.dumps(report, ensure_ascii=False, indent=1))
