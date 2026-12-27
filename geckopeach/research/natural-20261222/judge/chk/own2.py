#!/usr/bin/env python3
"""C5 and C6 of CHECK.md, paired, points (+ = the judge says worse), P.808 and DNSMOS overall x 100 with the same sign.   python3 own2.py"""
from recompute import *
def show(n, pairs):
    J = json.load(open(f'{H}/scores/{n}.json')); D = {}
    for k, v in J.items(): d, f = k.split('/'); p = parts(v, SN); D.setdefault(d, {})[f] = np.r_[p.mean(), p, (p[:3].sum() + p[3] / 4) / 4, -100 * v['p808'], -100 * v['ovrl'], v['gv'], v['mov']]
    K = ['ear'] + PT + ['even', 'p808', 'ovrl', 'gv', 'mov']; print('\n%-22s' % n + ' '.join('%13s' % k for k in K))
    for a in sorted({b for _, b in pairs}): print('%-22s' % ('mean ' + a) + ' '.join('%13.2f' % x for x in np.mean(list(D[a].values()), 0)))
    for a, b in pairs: F = [f for f in D[a] if f in D[b]]; d = np.array([D[a][f] - D[b][f] for f in F]); m, s = d.mean(0), d.std(0, ddof=1) / len(F) ** .5; print('%-22s' % f'{a} - {b}' + ' '.join(('%+6.1f+-%4.1f%s' if j < 8 else '%+6.2f+-%4.2f%s') % (x, y, '*' if abs(x) > 2 * y else ' ') for j, (x, y) in enumerate(zip(m, s))) + ' n %d' % len(F))
show('cheat', [(a, 'same') for a in ['smooth60', 'noise30', 'high25', 'jumps2', 'time1.15', 'time1.3', 'time0.87', 'tilt4', 'tilt-4', 'room', 'comp', 'tilt8', 'tilt4comp']])
show('habit', [('man-U', 'man-same'), ('man-U5', 'man-same'), ('man-S', 'man-same'), ('man-S', 'man-U'), ('g0-U', 'g0-same'), ('g0-T', 'g0-same'), ('g0-S', 'g0-same'), ('g0-T', 'g0-S'), ('g0-T', 'g0-U'), ('g0-S', 'g0-U'), ('g0-k0.8', 'g0-same'), ('g0-k0.9', 'g0-same'), ('g0-k1.1', 'g0-same'), ('g0-k1.2', 'g0-same'), ('g0-T5', 'g0-same')])
a, b = (json.load(open(f'/home/user/wt-diff-dl/judge/chk/eq-{k}.json')) for k in 'je'); print('\njudge.py against ear.py, largest difference of ear:', max(abs(a[f]['ear'] - b[f]['ear']) for f in b), 'n', len(b))
