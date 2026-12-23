"""Print the gate for sets of score.py --sets --save files: python3 extra.py <set.json> [<file with rec>]"""
import json, sys, numpy as np
from score import gate, K
S = json.load(open(sys.argv[1])); R = (json.load(open(sys.argv[2])) if len(sys.argv) > 2 else S)['rec']; L = json.load(open('gate.json'))['limits']
for n in S:
    if n == 'rec': continue
    d = np.array([np.array(v[0]) - R[i][0] for i, v in S[n].items() if i in R]); v, r = gate(d, L); print('%-10s n=%2d %-8s ' % (n, len(d), v) + '  '.join('%s %+.2f+-%.2f %-8s' % (k, a, b, q) for k, a, b, _, q in r) + ' mean %+.2f' % d.mean())
