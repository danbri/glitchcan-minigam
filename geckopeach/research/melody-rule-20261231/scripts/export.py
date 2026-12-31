"""The numbers of the correction in the units of the engine.   python3 export.py <table prefix of dev> <m.npy> <numbers.json> <arms of p: 0.5,1> <out .json>
In the table all melodies have the width of the readers of dev.clean; the engine has its own, so the numbers are divided by that factor."""
import json, sys, numpy as np; from arms import *
T, names, X, use = table_of(sys.argv[1]); J = json.load(open(sys.argv[3])); raw = T.today('p'); p = T.same(raw); g = T.g[T.i]; O = {}
for q, who in (('F', 'woman'), ('M', 'man')):
    k = g == q; o = T.o[k] > 0; f = T.width[q] / np.std(raw[k][o]); c = dict(zip(names, np.array(J['p'][q]) / f)); u = use & k; v = raw[u]; oo = T.o[u] > 0; r = lambda x: round(float(x), 3)
    O[who] = dict(start=[r(c[f'start {i}']) for i in (1, 2, 3)], afterComma=[0, r(c['after comma 2']), r(c['after comma 3'])], beforeComma=r(c['before comma 1']), end=r(c['end 1']), line=r(c['line of a part']), endMove=r(c['end: movement']), strong=r(c['strong']), strongMove=r(c['strong: movement']), otherMove=r(c['other: movement']), middle=r(v[oo].mean()))
    for a in map(float, sys.argv[4].split(',')): d = v + a * (X[u] @ np.array([c[n] for n in names])); O[who]['%g' % a] = dict(wide=r(v[oo].std() / d[oo].std()), down=r(d[oo].mean() - v[oo].mean()))
    print(who, 'factor', f, O[who])
json.dump(O, open(sys.argv[5], 'w'), indent=1)
