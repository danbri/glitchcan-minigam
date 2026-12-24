"""python3 accident.py <name> ...: irregular part of voiced sound in the last held-out test minus k2 (7 bands, dB); ACCIDENT if one is over 5 dB away"""
import sys, json, os
W = '/home/user/wt-diff-dl/'; f = lambda n: next(W + d + n + '/log.json' for d in ('seeds/run/', 'r3net/run/') if os.path.exists(W + d + n + '/log.json')); K = [-1.3, -2.4, -4.6, -5.4, -5.0, -8.2, -6.3]   # k2 on V, checked with train3.py --steps 110, step 0
for n in sys.argv[1:]: h = json.load(open(f(n)))['hist'][-1]; d = [round(a - b, 1) for a, b in zip(h['irr'], K)]; print(n, 'step', h['step'], 'l', h['l'], 'e', h['e'], d, 'ACCIDENT' if max(map(abs, d)) > 5 else 'ok')
