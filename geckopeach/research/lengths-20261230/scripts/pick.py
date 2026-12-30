"""Readers and sentences of the test, by chance: 20 women and 20 men who are in no other part of this work, 5 sentences each.   python3 pick.py <test .pkl glob> <out prefix> <other .pkl globs, their readers are left out>"""
import glob, json, pickle, sys, numpy as np; from train import sex_of
L = lambda g: [r for a in g.split(',') for f in sorted(glob.glob(a)) for r in pickle.load(open(f, 'rb'))]
R = L(sys.argv[1]); no = {r['reader'] for r in L(sys.argv[3])}; S = {n: g for n, g in sex_of(R).items() if n not in no}; rng = np.random.default_rng(20261230); by = {}
for r in R: by.setdefault(r['reader'], []).append(r)
sx, T = {}, {'F': {}, 'M': {}}; keep = []
for g in 'FM':
    n = sorted(a for a in S if S[a] == g and len(by[a]) >= 5)
    for a in rng.permutation(n)[:20]:
        a = str(a); sx[a] = g
        for i in rng.permutation(len(by[a]))[:5]: r = by[a][i]; keep.append(r); T[g][r['id']] = r['text']
    print(g, len(n), 'readers with 5 sentences,', sum(v == g for v in sx.values()), 'taken')
json.dump(sx, open(sys.argv[2] + '-sex.json', 'w')); [json.dump(T[g], open(f'{sys.argv[2]}-{g}.json', 'w')) for g in 'FM']; json.dump({**T['F'], **T['M']}, open(sys.argv[2] + '.json', 'w')); pickle.dump(keep, open(sys.argv[2] + '-r.pkl', 'wb')); print('readers left out because of another part:', len(no & set(by)))
