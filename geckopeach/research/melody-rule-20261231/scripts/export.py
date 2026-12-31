"""The numbers of the correction in the units of the engine.   python3 export.py <table prefix of dev> <m.npy> <numbers.json> <out .json>
In the table all melodies have the width of the readers of dev.clean; the engine has its own, so the numbers are divided by that factor. p: for the present melody (amounts 0.5 and 1). mp: for the middle of the present melody and the mean of 32 drawings (amount 1); own, mean, shift: how this middle is made."""
import json, sys, numpy as np; from arms import *
T, names, X, use = table_of(sys.argv[1]); M = np.load(sys.argv[2]); J = json.load(open(sys.argv[3])); raw = T.today('p'); B = bases(T, M, use); p = B['p']; g = T.g[T.i]; O = {}; r = lambda x: round(float(x), 3)
for q, who in (('F', 'woman'), ('M', 'man')):
    k = g == q; o = T.o[k] > 0; f = T.width[q] / np.std(raw[k][o]); u = use & k; oo = T.o[u] > 0; O[who] = {}
    for b, amounts in (('p', (.5, 1)), ('mp', (1,))):
        c = dict(zip(names, np.array(J[b][q]) / f)); e = O[who][b] = {}; v = raw[u]
        if b == 'mp': A = np.stack([raw[u][oo], M[u][oo], np.ones(oo.sum())], 1).astype(float); t = (B['mp'][u][oo] - p[u][oo].mean()) / f + raw[u][oo].mean(); w, res = np.linalg.lstsq(A, t.astype(float), rcond=None)[:2]; print('error of the middle', (res / len(t)) ** .5); e.update(own=r(w[0]), mean=r(w[1]), shift=r(w[2])); v = raw[u] * w[0] + M[u] * w[1] + w[2]
        e.update(start=[r(c[f'start {i}']) for i in (1, 2, 3)], afterComma=[0, r(c['after comma 2']), r(c['after comma 3'])], beforeComma=r(c['before comma 1']), end=r(c['end 1']), line=r(c['line of a part']), endMove=r(c['end: movement']), strong=r(c['strong']), strongMove=r(c['strong: movement']), otherMove=r(c['other: movement']), middle=r(v[oo].mean()))
        for a in amounts: d = v + a * (X[u] @ np.array([c[n] for n in names])); e['%g' % a] = dict(wide=r(v[oo].std() / d[oo].std()), down=r(d[oo].mean() - v[oo].mean()))
        print(who, b, 'factor', f, e)
json.dump(O, open(sys.argv[4], 'w'), indent=1)
