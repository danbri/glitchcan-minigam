"""What can the 66 measures of ../../scripts/measures.py not see? Two melodies that do not belong to the sentence:   python3 misfit.py <table prefix> <out.json> [name=melody.npy ...]
x: the real melody of another sentence of the same reader (the same end mark, the nearest number of syllables), stretched to this one; s: the same syllables of the real sentence in another order; k: the real melody less its reader's mean for this place (first, last ...) is not made.
Also for each melody: likeness with the reader (r over syllables), and the median over the readers of the distance to the middle reader, in SD of the readers (a mean over the readers hides single ones)."""
import json, sys, os, numpy as np; H = os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'; sys.path.insert(0, H); import measures as Me; from tables import Table
T = Table(sys.argv[1]); F = T.first; D = Me.Of(T); rng = np.random.default_rng(5); full = T.y.copy()
for a, b in zip(F[:-1], F[1:]):
    o = T.o[a:b].reshape(-1) > 0
    if o.any(): full[a:b] = np.interp(np.arange(4 * (b - a)), np.flatnonzero(o), T.y[a:b].reshape(-1)[o]).reshape(-1, 4)
x, s = full.copy(), full.copy()
for r, J in D.J.items():
    J = np.array(J); n = np.array([F[j + 1] - F[j] for j in J]); mark = np.array([T.S[j]['ends'][-1] for j in J])
    for z, j in enumerate(J):
        c = [k for k in range(len(J)) if k != z and mark[k] == mark[z]] or [k for k in range(len(J)) if k != z]; k = min(c, key=lambda k: (abs(n[k] - n[z]), rng.random())); v = full[F[J[k]]:F[J[k] + 1]]; q = np.minimum((np.arange(n[z]) + .5) / n[z] * n[k], n[k] - 1).astype(int); x[F[j]:F[j + 1]] = v[q]; s[F[j]:F[j + 1]] = full[F[j]:F[j + 1]][rng.permutation(n[z])]
y = {k: T.same(T.today(k)) for k in 'rph'}; y.update({a.split('=')[0]: T.same(np.load(a.split('=', 1)[1])) for a in sys.argv[3:]}); y.update(x=T.same(x), s=T.same(s), own=T.y)
R = Me.table(D, y, None, 20); json.dump(R, open(sys.argv[2], 'w'), default=float)
print({n: sum(1 for k, v in R.items() if isinstance(v, dict) and 'like' not in k[2:8] and not v['range'][0] <= v[n] <= v['range'][4]) for n in y}); print({n: [k for k, v in R.items() if isinstance(v, dict) and 'like' not in k[2:8] and not v['range'][0] <= v[n] <= v['range'][4]] for n in ('n', 'n2', 'x', 's', 'own')})
np.savez_compressed(sys.argv[2][:-5] + '.npz', x=x.astype(np.float32), s=s.astype(np.float32))
