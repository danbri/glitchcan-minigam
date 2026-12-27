#!/usr/bin/env python3
"""Section 5 of the task: the comparisons of the last days, old judge and others, paired by sentence.   python3 own.py     points x 100, + = first is WORSE; gv, mov in dB (+ = first varies more)"""
from ana import *; J = json.load(open(H + '/scores/own.json')); V = json.load(open(H + '/scores/vary-own.json')); W = json.load(open(H + '/weights.json')); D = {}
S = json.load(open(H + '/../ear/ear-scale-nobdl.json'))
for k, v in J.items():
    d, f = k.split('/'); u = {**v, 'utmos': 5 - v['utmos22']}; u = {p: 100 * (u[p] - S[p][0]) / (S[p][1] - S[p][0]) for p in PART}; n = -sum(x * (-u[p] / 100 if p in PART else v[p]) for p, x in W.items()) * 100
    D.setdefault(d, {})[f] = np.array([np.mean(list(u.values()))] + [u[p] for p in PART] + [n] + [-100 * v[q] for q in ('dnsmos-ovrl', 'dnsmos-p808', 'pro', 'distill')] + [V.get(k, {}).get(q, np.nan) for q in ('gv', 'gvlo', 'mov', 'fine')])
K = ['ear'] + PART + ['new(8)', 'dns-ovrl', 'dns-p808', 'pro', 'distill', 'gv', 'gvlo', 'mov', 'fine']
C = [('from text (n = 40)', None), ('h1-s0', 'live-s0'), ('h0-s0', 'live-s0'), ('g0-s0', 'h0-s0'), ('g0-s0', 'live-s0'), ('z0-a0-s0', 'g0-s0'), ('z0-a0.5-s0', 'g0-s0'), ('z0-a0.7-s0', 'g0-s0'), ('z0-a1-s0', 'g0-s0'), ('recorded times', None), ('rec-h0', 'rec-a1'), ('rec-h1', 'rec-a1'), ('rec-g0', 'rec-h0'),
     ('rec-z0-true', 'rec-g0'), ('rec-z0-zero', 'rec-g0'), ('rec-z0-true', 'rec-z0-zero'), ('rec-z15-true', 'rec-z15-zero'), ('rec-z15-mix', 'rec-z15-true'), ('k8', 'k0'), ('k9', 'k8'), ('k4', 'k2'), ('y574', 'w574'), ('src', 'zero'), ('mouth', 'zero'), ('real man against', None), ('man', 'rec-g0'), ('man', 'rec-z0-zero')]
print('means'); print('%-12s' % '' + ' '.join('%8s' % k for k in K))
for d, A in sorted(D.items(), key=lambda q: np.mean([v[0] for v in q[1].values()])): print('%-12s' % d + ' '.join('%8.2f' % x if j > 9 else '%8.0f' % x for j, x in enumerate(np.nanmean(list(A.values()), 0))) + '  n %d' % len(A))
print('\ndifferences, +- paired SE, * = over 2 SE'); print('%-25s' % '' + ' '.join('%13s' % k for k in K))
for a, b in C:
    if b is None: print('--', a); continue
    F = [f for f in D[a] if f in D[b]]
    if not F: print(a, b, 'no common file'); continue
    d = np.array([D[a][f] - D[b][f] for f in F]); m, s = np.nanmean(d, 0), np.nanstd(d, 0, ddof=1) / len(d) ** .5; print('%-25s' % f'{a} - {b}' + ' '.join(('%+6.2f+-%4.2f%s' if j > 9 else '%+6.1f+-%4.1f%s') % (x, y, '*' if abs(x) > 2 * y else ' ') for j, (x, y) in enumerate(zip(m, s))) + ' n %d' % len(d))
