"""The mean loudness of the low part (3-7 kHz) and the high part (7.5-11 kHz) round the start and the end of S, Z, SH, F after or before a vowel, and round the loudest moment of T, K, P: do both parts come at the same time?
  python3 timing.py <name>=<folder> ...   dB against the loudest value of each line, each 10 ms from -50 to 50 ms"""
import os, sys, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); from sounds import V, load, db, HI, B
OPEN = V | set('L R W Y M N'.split())
for a in sys.argv[1:]:
    n, d = a.split('='); O = load(d, 0. if n.startswith('teacher') else .011); G = {}
    for o in O.values():
        P = o['P']; lo, hi = [np.convolve(o['S'][:, m].sum(1), np.ones(3) / 3, 'same') for m in (B['low'], HI)]
        for k, q in enumerate(P):
            def put(key, t):
                c = int(round(t * 500))
                if c > 30 and c + 30 < len(lo): G.setdefault(key, []).append((db(lo[c - 25:c + 26]), db(hi[c - 25:c + 26])))
            if q['p'] in ('S', 'Z', 'SH', 'F') and q['t1'] - q['t0'] > .05:
                if k and P[k - 1]['p'] in OPEN: put(q['p'] + ' start', q['t0'])
                if k + 1 < len(P) and P[k + 1]['p'] in OPEN: put(q['p'] + ' end', q['t1'])
            if q['p'] in 'TKP' and k + 1 < len(P) and P[k + 1]['p'] in V:
                s = lo[int(q['t0'] * 500):int(q['t1'] * 500) + 5]; put(q['p'] + ' burst', (int(q['t0'] * 500) + int(np.argmax(s))) / 500)
    print('\n' + n)
    for k in sorted(G):
        m = np.median(np.array(G[k]), 0); m -= m.max(1, keepdims=True)
        cr = [next((i for i in (range(51) if 'start' in k or 'burst' in k else range(50, -1, -1)) if v[i] > -10), 0) * 2 - 50 for v in m]; print('%-8s %3d low ' % (k, len(G[k])), *['%4.0f' % v for v in m[0][::5]], '| high', *['%4.0f' % v for v in m[1][::5]], '| 10 dB under the top at %d and %d ms' % tuple(cr))
