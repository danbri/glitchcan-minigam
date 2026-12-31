"""Does the text say which plain questions do not go up?   python3 fall.py <learn: prefix,prefix> <ask: prefix,prefix>"""
import sys, numpy as np; from tables import Table; from kinds import kind, root, LEAD
def rows(p):
    T = Table(*p.split(',')); F = T.first; X, y, who = [], [], []
    for j, q in enumerate(T.S):
        if T.g[j] == '-' or kind(q['words'], q['ends']) != 'plain': continue
        z = np.where(T.o[F[j]:F[j + 1]] > 0, T.y[F[j]:F[j + 1]], np.nan)[-2:].reshape(-1); z = z[np.isfinite(z)]
        if len(z) < 4: continue
        w = [v.lower() for v in q['words']]; k = 0
        while root(w[k]) in LEAD and k < len(w) - 1: k += 1
        h = root(w[k]); s = w[k + 1] if k + 1 < len(w) else ''; n = len(w)
        X.append({'woman': T.g[j] == 'F', 'with not': 'not' in w or any("n't" in v for v in w), 'starts with and, but, so': k > 0, 'is, are, was': h in ('is', 'are', 'was', 'were', 'am'), 'do, did': h in ('do', 'did', 'does'), 'can, could': h in ('can', 'could'), 'will, would, shall': h in ('will', 'would', 'shall', 'should'), 'subject you': s == 'you', 'subject I, we': s in ('i', 'we'), 'do you think, know, suppose': any(v in ('think', 'suppose', 'know', 'mean', 'believe', 'imagine') for v in w[k + 1:k + 5]), 'under 6 words': n < 6, 'over 14 words': n > 14, 'comma inside': any(q['ends'][:-1]), 'last sentence of the paragraph': q['index'] == q['count'] - 1, 'first of the paragraph': q['index'] == 0, 'ever, any': any(v[:3] == 'any' or v == 'ever' for v in w), 'last word small': q['func'][-1] > 0}); y.append(z[-1] - z.min() < 2); who.append(q['reader'])
    N = list(X[0]); return N, np.array([[float(r[k]) for k in N] for r in X]), np.array(y, float), who
N, X, y, who = rows(sys.argv[1]); N, U, v, w2 = rows(sys.argv[2]); print(len(y), 'questions, do not go up: %.0f %%;' % (100 * y.mean()), len(v), 'others: %.0f %%' % (100 * v.mean())); se = lambda a: 100 * (a.mean() * (1 - a.mean()) / len(a)) ** .5
for k, n in enumerate(N): a, b = y[X[:, k] > 0], y[X[:, k] == 0]; c, d = v[U[:, k] > 0], v[U[:, k] == 0]; print(f'{n:34s}{len(a):4d} do not go up {100 * a.mean():3.0f} ({se(a):.0f}) %, the rest {100 * b.mean():3.0f} ({se(b):.0f}) %  | other readers {len(c):3d}: {100 * c.mean():3.0f} ({se(c):.0f}), {100 * d.mean():3.0f} ({se(d):.0f})')
from sklearn.linear_model import LogisticRegression; from sklearn.metrics import roc_auc_score
m = LogisticRegression(C=.3, max_iter=1000).fit(X, y); print('all together: right order of a pair, 50 %% = nothing: learned %.0f %%, other readers %.0f %%' % (100 * roc_auc_score(y, m.predict_proba(X)[:, 1]), 100 * roc_auc_score(v, m.predict_proba(U)[:, 1])))
R = {}; [R.setdefault(r, []).append(z) for r, z in zip(who + w2, [*y, *v])]; q = [np.mean(z) for z in R.values() if len(z) >= 8]; print(len(q), 'readers with 8 or more: do not go up, 10, 25, 50, 75, 90 %:', np.round(100 * np.percentile(q, [10, 25, 50, 75, 90])))
