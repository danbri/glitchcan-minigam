"""Texts of the new readers for the engine, women and men apart.   python3 newtexts.py <folder of readers.py> <table prefix>
  -> <folder>/one-F.json, one-M.json: statements that are alone in their recording, { number in the table: text }; par-F.json, par-M.json: whole paragraphs with 4 to 12 sentences, { "reader paragraph": text }"""
import collections, json, sys; from tables import Table; from measures import kind
d, t = sys.argv[1:3]; T = Table(t); n = collections.Counter(q['id'] for q in T.S); O = {g: {} for g in 'FM'}; P = {g: {} for g in 'FM'}
for j, q in enumerate(T.S):
    if T.g[j] in 'FM' and n[q['id']] == 1 and kind(q) == '.' and T.first[j + 1] - T.first[j] >= 2: O[T.g[j]][j] = ' '.join(w + e for w, e in zip(q['words'], q['ends']))
A = collections.defaultdict(dict); X = {v['id']: (v['speaker_id'], v['text_normalized']) for o in json.load(open(d + '/ids.json')) for v in o['rows']}; S = collections.Counter()
for q in T.S: S[q['id']] += 1
for i, (r, x) in X.items(): A[r, i.rsplit('_', 1)[0]][int(i.rsplit('_', 1)[1])] = (i, x)
for (r, p), v in A.items():
    k = sorted(v); m = sum(S[v[z][0]] for z in k); g = T.sex.get(r)
    if g and 4 <= m <= 12 and all(S[v[z][0]] for z in k): P[g][f'{r} {p}'] = ' '.join(v[z][1] for z in k)
for g in 'FM': json.dump(O[g], open(f'{d}/one-{g}.json', 'w')); json.dump(P[g], open(f'{d}/par-{g}.json', 'w')); print(g, sum(v == g for v in T.sex.values()), 'readers', len(O[g]), 'statements alone', len(P[g]), 'paragraphs')
