"""Table of dist.py.   python3 distab.py <dist.json>     layer 7 (index 2) = the training; h - a and g - a, both seeds, paired over the sentences"""
import sys, json, numpy as np
J = json.load(open(sys.argv[1])); L = ['conv 3', 'conv 5', 'input', 'layer 1', 'layer 3']; f = lambda d, n: np.array([J[d][n][i] for i in sorted(J[d][n])]) * 1000; ms = lambda v: '%+6.1f +- %.1f' % (v.mean(), v.std(ddof=1) / len(v) ** .5)
print('distance x 1000, n =', len(J['none']['a0'])); print('%-10s %6s %6s %6s | %-34s | %s' % ('', 'a', 'h', 'g', 'input: h - a (seeds 0, 1)', 'g - a ... then h - a in ' + ', '.join(L)))
R = [k for k in J if k[0] == 'r' and k != 'room']; F = lambda d, n: np.mean([f(k, n) for k in d], 0)
for t, d in [(k, [k]) for k in ('none', 'speaker', 'room', 'both')] + [(k, [k]) for k in R] + [('random', R)]:
    m = lambda x: .5 * (F(d, x + '0') + F(d, x + '1')); h = [F(d, f'h{s}') - F(d, f'a{s}') for s in (0, 1)]; print('%-10s %6.1f %6.1f %6.1f |' % (t, *(m(x)[:, 2].mean() for x in 'ahg')), ms((m('h') - m('a'))[:, 2]), '(%.1f, %.1f) |' % tuple(q[:, 2].mean() for q in h), ms((m('g') - m('a'))[:, 2]), '|', ' '.join('%+.1f' % v for v in (m('h') - m('a')).mean(0)))
