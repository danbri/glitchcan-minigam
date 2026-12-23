"""Paired differences of `ear` x 100 between folders that gate/score.py scored.  python3 pairs.py <folder> <base folder> [...pairs]"""
import json, sys, numpy as np
g = lambda d: {k: np.array(v['v'][0]) * 100 for k, v in json.load(open(d + '/score.json')).items()}
for a, b in zip(sys.argv[1::2], sys.argv[2::2]):
    A, B = g(a), g(b); I = sorted(set(A) & set(B)); w = lambda v: np.r_[v, v.mean()]; X, Y = (np.array([w(q[i]) for i in I]) for q in (A, B)); D = X - Y; n = len(I)
    print(f'{a.split("/")[-1]} - {b.split("/")[-1]}  n={n}  ear {X[:, 4].mean():.1f} and {Y[:, 4].mean():.1f}, paired', ' '.join('%s %+.1f +- %.1f' % (k, m, s) for k, m, s in zip(('near6', 'near9', 'fault7', 'utmos', 'EAR'), D.mean(0), D.std(0, ddof=1) / n ** .5)))
