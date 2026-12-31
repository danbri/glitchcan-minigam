"""Pitch of short questions (1 to 3 words, not a question word) in readers and in our engine.   python3 short.py <table prefix> ...      PAGE: engine folder
Semitones round the middle of the reader. first: first point of the last strong syllable; low: the lowest point of it; end: the last point"""
import os, sys, numpy as np; from columns import load; from kinds import kind
T, J, Y, rise = load(sys.argv[1:], os.environ['PAGE'], '.', persons=os.environ.get('WHO', 'womanask,manask'), pick=lambda k: k in ('short', 'say', 'plain')); F = T.first; B = {}
for i, j in enumerate(J):
    q = T.S[j]; n = len(q['words']); a = T.accent[F[j]:F[j + 1]]; m = len(a)
    if not rise[i] or not np.isfinite(Y['readers'][i][-1]).sum() > 1: continue
    s = np.flatnonzero(a); f = s[-1] if len(s) and s[-1] > m - 4 else max(0, m - 2)
    for v in ('readers', 'ask'):
        y = np.where(np.isfinite(Y['readers'][i]), Y[v][i], np.nan); z = y[f]
        if np.isfinite(z).sum() < 2: continue
        l = y[-2:][np.isfinite(y[-2:])]; c = f'{min(n, 3)} words' if n <= 3 else 'longer'; B.setdefault((T.g[j], c + (', starts strong' if f == 0 else '')), {}).setdefault(v, []).append((z[np.isfinite(z)][0], np.nanmin(z), l[-1], l[-1] - l.min()))
for k, v in sorted(B.items()):
    for n, r in v.items():
        if len(r) < 5: continue
        r = np.array(r); u = r[:, 3] >= 2; print(k[0], f'{k[1]:24s}{n:8s}{len(r):4d} up {100 * u.mean():3.0f} %% | those that go up: first %s | low %s | end %s | size %s' % tuple(np.round(np.percentile(r[u][:, c], [10, 25, 50, 75, 90]), 1) for c in range(4)))
