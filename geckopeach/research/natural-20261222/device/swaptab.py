"""Table of devscore.sh at recorded times (V, n = 20, one render): UTMOS22 and ear minus a control, paired.   python3 swaptab.py <swap.json> <control>"""
import sys, json, numpy as np
J = json.load(open(sys.argv[1])); c = sys.argv[2]; K = ('', '+speaker', '+room', '+both'); f = lambda n, d: (lambda a: np.c_[a, a.mean(1)])(np.array([v for k, v in sorted(J[n + '-s0' + d]['ear'].items())]) * 100); N = [k[:-3] for k in J if k.endswith('-s0')]
print('%-14s' % 'near6 near9 fault7 UTMOS22 ear'); [print('%-14s' % n, ' | '.join('%s %s' % (d[1:] or 'clean', ' '.join('%4.0f' % v for v in f(n, d).mean(0))) for d in K)) for n in N]; print('minus', c, ': three WavLM parts (mean), UTMOS22, ear')
for n in N: print('%-14s' % n, ' | '.join('%-7s %s' % (d[1:] or 'clean', ' '.join('%+5.1f(%.1f)' % (q.mean(), q.std(ddof=1) / len(q) ** .5) for q in (z[:, :3].mean(1), z[:, 3], z[:, 4]))) for d in K for z in [f(n, d) - f(c, d)]))
