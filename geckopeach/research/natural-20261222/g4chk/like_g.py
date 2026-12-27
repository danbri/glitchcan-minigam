"""Likeness of the voices on texts G (20 x 4 renders, the page's code and timing) to the recordings of the four training speakers, against the strict limits (median of two different ARCTIC speakers of the same sex). The rule of ../speakers/NET.md S3 and ../g4four section 5.
  python3 like_g.py <root> <out.json> <name>:<man|woman> ..."""
import sys, os, glob, json, itertools, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); A = sys.argv[1:]; sys.path.insert(0, H + '/../speakers'); import likeness as K
SEX = dict(man='bdl rms aew ahw jmk'.split(), woman='slt clb ljm lnh eey'.split()); R = {s: K.voice(K.W + 'real/' + s) for s in sum(SEX.values(), [])}; J = {}
L = {k: {x: float(np.median([K.like(R[a], R[b], k) for a, b in itertools.combinations(g, 2)])) for x, g in SEX.items()} for k in K.X}; mx = {k: {x: float(max(K.like(R[a], R[b], k) for a, b in itertools.combinations(g, 2))) for x, g in SEX.items()} for k in K.X}; print('strict limit', L, 'nearest pair', mx)
for a in A[2:]:
    n, x = a.split(':'); V = [K.voice(d) for d in sorted(glob.glob(f'{A[0]}/{n}-s?'))]; V = {k: np.concatenate([v[k] for v in V]) for k in K.X}; rng = np.random.default_rng(0); o = {}
    for k in K.X:
        q = {s: K.like(V, R[s], k) for s in R}; t = max(('bdl', 'rms', 'slt', 'clb'), key=q.get); B = []
        for _ in range(300): i = rng.integers(0, 20, 20); i = np.concatenate([i + 20 * s for s in range(len(V[k]) // 20)]); B.append(L[k][x] - max(float(K.cen(V[k][i]) @ K.cen(R[s][k])) for s in ('bdl', 'rms', 'slt', 'clb')))
        o[k] = dict(like=q, nearest=t, margin=L[k][x] - q[t], se=float(np.std(B)))
    J[n] = o; print('%-7s %d clips ' % (n, len(V[k])), ' | '.join('%s margin %+.3f +- %.3f (%s %.2f)' % (k, o[k]['margin'], o[k]['se'], o[k]['nearest'], o[k]['like'][o[k]['nearest']]) for k in o), '| smallest %+.3f' % min(v['margin'] for v in o.values()), flush=True)
json.dump(J, open(A[1], 'w'), indent=0)
