"""Device test for two seeds of the HuBERT goal and for the valve.   python3 dev2.py device.json"""
import sys, json, numpy as np
J = json.load(open(sys.argv[1])); f = lambda n: (lambda a: np.c_[a, a.mean(1)])(np.array([J[n][i][0] for i in sorted(J[n])]) * 100)
for t, P in {'h - a, two seeds': (('h0', 'a0'), ('h1', 'a1')), 'valve: v3 - d3': (('v3', 'd3'),), 'v3 - y574': (('v3', 'y574'),), 'h1 - live': (('h1', 'live'),), 'h1 - v3': (('h1', 'v3'),), 'h1 - y574': (('h1', 'y574'),), 'h1 with breath of a1 - a1': (('h1n', 'a1'),)}.items():
    for k in ('none', 'speaker', 'room', 'both'): q = np.array([f(f'{a}+{k}') - f(f'{b}+{k}') for a, b in P]); d = q.mean(0); print('%-26s %-8s' % (t, k), '  '.join('%s %+.1f +- %.1f' % z for z in zip(('near6', 'near9', 'fault7', 'utmos', 'EAR'), d.mean(0), d.std(0, ddof=1) / len(d) ** .5)), '| each', ' '.join('%+.1f' % v for v in q.mean(1)[:, 4]), '| UTMOS22 each', ' '.join('%+.0f' % v for v in q.mean(1)[:, 3]))
