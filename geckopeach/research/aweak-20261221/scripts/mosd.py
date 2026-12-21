"""UTMOS22 of render dirs against a base dir, N sentences (copy of duration-20261216 mosd.py, any N): mean, paired difference +- bootstrap SE over sentences.
  python3 -I mosd.py BASE DIR [DIR ...]
"""
import sys, os, json
import numpy as np
B, Ds = sys.argv[1], sys.argv[2:]
rng = np.random.default_rng(0)
mb = json.load(open(os.path.join(B, "mos.json"))); N = len(next(iter(mb.values()))); idx = rng.integers(0, N, (2000, N))
mb = json.load(open(os.path.join(B, 'mos.json')))
print('%-10s' % 'variant' + ''.join('%28s' % v for v in ['man', 'woman', 'boy', 'girl']))
for d in Ds:
    m = json.load(open(os.path.join(d, 'mos.json')))
    row = '%-10s' % os.path.basename(d.rstrip('/'))
    for v in ['man', 'woman', 'boy', 'girl']:
        if v not in m or v not in mb:
            row += '%28s' % '-'; continue
        a, b = np.array(mb[v]), np.array(m[v])
        dd = b - a
        se = dd[idx].mean(1).std()
        row += '%28s' % ('%.3f>%.3f %+.3f±%.3f%s' % (a.mean(), b.mean(), dd.mean(), se, '*' if abs(dd.mean()) > 2 * se else ''))
    print(row)
