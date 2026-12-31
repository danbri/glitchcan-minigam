"""Where does the loss of p in recordings come from? The reader's own melody (own4) with one part of ours.   python3 parts.py <table prefix> <numbers.json> <out folder>
slide: the reader's melody plus our mean error (minus the correction): only the same slide is wrong. level: height of each syllable from the reader, movement inside from p. move: height from p, movement from the reader."""
import sys; from arms import *
T, names, X, use = table_of(sys.argv[1]); J = json.load(open(sys.argv[2])); p = T.same(T.today('p')); y = T.y.copy(); g = T.g[T.i]
for a, b in zip(T.first[:-1], T.first[1:]):
    o = T.o[a:b].reshape(-1) > 0
    if o.any(): y[a:b] = np.interp(np.arange(4 * (b - a)), np.flatnonzero(o), T.y[a:b].reshape(-1)[o]).reshape(-1, 4)
s, F = corrected(T, y, X, use, {q: np.array(J['p'][q]) for q in 'FM'}, -1); m = lambda v: v.mean(1, keepdims=True)
for n, v in dict(slide=s, level=m(y) + p - m(p), move=m(p) + y - m(y)).items(): np.save(f'{sys.argv[3]}/{n}.npy', v.astype(np.float64)); k = T.o > 0; print(n, 'SD %.2f %.2f' % tuple(v[k & (g == q)[:, None]].std() for q in 'FM'), 'r with own %.2f' % np.corrcoef(v[k], T.y[k])[0, 1])
