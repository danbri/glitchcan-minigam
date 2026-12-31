"""The arms of ../README.md for a table.   python3 arms.py fit <table prefix of dev> <m.npy of dev> <numbers.json>          fits the correction for p, m and their middle (mp)
  python3 arms.py make <table prefix> <m.npy> <numbers.json> <out folder>      -> <out>/<arm>.npy, semitones, all rows; questions = p; null = p, 0.05 semitones higher: a change that nobody hears"""
import json, os, sys, numpy as np; from tables import Table; from rule import *
KEEP = os.environ.get('KEEP', os.path.dirname(os.path.abspath(__file__)) + '/../data/positions.json')
def like(T, y, p, use):
    """y in the statements with the middle and the spread of p; questions stay p"""
    out = p.copy(); g = T.g[T.i]
    for q in 'FM': k = use & (g == q); o = T.o[k] > 0; out[k] = (y[k] - y[k][o].mean()) * p[k][o].std() / y[k][o].std() + p[k][o].mean()
    return out
def bases(T, m, use): p = T.same(T.today('p')); m = like(T, m, p, use); return dict(p=p, m=m, mp=like(T, (m + p) / 2, p, use))
def numbers(T, y, X, use, half=None):
    g = T.g[T.i]; C = {}
    for q in 'FM': W = sorted(n for n in T.who if T.sex[n] == q); C[q] = fit(X, T.y - y, weights(T, use, W if half is None else W[half::2]))[0]
    return C
def table_of(prefix): T = Table(prefix); names = json.load(open(KEEP)); N, X, use, K = positions(T, [n for n in names if n not in BASE]); return T, names, X[:, :, [N.index(n) for n in names]], use
BASE = 'start 1,start 2,start 3,after comma 1,after comma 2,after comma 3,before comma 1,before comma 2,end 1,end 2,end 3,line,line of a part,comma: movement,end: movement,end 2: movement,strong,strong: movement,other: movement'.split(',')
if __name__ == '__main__':
    T, names, X, use = table_of(sys.argv[2]); B = bases(T, np.load(sys.argv[3]), use)
    if sys.argv[1] == 'fit':
        J = dict(positions=names, **{b: {q: v.tolist() for q, v in numbers(T, y, X, use).items()} for b, y in B.items()}); json.dump(J, open(sys.argv[4], 'w'), indent=1)
        for i, n in enumerate(names): print(f'{n:22s}' + '   '.join('%s %+.2f %+.2f' % (b, J[b]['F'][i], J[b]['M'][i]) for b in B))
    else:
        J = json.load(open(sys.argv[4])); os.makedirs(sys.argv[5], exist_ok=True); S = lambda n, y: np.save(f'{sys.argv[5]}/{n}.npy', y.astype(np.float64)); S('m', B['m']); S('mp', B['mp']); S('null', B['p'] + .05)
        for b, y in B.items():
            C = {q: np.array(J[b][q]) for q in 'FM'}
            for a, n in ((.5, '5'), (1, '1')): z, F = corrected(T, y, X, use, C, a); S(dict(p='c', m='mc', mp='mpc')[b] + n, z); print(b, a, 'factor, middle', F)
