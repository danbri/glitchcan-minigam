"""Which measure of the band over 2.5 kHz goes with the damage?  Numbers from voicing.txt / peaks.txt (V, recorded times), damage = UTMOS22 x 100 minus a0 of the same network (swap.json).  A look after the result, 7 sounds, not independent (3 are forms of m0)."""
import json, numpy as np
from scipy.stats import spearmanr
J = json.load(open('swap.json')); u = lambda n, d: 100 * np.mean([J[n + '-s0' + d]['ear'][i][3] - J['a0-s0' + d]['ear'][i][3] for i in J['a0-s0']['ear']])
#            peak at the closure (first 10 %), peak over mean, regular 2.5-4, regular 4-7, irregular 2.5-4, irregular 4-7   (ours minus the man, dB)
M = dict(a0=(-1.4, .1, 2.3, -.8, -4.4, -3.8), g0=(-3.1, -1.4, .8, -1.1, .3, -.9), m0=(-2.0, -1.4, -.8, -3.2, 2.1, .2), h0=(-5.0, -2.5, -.4, -2.8, 4.0, -.2))
M.update({'m0-gate': (-4.7, -2.4, -.6, -3.0, 2.8, -.2), 'm0-noise': (-2.4, -1.8, -1.9, -4.9, -1.1, -2.4)}); N = list(M); X = np.array([M[n] for n in N]); X = np.c_[X, X[:, 2] - X[:, 4], X[:, 3] - X[:, 5]]
print('sounds:', *N); L = ['peak at closure', 'peak over mean', 'regular 2.5-4', 'regular 4-7', 'irregular 2.5-4', 'irregular 4-7', 'reg/irr 2.5-4', 'reg/irr 4-7']
for d in ('', '+speaker', '+room', '+both'):
    y = np.array([u(n, d) for n in N]); print('%-9s damage %s' % (d or 'clean', ' '.join('%+.0f' % v for v in y)), '| rank with', ', '.join('%s %+.2f' % (l, spearmanr(X[:, k], y)[0]) for k, l in enumerate(L)))
