#!/usr/bin/env python3
"""Section 3b: which way does each part move when the envelope of a file gets smoother or more varied?   python3 dose.py [scores/fault.json]     change against the World copy of the same file, points (x 100), + = the judge says WORSE; +- paired SE"""
import sys; from ana import *
J = json.load(open(sys.argv[1] if len(sys.argv) > 1 else H + '/scores/fault.json')); D = {}
W = json.load(open(H + '/weights.json')) if os.path.exists(H + '/weights.json') else None
for k, v in J.items():
    d, f = k.split('/'); n, a = d.split('-', 1); u = {**v, 'utmos': 5 - v['utmos22']}; u = {p: 100 * (u[p] - SC[p][0]) / (SC[p][1] - SC[p][0]) for p in PART}; r = [np.mean(list(u.values()))] + [u[p] for p in PART] + [-100 * v[q] for q in ('dnsmos-ovrl', 'dnsmos-p808', 'pro', 'distill')]
    D.setdefault(n, {}).setdefault(a, {})[f] = np.array(r)
K = ['ear'] + PART + ['dns-ovrl', 'dns-p808', 'pro', 'distill']
for n, A in D.items():
    b = 'copy' if 'copy' in A else 'same'; print(f'\n{n} (n = {len(A[b])}); {b}: ' + ' '.join('%s %.0f' % (k, x) for k, x in zip(K, np.mean(list(A[b].values()), 0)))); print('%-8s' % '' + ' '.join('%13s' % k for k in K))
    for a in ['k0.6', 'k0.8', 'k0.9', 'k1.1', 'k1.2', 'k1.4', 's0.8', 's1.2', 't40', 't80', 'c20', 'c12', 'noise20', 'levels', 'bands', 'mixed']:
        if a not in A: continue
        d = np.array([A[a][f] - A[b][f] for f in A[b] if f in A[a]]); print('%-8s' % a + ' '.join('%+6.1f+-%4.1f%s' % (m, s, '*' if abs(m) > 2 * s else ' ') for m, s in zip(d.mean(0), d.std(0, ddof=1) / len(d) ** .5)))
    if 'k0.6' in A and all(f'k{k}' in A for k in ('0.8', '0.9', '1.1', '1.2', '1.4')):   # best k by a parabola through the means, bootstrap over files
        ks = np.array([.6, .8, .9, 1, 1.1, 1.2, 1.4]); F = list(A[b]); Y = np.array([[A['copy' if k == 1 else f'k{k:g}'][f] for f in F] for k in ks]); r = np.random.default_rng(0)
        def best(ix): o = []; [o.append(-q[1] / 2 / q[0] if q[0] > 0 else (0.6 if np.polyval(q, .6) < np.polyval(q, 1.4) else 1.4)) for q in (np.polyfit(ks, Y[:, ix, j].mean(1), 2) for j in range(len(K)))]; return np.clip(o, .5, 1.5)
        B = np.array([best(r.integers(0, len(F), len(F))) for _ in range(500)]); print('best k  ' + ' '.join('%6.2f+-%5.2f' % (m, s) for m, s in zip(best(np.arange(len(F))), B.std(0))))
