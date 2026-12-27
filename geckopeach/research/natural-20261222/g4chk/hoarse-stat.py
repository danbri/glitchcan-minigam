"""Rule 6 of README.md: means of four renders, paired by text.   python3 hoarse-stat.py <scratch>"""
import json, sys, numpy as np
S = sys.argv[1]; N = ('HNR', 'CPP', 'altT', 'altA', 'shim', 'jit'); se = lambda d: np.nanstd(d, 0, ddof=1) / len(d) ** .5
for x, rec, P in (('man', ('bdl', 'rms'), (('u0', 'live'), ('h1', 'live'), ('u0', 'h1'), ('m3new', 'm3old'))), ('woman', ('slt', 'clb'), (('w2new', 'w2old'), ('k6new', 'w2old')))):
    J = json.load(open(f'{S}/hoarse-{x}.json')); f = lambda n: np.nanmean([[J[f'{n}-s{k}'][i] for i in sorted(J[f'{n}-s0'])] for k in range(4)], 0)
    for r in rec: v = np.array(list(J['rec:' + r].values())); print(x, 'recording', r, ' '.join('%s %.2f' % z for z in zip(N, np.nanmean(v, 0))))
    for a, b in P: d = f(a) - f(b); print(f'{a:6s}', ' '.join('%s %.2f' % z for z in zip(N, np.nanmean(f(a), 0))), f'| minus {b}:', '  '.join('%+.2f +- %.2f' % z for z in zip(np.nanmean(d, 0), se(d))))
