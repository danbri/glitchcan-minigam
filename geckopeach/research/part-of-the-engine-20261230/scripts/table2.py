"""Scores with four noises: means, pairs, shares.   python3 table2.py <score.json> <id,id,...> <arm> ...      names in the file: teacher, <arm>/<noise>"""
import json, sys, numpy as np
O = json.load(open(sys.argv[1])); ids = sys.argv[2].split(','); K = ('utmos', 'nisqa', 'near', 'depth_low', 'depth_mid', 'depth_high', 'depth_top'); N = ('99', '1', '2', '3')
val = lambda a: {k: np.array([O['teacher'][i][k] if a == 'teacher' else np.mean([O[f'{a}/{s}'][i][k] for s in N if i in O[f'{a}/{s}']]) for i in ids]) for k in K}; T = val('teacher'); W = val('now'); se = lambda d: d.std(ddof=1) / len(d) ** .5 if len(d) > 1 else float('nan'); f = lambda d: '%+.2f (%.2f)' % (d.mean(), se(d)); rng = np.random.default_rng(0)
print(len(ids), 'sentences; teacher', ' '.join('%s %.2f' % (k, T[k].mean()) for k in K)); print('now - teacher  ', '  '.join(k + ' ' + f(W[k] - T[k]) for k in K))
for a in sys.argv[3:]:
    v = val(a); g = {k: v[k] - W[k] for k in K}; l = {k: T[k] - W[k] for k in K}; sh = [g[k].mean() / l[k].mean() for k in ('utmos', 'nisqa')]; j = rng.integers(len(ids), size=(4000, len(ids))); e = np.mean([g[k][j].mean(1) / l[k][j].mean(1) for k in ('utmos', 'nisqa')], 0); print('%-6s - now    ' % a, '  '.join(k + ' ' + f(g[k]) for k in K)); print('       share UTMOS22 %.2f NISQA %.2f mean %.2f (16 to 84 %%: %.2f to %.2f);' % (*sh, np.mean(sh), *np.percentile(e, [16, 84])), 'each sentence, UTMOS22 / NISQA:', ' '.join('%s %+.2f/%+.2f' % (i, g['utmos'][n], g['nisqa'][n]) for n, i in enumerate(ids)))
import os
if os.environ.get('BASE'):  # BASE=none: the gain of each arm over another arm, and the part of the whole loss
    n = val(os.environ['BASE']); [print('%-12s - %s  ' % (a, os.environ['BASE']), '  '.join(k + ' ' + f(val(a)[k] - n[k]) for k in K[:3]), ' share of the loss', *('%.2f' % ((val(a)[k] - n[k]).mean() / (T[k] - W[k]).mean()) for k in K[:2])) for a in sys.argv[3:] if a != os.environ['BASE']]
