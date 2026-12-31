"""Closed lists and other kinds of statements: how do readers end, today, new?   python3 lists.py <table> <points F> <points M> [<table> <points F> <points M> ...]"""
import json, sys, numpy as np; from tables import Table
def rise(y): l = np.asarray(y, float)[-2:].ravel(); l = l[np.isfinite(l)]; return l[-1] - l.min() if len(l) > 3 else np.nan
R = []; A = sys.argv[1:]
for tab, *pts in zip(A[::3], A[1::3], A[2::3]):
    T = Table(tab); F = T.first
    for f, who, g in zip(pts, ('woman', 'man'), 'FM'):
        P = json.load(open(f))
        for i, x in P[who + 'ends'].items():
            j = int(i); a, b = F[j], F[j + 1]; q = T.S[j]; w = [v.lower() for v in q['words']]; e = q['ends']
            if len(x) != 1 or len(x[0]['y']) < 2 or T.g[j] != g: continue
            m = [z for z, v in enumerate(e[:-1]) if v == ',']; gap = np.diff([-1, *m, len(w) - 1]); y = np.array(x[0]['y']); y0 = np.array(P[who + 'ask2'][i][0]['y'])
            lst = len(m) >= 2 and gap[-1] <= 5 and gap[-2] <= 3 and (w[m[-1] + 1] in ('and', 'or')); tag = any(v in 'said replied asked cried answered exclaimed whispered'.split() for v in w[-5:]); r = np.where(T.o[a:b] > 0, T.y[a:b], np.nan)
            R.append((who, lst, tag, len(m) > 0, len(w) < 4, rise(r), rise(y0), rise(y), np.nanmean(r[-1]) - np.nanmean(r), y[-1].mean() - y.mean(), y0[-1].mean() - y0.mean()))
f = lambda v: '%3.0f (%.0f)' % (100 * np.mean(v), 100 * np.std(v) / len(v) ** .5)
for who in ('woman', 'man'):
    for t, k in (('closed lists: "a, b, and c"', lambda r: r[1]), ('"said ..." in the last five words', lambda r: r[2]), ('other, with a comma', lambda r: r[3] and not r[1] and not r[2]), ('other, no comma, over 3 words', lambda r: not r[3] and not r[2] and not r[4]), ('1 to 3 words', lambda r: r[4])):
        z = np.array([r[5:] for r in R if r[0] == who and k(r) and np.isfinite(r[5])], float)
        if len(z): print(f'{who}, {t}, {len(z)}: up by 2, readers {f(z[:, 0] >= 2)}, today {f(z[:, 1] >= 2)}, new {f(z[:, 2] >= 2)} | up by 4: {f(z[:, 0] >= 4)}, {f(z[:, 2] >= 4)} | up by 6: {f(z[:, 0] >= 6)}, {f(z[:, 2] >= 6)} | over the mean: {f(z[:, 3] > 0)}, {f(z[:, 4] > 0)} | last syllable less the mean {np.nanmedian(z[:, 3]):.1f}, today {np.median(z[:, 5]):.1f}, new {np.median(z[:, 4]):.1f}')
