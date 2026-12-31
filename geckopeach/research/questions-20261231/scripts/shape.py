"""The shape of the rise of readers, for the repair: plain, short and statement-like questions that go up.   python3 shape.py <table prefix> ...
Level: L = the lowest point from the last strong syllable on (before the top), E = last point, both less the middle of the sentence."""
import os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../reader-melody-20261231/scripts']; from tables import Table; from kinds import kind
T = Table(*sys.argv[1:], scale=False); F = T.first; V = []
for j, q in enumerate(T.S):
    k = kind(q['words'], q['ends'])
    if T.g[j] == '-' or k in ('.', 'wh'): continue
    o = T.o[F[j]:F[j + 1]] > 0; y = np.where(o, T.y[F[j]:F[j + 1]], np.nan); n = len(y); s = np.flatnonzero(T.accent[F[j]:F[j + 1]]); e = y[-1][np.isfinite(y[-1])]
    if not len(s) or n < 2 or len(e) < 2: continue
    m = np.nanmedian(y[:max(1, s[-1])]) if s[-1] > 1 else np.nanmedian(y); z = y[s[-1]:].reshape(-1); l = y[-2:].reshape(-1)
    if np.isfinite(z[:4]).sum() < 2: continue
    p = y[max(0, s[-1] - 1)].copy() if s[-1] else np.full(4, np.nan)
    V.append(dict(k=k, g=T.g[j], n=n, tail=n - 1 - s[-1], L=np.nanmin(z) - m, E=e[-1] - m, up=e[-1] - np.nanmin(l), z=z - m, p=p - m, words=' '.join(a + b for a, b in zip(q['words'], q['ends'])), comma=any(q['ends'][T.S[j]['of'][s[-1]] - 1:T.S[j]['of'][s[-1]]]), y=y - m, of=q['of'], w=q['words'], last=q['long'][-1]))
P = lambda v: np.round(np.nanpercentile(v, [10, 25, 50, 75, 90]), 1).tolist()
for g in 'FM':
    for ks in (('plain',), ('short', 'say'), ('polite',), ('tag',)):
        for t in (0, 1, 2, 3):
            U = [v for v in V if v['g'] == g and v['k'] in ks and v['up'] >= 2 and v['tail'] == t]
            if len(U) < 8: continue
            L = np.array([v['L'] for v in U]); E = np.array([v['E'] for v in U]); Z = np.array([v['z'] for v in U]); N = (Z - L[:, None]) / (E - L)[:, None]; print(g, ks, 'after the strong', t, len(U), '| L', P(L), '| E', P(E), '| E - L', P(E - L), '| r(L, E) %.2f' % np.corrcoef(L, E)[0, 1], '| syllable before', np.round(np.nanmedian([v['p'] for v in U], 0), 1).tolist(), '| part of the way', np.round(np.nanmedian(N, 0), 2).reshape(-1, 4).tolist(), '| last syllable s %.2f' % np.median([v['last'] for v in U]))
print('\nchoices'); 
for v in V:
    if v['k'] == 'choice':
        c = [i for i, a in enumerate(v['w']) if a.lower() == 'or'][-1]; b = [i for i, a in enumerate(v['of']) if a == c]; b = b[0] - 1; print(v['g'], 'last: up %4.1f, end %4.1f | before "or": last less first point of the syllable %4.1f, height %4.1f |' % (v['up'], v['E'], v['y'][b][3] - v['y'][b][0], np.nanmean(v['y'][b])), v['words'][-110:])
