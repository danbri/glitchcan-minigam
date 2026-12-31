"""How sure is the count of measures outside the range?   python3 boot.py <table> name=<npy> ...      readers drawn again 200 times (the same readers give the range and the means); also split: places that the twelve numbers were fitted to, and other measures"""
import sys, warnings, numpy as np; warnings.simplefilter('ignore'); import measures as Me; from tables import Table
T = Table(sys.argv[1]); D = Me.Of(T); Y = {a.split('=')[0]: np.load(a.split('=')[1]) for a in sys.argv[2:]}; r = np.random.default_rng(3); C = {n: 0 for n in Y}; Z = {n: np.zeros(200) for n in Y}; far = {n: [] for n in Y}; H = {}
FIT = ('statement: last syllable', 'statement: ends over', 'statement: movement', 'statement: slope', 'comma', 'place of the highest', 'end to the start', 'paragraph: start', 'paragraph: end', 'highest syllable')
for g in 'FM':
    W = [n for n in D.J if T.sex[n] == g and len(D.J[n]) >= 20]; Q = [D.one(T.y, D.J[n], T.y)[0] for n in W]; O = {k: [D.one(v, D.J[n], T.y)[0] for n in W] for k, v in Y.items()}
    for k in dict.fromkeys(k for q in Q for k in q):
        if k.startswith('likeness'): continue
        q = np.array([v.get(k, np.nan) for v in Q])
        for n in Y:
            o = np.array([v.get(k, np.nan) for v in O[n]]); a, b = np.nanquantile(q, [.05, .95]); m = np.nanmean(o); out = not a <= m <= b; C[n] += out; far[n].append((m - np.nanmedian(q)) / np.nanstd(q)); H.setdefault(n, {}).setdefault(any(k.startswith(f) for f in FIT), []).append(out)
            for z in range(200): i = np.random.default_rng(z).integers(0, len(W), len(W)); a, b = np.nanquantile(q[i], [.05, .95]); m = np.nanmean(o[i]); Z[n][z] += not a <= m <= b
for n in Y: print(f'{n:6s} outside {C[n]}; drawn again: middle {np.median(Z[n]):.0f}, 5 to 95 %% {np.quantile(Z[n], .05):.0f} to {np.quantile(Z[n], .95):.0f}; at fitted places {sum(H[n][True])} of {len(H[n][True])}, others {sum(H[n][False])} of {len(H[n][False])}; mean distance to the middle reader {np.mean(np.abs(far[n])):.2f} SD of the readers')
for n in list(Y)[1:]: d = Z['p'] - Z[n]; print(f'p less {n}: {np.quantile(d, .05):.0f} to {np.quantile(d, .95):.0f}')
