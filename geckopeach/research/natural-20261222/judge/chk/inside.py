#!/usr/bin/env python3
"""C1: inside a system (rating of a file, means of the system and of the sentence taken away), own code, saved scores and fresh ones.   python3 inside.py"""
import warnings; warnings.filterwarnings('ignore')
from recompute import *
def rest(a, s, i):
    X = np.c_[np.eye(s.max() + 1)[s], np.eye(i.max() + 1)[i]]; return a - X @ np.linalg.lstsq(X, a, rcond=None)[0]
def load(g, base):
    L = json.load(open(f'{base}/lists/{g}.json')); J = json.load(open(f'{base}/scores/{g}.json')); R = [(f[1], f[2], f[3], parts(J[k])) for f in L['files'] for k in [f'{g}/{f[1]}__{f[2]}.wav'] if k in J and f[1] != ('R' if g[:4] == '2021' else 'A')]
    s, i = (np.unique([r[j] for r in R], return_inverse=True)[1] for j in (0, 1)); return s, rest(np.array([r[2] for r in R]), s, i), rest(np.array([r[3] for r in R]), s, i)
F = {'ear': lambda X: X.mean(1), 'utmos': lambda X: X[:, 3], 'no utmos': lambda X: X[:, :3].mean(1), 'fault7+utmos only': lambda X: X[:, 2:].mean(1), 'even': lambda X: X[:, :3].sum(1) + X[:, 3] / 4, 'near6': lambda X: X[:, 0], 'near9': lambda X: X[:, 1], 'fault7': lambda X: X[:, 2]}
r = np.random.default_rng(1)
for n, gs, base in (('open English', ['2008', '2009', '2010', '2011', '2013'], B), ('2012', ['2012'], B), ('2021 2023', ['2021', '2023'], B), ('fresh old English', ['2008arc', '2009ES1', '2010ES1', '2010ES3', '2012b'], H), ('fresh Mandarin', ['2008zh', '2009MH', '2010MH1'], H), ('fresh new', ['2021ss', '2023fs'], H)):
    gs = [g for g in gs if os.path.exists(f'{base}/scores/{g}.json')]
    if not gs: continue
    T = [load(g, base) for g in gs]; IX = [[r.integers(0, t[0].max() + 1, t[0].max() + 1) for t in T] for _ in range(200)]; o = {}
    def c(f, ix=None): return np.mean([np.corrcoef(-f(x[j]), y[j])[0, 1] for q, (s, y, x) in enumerate(T) for j in [np.arange(len(s)) if ix is None else np.concatenate([np.flatnonzero(s == a) for a in ix[q]])]])
    b = {k: np.array([c(f, i) for i in IX]) for k, f in F.items()}; print('%-18s files %4d  ' % (n, sum(len(t[0]) for t in T)) + '  '.join('%s %.2f (minus ear %+.2f +- %.2f)' % (k, c(f), c(f) - c(F['ear']), (b[k] - b['ear']).std()) for k, f in F.items()))
