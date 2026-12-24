"""Paired values of folder sets of gate/score.py --save.   python3 rp.py rate-pitch.json live h1 '+rate=0.75' ...   or   python3 rp.py allpass.json --ap"""
import sys, json, numpy as np
J = json.load(open(sys.argv[1])); f = lambda n: (lambda a: np.c_[a, a.mean(1)])(np.array([J[n][i][0] for i in sorted(J[n])]) * 100); K = ('near6', 'near9', 'fault7', 'utmos', 'EAR'); sh = lambda t, d: print('%-34s' % t, '  '.join('%s %+.1f +- %.1f' % z for z in zip(K, d.mean(0), d.std(0, ddof=1) / len(d) ** .5)))
if '--ap' in sys.argv:
    for sd in (5, 10):
        g = lambda n: np.mean([f(f'{n}+ap{sd}-{v}') for v in range(3)], 0)
        for n in ('rec', 'live', 'a1', 'h1'): sh(f'{n}: SD {sd / 10} ms minus not changed', g(n) - f(n + '+ap0-0'))
        sh(f'h1 - a1 at SD {sd / 10} ms', g('h1') - g('a1')); sh(f'h1 - live at SD {sd / 10} ms', g('h1') - g('live')); print('   each filter, h1 - a1', [round(float((f(f'h1+ap{sd}-{v}') - f(f'a1+ap{sd}-{v}'))[:, 4].mean()), 1) for v in range(3)])
else:
    for o in sys.argv[4:]: sh(f'{sys.argv[3]} - {sys.argv[2]} {o}', f(sys.argv[3] + o) - f(sys.argv[2] + o))
