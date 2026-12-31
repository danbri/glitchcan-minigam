"""Likeness of the curves on the same sentences (ARCTIC): readers with each other, and ours with them.   python3 arclike.py tab/arctic name=melody.npy ...     r over the syllables (mean of each), only places that both have; pairs of the same sex, other times than the reader's own; standard error over the sentences"""
import sys, itertools, numpy as np; from tables import Table
T = Table(sys.argv[1]); F = T.first; Y = {k: T.same(T.today(k)) for k in 'rph'}; Y.update({a.split('=')[0]: T.same(np.load(a.split('=', 1)[1])) for a in sys.argv[2:]}); at = {}
for j, q in enumerate(T.S): at.setdefault((q['id'], T.sex[q['reader']], F[j + 1] - F[j]), []).append(j)
def m(y, j): a, b = F[j], F[j + 1]; return np.nanmean(np.where(T.o[a:b] > 0, y[a:b], np.nan), 1) if (T.o[a:b].sum(1) > 0).all() else np.array([np.nanmean(v[o > 0]) if o.any() else np.nan for v, o in zip(y[a:b], T.o[a:b])])
def r(p, q): k = np.isfinite(p) & np.isfinite(q); return np.corrcoef(p[k], q[k])[0, 1]
for g in 'FM':
    R = {n: {} for n in ['readers', *Y, 'readers, spread SD', *[n + ', spread SD' for n in Y]]}
    for (i, s, n), J in at.items():
        if s != g or len(J) < 2 or n < 4: continue
        for a, b in itertools.permutations(J, 2):
            R['readers'].setdefault(i, []).append(r(m(T.y, a), m(T.y, b))); [R[n].setdefault(i, []).append(r(m(y, a), m(T.y, b))) for n, y in Y.items()]
        for a in J: R['readers, spread SD'].setdefault(i, []).append(np.nanstd(m(T.y, a))); [R[n + ', spread SD'].setdefault(i, []).append(np.nanstd(m(y, a))) for n, y in Y.items()]
    print('women' if g == 'F' else 'men', len(R['readers']), 'sentences:', '; '.join('%s %.2f (%.2f)' % (n, np.mean([np.mean(x) for x in v.values()]), np.std([np.mean(x) for x in v.values()]) / len(v) ** .5) for n, v in R.items()))
