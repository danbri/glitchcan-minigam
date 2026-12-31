"""Does a statement of `n` go up at its end where a reader does? (a) readers of test.clean, engine points; (b) plain single sentences: ten readers of ARCTIC, melodies for their times.   python3 -W ignore place.py <tab/test> <points.json> <tab/arctic> <n-arctic.npy> <n2-arctic.npy>"""
import json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'; sys.path.insert(0, H); from tables import Table
def one(y):
    m = np.nanmean(y, 1); l = y[-2:].reshape(-1); l = l[np.isfinite(l)]; return (l[-1] - l.min(), np.nanmean(y[-1]) - np.nanmean(m)) if len(l) >= 4 and np.isfinite(y[-1]).sum() > 1 else None
T = Table(sys.argv[1]); F = T.first; P = json.load(open(sys.argv[2])); at = {q['id']: j for j, q in enumerate(T.S)}
for p, g in (('mantune', 'M'), ('womantune', 'F')):
    A, B = [], []
    for i, s in P[p].items():
        j = at[i.split('|')[0]]
        if not i.endswith('|.') or T.g[j] != g or len(s) != 1: continue
        a = one(np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan)); b = one(np.array(s[0]['y']))
        if a and b: A.append(a); B.append(b)
    A, B = np.array(A), np.array(B); u, v = A[:, 0] >= 2, B[:, 0] >= 2; d = v * 1. - u; print(p, len(A), 'statements: up by 2: readers %.1f %%, ours %.1f %%, difference %+.1f (%.1f); of ours where the reader goes up: %.1f %% (%.1f), where he does not: %.1f %% (%.1f)' % (100 * u.mean(), 100 * v.mean(), 100 * d.mean(), 100 * d.std() / len(d) ** .5, 100 * v[u].mean(), 100 * v[u].std() / u.sum() ** .5, 100 * v[~u].mean(), 100 * v[~u].std() / (~u).sum() ** .5), '| height of the last syllable, r between ours and the reader %.2f' % np.corrcoef(A[:, 1], B[:, 1])[0, 1])
T = Table(sys.argv[3]); F = T.first; Y = {k: T.same(T.today(k)) for k in 'rp'}; Y.update(n=T.same(np.load(sys.argv[4])), n2=T.same(np.load(sys.argv[5])), readers=T.y)
for g in 'MF':
    for n, y in Y.items():
        q = {}
        for j, s in enumerate(T.S):
            if T.g[j] != g: continue
            r = one(np.where(T.o[F[j]:F[j + 1]] > 0, y[F[j]:F[j + 1]], np.nan))
            if r: q.setdefault(s['id'], []).append(r)
        m = np.array([np.mean([[a >= 2, b > 0, b] for a, b in v], 0) for v in q.values()]); print('men' if g == 'M' else 'women', 'ARCTIC, 20 plain sentences', n, 'up by 2: %.1f %% (%.1f); ends over the mean %.1f %% (%.1f); last syllable %.1f (%.1f)' % tuple(v for k in range(3) for v in ((1, 100)[k < 2] * m[:, k].mean(), (1, 100)[k < 2] * m[:, k].std(ddof=1) / len(m) ** .5)))
