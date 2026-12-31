"""Paired differences.   python3 pair.py <teacher> <plain> <a-b,...> <scores.json> [more.json: other sentences, put together]   For each measure: a - b, (standard error), in how many sentences a is higher; then the share of a - the share of b in the loss teacher - plain, 2.5, 16, 84, 97.5 % (sentences drawn again)."""
import json, sys, numpy as np
T, P, pairs, *F = sys.argv[1:]; J = {}
for f in F:
    for n, o in json.load(open(f)).items(): J.setdefault(n, {}).update(o)
rng = np.random.default_rng(0); m = lambda n, k, I: np.array([np.mean(J[n][i][k]) for i in I])
for pair in pairs.split(','):
    a, b = pair.split('-'); I = sorted(set(J[a]) & set(J[b]) & set(J[T]) & set(J[P])); K = [k for k in ('u', 'q', 'p808', 'ovrl') if all(k in J[n][I[0]] for n in (a, b))]; D = {k: m(a, k, I) - m(b, k, I) for k in K}; L = rng.integers(0, len(I), (8000, len(I))); R = [D[k][L].mean(1) / (m(T, k, I) - m(P, k, I))[L].mean(1) for k in K if k in 'uq']; r = np.mean(R, 0); s = np.mean([D[k].mean() / (m(T, k, I) - m(P, k, I)).mean() for k in K if k in 'uq'])
    print(f'{a} - {b}, {len(I)} sentences:', *('%s %+.3f (%.3f) %d of %d;' % (k, v.mean(), v.std(ddof=1) / len(v) ** .5, (v > 0).sum(), len(v)) for k, v in D.items()), 'share %+.3f; 2.5 to 97.5 %%: %.2f to %.2f; 16 to 84 %%: %.2f to %.2f' % (s, *np.percentile(r, [2.5, 97.5, 16, 84])))
