"""How much is common to two readers of the same sentence (the ceiling for a program that knows only the text), and how much of it do the arms explain?
  python3 ceiling.py <same|arctic> [arm,arm,...]
Pairs of readers with the same sentence and the same number of syllables. common = covariance of the two normalised curves / their variance (height inside the sentence; movement).
part = r(arm with the times of the ONE reader, pitch of the OTHER reader)^2 / common: so times that belong to the reader do not help. SE: the pairs of readers (same) or the sentences (arctic) drawn again."""
import itertools, os, sys; os.environ['SETS'] = sys.argv[1]; from score import *
where, arms = sys.argv[1], (sys.argv[2] if len(sys.argv) > 2 else 'p,b').split(','); s = Scores([where]); D = s.D[where]; T = D.T; f = T.first; X = {a: s.mix(a)[where] for a in arms}; G = {}
for j, q in enumerate(T.S): G.setdefault((' '.join(q['words']).lower(), f[j + 1] - f[j]), {}).setdefault(q['reader'], j)
P = {}; n = 0; size = []
for (t, k), v in G.items():
    v = {r: j for r, j in v.items() if r in T.who}
    for (r1, a), (r2, b) in itertools.combinations(v.items(), 2):
        n += 1; ia, ib = np.arange(f[a], f[a + 1]), np.arange(f[b], f[b + 1]); size.append(len(ia)); g = t if where == 'arctic' else tuple(sorted((r1, r2)))
        for w, (y, o) in enumerate(((D.hc, D.oh), (D.v, D.ov))):
            k = o[ia] & o[ib]; ya, yb = y[ia][k], y[ib][k]
            if k.sum() < 3: continue
            c = (lambda u: u - u.mean()) if w == 0 else (lambda u: u); ya, yb = c(ya), c(yb); L = [k.sum(), ya.sum(), yb.sum(), (ya * yb).sum(), (ya ** 2).sum(), (yb ** 2).sum()]
            for m in arms: pa, pb = c(X[m][ia, w][k]), c(X[m][ib, w][k]); L += [(pb * ya).sum() + (pa * yb).sum(), (pa ** 2).sum() + (pb ** 2).sum(), pa.sum() + pb.sum(), (pa * ya).sum() + (pb * yb).sum()]
            P.setdefault(g, np.zeros((2, 6 + 4 * len(arms))))[w] += L
Q = np.stack(list(P.values())); print(where, n, 'pairs of sentences,', sum(size), 'syllables,', len({q['reader'] for q in T.S}), 'readers,', len(Q), 'groups')
def values(Q):
    t = Q.sum(-3); N, sa, sb, ab, aa, bb = [t[..., i] for i in range(6)]; my = (sa + sb) / 2 / N; var = (aa + bb) / 2 / N - my ** 2; cov = ab / N - my ** 2; o = [cov / var]
    for i in range(len(arms)): x, pp, ps, own = [t[..., 6 + 4 * i + z] for z in range(4)]; mp = ps / 2 / N; vp = pp / 2 / N - mp ** 2; o += [(x / 2 / N - mp * my) ** 2 / vp / var / o[0], (own / 2 / N - mp * my) ** 2 / vp / var]
    return np.stack(o, -1) # [..., height/movement, common + (part, share own) x arms]
v = values(Q); B = values(Q[np.random.default_rng(0).integers(0, len(Q), (1000, len(Q)))]); print('common to two readers: height %.3f (%.3f), movement %.3f (%.3f)' % (v[0, 0], B[:, 0, 0].std(), v[1, 0], B[:, 1, 0].std()))
for i, a in enumerate(arms): z = 1 + 2 * i; m, bm = v[:, z].mean(), B[:, :, z].mean(1); r = bm / B[:, :, 1 + 2 * (len(arms) - 1)].mean(1); print(f'| `{a}` | share with own times {v[0, z + 1]:.3f}, {v[1, z + 1]:.3f} | part of the common: height {v[0, z]:.3f} ({B[:, 0, z].std():.3f}), movement {v[1, z]:.3f} ({B[:, 1, z].std():.3f}), mean {m:.3f} | to the last arm {m / v[:, 1 + 2 * (len(arms) - 1)].mean():.3f} ({r.std():.3f}) |')
