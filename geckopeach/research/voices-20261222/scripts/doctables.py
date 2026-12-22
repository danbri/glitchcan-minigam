"""Tables of the record (transfer test and line search) from the score cache: python3 doctables.py"""
import json, os
import common as c, report
W = 'WER w2v2 + hubert'
def table(v, st, f, names, ref):
    ST = json.load(open(os.path.join(c.D, f))); T = report.Table(v, st, ST); C = T.cells()
    q = lambda n, k: report.compare(T, n, ref, *C[k]); lev = q(ref, W)[0], q(ref, W + ' clean')[0], q(ref, W + ' tel')[0]
    print('| %s | %s (level) | %.0f | %.1f | %.1f | %.1f | %.3f |' % (v, names[ref], q(ref, 'fit loss')[0], *lev, q(ref, 'UTMOS22')[0]))
    for n, lab in names.items():
        if n != ref: print('| %s | %s | %s |' % (v, lab, ' | '.join(('%+.3f +- %.3f' if k == 'UTMOS22' else '%+.0f +- %.0f' if k == 'fit loss' else '%+.1f +- %.1f') % tuple(q(n, k)[2:4]) for k in ('fit loss', W, W + ' clean', W + ' tel', 'UTMOS22'))))
V = ('woman', 'boy', 'girl')
for v in V: table(v, 'check', 'transfer-%s.json' % v, {'G': 'G', 'base': 'old voice', 'G+a': 'a', 'G+b': 'b', 'G+c': 'c', 'G+d': 'd', 'G+abcd': '**all (a to d)**'}, 'G')
print()
for v in V: table(v, 'line', 'line-%s.json' % v, {n: 'start' if n == 'start' else ('parts a and d only, 0.7' if 'ad' in n else n.split('-')[-1]) for n in json.load(open(os.path.join(c.D, 'line-%s.json' % v)))}, 'start')
