"""The limits of the gate and how sure they are, by the rules of README.md, section 2.
  python3 gate.py baselines.json second-man.json gate.json       (both files from score.py --sets --save; sets: rec world live ring flat dalek ...)"""
import json, sys
import numpy as np
from score import K, ms, gate
B, T = (json.load(open(p)) for p in sys.argv[1:3]); rng = np.random.default_rng(0)
def dist(S, n, r='rec'): I = sorted(S[r]); return np.array([np.array(S[n][i][0]) - S[r][i][0] for i in I if i in S[n]])
def limits(D):
    """D {name: [sentences, 4]} -> limit for each part, and the systems that set it"""
    o, w = {}, {}
    for j, k in enumerate(K):
        W = D['world'][:, j]; c = {n: D[n][:, j] for n in ('live', 'ring', 'flat')}; c = {n: v.mean() for n, v in c.items() if (v - W).mean() > 2 * (v - W).std(ddof=1) / len(W) ** .5} if j > 1 else {}
        n = min(c, key=c.get) if c else 'live'; o[k] = float((W.mean() + D[n][:, j].mean()) / 2); w[k] = n
    return o, w
N = [n for n in B if n != 'rec']; D = {n: dist(B, n) for n in N}; L, w = limits(D); print('limits (value minus the recording):', {k: (round(L[k], 3), 'middle of world and ' + w[k]) for k in K})
def show(D, t):
    print(t)
    for n, d in D.items(): v, r = gate(d, L); print('  %-10s n=%2d %-8s ' % (n, len(d), v) + '  '.join('%s %+5.2f+-%.2f%s' % (k, a, b, {'over': ' OVER', 'ok': '     ', 'not sure': ' ?   '}[q]) for k, a, b, _, q in r) + '  mean %+5.2f' % d.mean())
show(D, 'T20'); TN = [n for n in T if n in ('world', 'ring', 'flat', 'dalek', 'live-man')]; E = {n: dist(T, n) for n in TN}; show(E, 'second man, the same limits')
def boot(D, n=10000, re=True):
    c = {k: [0, 0] for k in D}; m = len(D['world'])
    for _ in range(n):
        i = rng.integers(0, m, m); X = {k: v[i] for k, v in D.items()}; l = limits(X)[0] if re else L
        for k in D: x = X[k].mean(0); c[k][0] += all(x[j] <= l[q] for j, q in enumerate(K)); c[k][1] += gate(X[k], l)[0] == 'PASS'
    return {k: [round(v / n, 4) for v in q] for k, q in c.items()}
b = boot(D); f = boot(E, re=False); print('bootstrap: share of draws with [all means under the limits, PASS]\n  T20, limits again in each draw:', b, '\n  second man, limits fixed:', f)
json.dump(dict(limits={k: round(v, 3) for k, v in L.items()}, set_by=w, z=1.73, bootstrap_t20=b, bootstrap_second_man=f), open(sys.argv[3], 'w'), indent=1)
