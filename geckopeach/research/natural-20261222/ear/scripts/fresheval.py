"""fresheval.py <work dir>: the fresh set (fresh.py) and the probes (probe.py). Scale per part: 0 = real speakers out of the reference (aew, ljm for fresh; bdl, slt for the probes), 1 = our live voices."""
import glob, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]
import swapeval as S, evalear as V
MS = ['knn3', 'knn6', 'knn9', 'fault7', 'utmos']; UT = S.UT
for pre, out in (('fresh', ('aew', 'ljm')), ('probe', ('bdl', 'slt'))):
    names = sorted(os.path.basename(p)[:-4] for p in glob.glob(f'{W}/feat/{pre}-*.npz')); T = {}; ref = ['real-' + s for s in out] + ['man-now', 'woman-now']; F = {n: S.load(n) for n in names + ref}
    for m in MS:
        if m == 'utmos' and not any(k.startswith(pre) for k in UT): continue
        g = S.scorer(m, out); v = {n: g(n, F[n]) for n in F}; r = np.nanmean([np.nanmean(v[s]) for s in ref[:2]]); o = np.nanmean([np.nanmean(v[s]) for s in ref[2:]]); T[m] = {n: (x - r) / (o - r) for n, x in v.items()}
    ms = [m for m in MS if m in T]; e = [m for m in ms if m != 'knn3']; T['ear'] = {n: np.mean([T[m][n] for m in e], 0) for n in F}
    print(f'\n## {pre}\n\n| clip set | n | ' + ' | '.join(['ear (mean of the last %d)' % len(e)] + ms) + ' | paired change of ear |\n|' + '---|' * (len(ms) + 4))
    for n in ref + names:
        b = None
        if '+' in n: b = n.split('+')[0].replace('fresh-', ''); b = n.split('+')[0] + '+none' if pre == 'probe' else b
        c = ''
        if b and b != n: ix = {i: k for k, i in enumerate(F[b]['ids'])}; d = np.array([T['ear'][n][k] - T['ear'][b][ix[i]] for k, i in enumerate(F[n]['ids'])]); d = d[np.isfinite(d)]; c = '%+.2f +- %.2f' % (d.mean(), d.std(ddof=1) / len(d) ** .5) if len(d) > 1 else ''
        x = T['ear'][n]; print(f'| {n} | {len(x)} | ' + ' | '.join('%.2f' % np.nanmean(T[m][n]) for m in ['ear'] + ms) + f' | {c} |')
