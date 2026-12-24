"""Table of the device test.   python3 devstat.py device.json <root of device.py>"""
import sys, json, numpy as np
J = json.load(open(sys.argv[1])); f = lambda n: (lambda a: np.c_[a, a.mean(1)])(np.array([J[n][i][0] for i in sorted(J[n])]) * 100); D = lambda n: (lambda q: np.array([q[i] for i in sorted(q)]))(json.load(open(f'{sys.argv[2]}/{n}/dnsmos.json')))
for k in ('none', 'speaker', 'room', 'both'):
    print(k, ' '.join('%s %.0f' % (n, f(f'{n}+{k}')[:, 4].mean()) for n in ('rec', 'live', 'a1', 'h1')))
    for b in ('a1', 'live'): d = f('h1+' + k) - f(f'{b}+{k}'); e = D('h1+' + k) - D(f'{b}+{k}'); s = lambda v: v.std(0, ddof=1) / len(v) ** .5; print('   h1 - %-5s' % b, '  '.join('%s %+.1f +- %.1f' % z for z in zip(('near6', 'near9', 'fault7', 'utmos', 'EAR'), d.mean(0), s(d))), '| DNSMOS', '  '.join('%s %+.3f +- %.3f' % z for z in zip(('signal', 'overall', 'P.808'), e.mean(0), s(e))))
