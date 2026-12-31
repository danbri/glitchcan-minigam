"""Check of the repair by rule (../../check.md, A): the fit again, and the controls.
  python3 controls.py fit <dev table> <m of dev> <numbers.json of the record>      the twelve numbers again, largest difference
  python3 controls.py make <dev table> <m of dev> <numbers.json> <table> <m of this table> <out folder>      -> p, c5, mpc1, mp, soft, flat2, else (.npy)
soft: statements of p made smaller toward the middle by one factor: last syllable of statements as low as in mpc1 (dev). flat2: the same, change as large as from p to mpc1 (dev). else: the rows of the correction go to other syllables of the sentence by lot."""
import json, os, sys, numpy as np; from arms import *
def last(T, y, use, q):
    v = []; F = T.first
    for j in range(len(T.S)):
        a, b = F[j], F[j + 1]
        if T.g[j] == q and use[a] and b - a >= 6 and T.o[b - 1].any(): s = np.where(T.o[a:b] > 0, y[a:b], np.nan); m = np.array([np.nanmean(r) if np.isfinite(r).any() else np.nan for r in s]); v.append(m[-1] - np.nanmean(m))
    return np.mean(v)
def factors(T, B, z, use):
    g = T.g[T.i]; p = B['p']; O = {}
    for q in 'FM':
        k = use & (g == q); o = T.o[k] > 0; d = p[k][o]; O[q] = dict(soft=float(last(T, z, use, q) / last(T, p, use, q)), flat2=float(1 - np.sqrt(np.mean((z[k][o] - d) ** 2)) / d.std()), change=float(np.sqrt(np.mean((z[k][o] - d) ** 2))), r=float(np.corrcoef(z[k][o], d)[0, 1]))
    return O
if __name__ == '__main__':
    T, names, X, use = table_of(sys.argv[2]); B = bases(T, np.load(sys.argv[3]), use); J = json.load(open(sys.argv[4]))
    if sys.argv[1] == 'fit':
        for b in B:
            C = numbers(T, B[b], X, use); print(b, 'largest difference of the numbers', {q: float(np.abs(C[q] - np.array(J[b][q])).max().round(5)) for q in 'FM'})
        sys.exit()
    z = corrected(T, B['mp'], X, use, {q: np.array(J['mp'][q]) for q in 'FM'}, 1)[0]; f = factors(T, B, z, use); print('dev', f)
    t, m, out = sys.argv[5:]; os.makedirs(out, exist_ok=True); T, names, X, use = table_of(t); B = bases(T, np.load(m), use); g = T.g[T.i]; Y = dict(p=B['p'], mp=B['mp']); C = {b: {q: np.array(J[b][q]) for q in 'FM'} for b in B}
    Y['c5'] = corrected(T, B['p'], X, use, C['p'], .5)[0]; Y['c1'] = corrected(T, B['p'], X, use, C['p'], 1)[0]; Y['mpc1'] = corrected(T, B['mp'], X, use, C['mp'], 1)[0]
    for n in ('soft', 'flat2'):
        y = B['p'].copy()
        for q in 'FM': k = use & (g == q); o = T.o[k] > 0; c = y[k][o].mean(); y[k] = c + f[q][n] * (y[k] - c)
        Y[n] = y
    r = np.random.default_rng(8); P = np.arange(len(use))
    for a, b in zip(T.first[:-1], T.first[1:]): P[a:b] = a + r.permutation(b - a)
    Y['else'] = corrected(T, B['mp'], X[P], use, C['mp'], 1)[0]; print('here', factors(T, B, Y['mpc1'], use))
    N = numbers(T, B['mp'], X, use); print('mp: numbers that these readers would give, less those of dev'); [print(f'  {n:18s} F {J["mp"]["F"][i]:+.2f} {N["F"][i]:+.2f}   M {J["mp"]["M"][i]:+.2f} {N["M"][i]:+.2f}') for i, n in enumerate(names)]
    print('explained part of (reader less mp) by the numbers of dev', {q: round(float(explained(X, T.y - B['mp'], weights(T, use, [n for n in T.who if T.sex[n] == q]), C['mp'][q], 0)), 4) for q in 'FM'})
    for n, y in Y.items(): np.save(f'{out}/{n}.npy', y.astype(np.float64))
    for q in 'FM': k = use & (g == q); o = T.o[k] > 0; print(q, {n: '%.2f' % y[k][o].std() for n, y in Y.items()}, 'readers %.2f' % T.y[k][o].std())
