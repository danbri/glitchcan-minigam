"""Paired differences of folders that have a score.json.  python3 pair.py <folder A> <folder B> ...   Each folder minus the first, over the sentences that both have; parts and mean x 100, +- 1 SE."""
import sys, json, numpy as np
f = lambda d: {k: np.array(v['v'][0]) for k, v in json.load(open(d + '/score.json')).items()}
A = f(sys.argv[1])
for b in sys.argv[2:]:
    B = f(b); k = sorted(set(A) & set(B)); d = np.array([np.r_[B[i], B[i].mean()] - np.r_[A[i], A[i].mean()] for i in k]) * 100; m, s = d.mean(0), d.std(0, ddof=1) / len(k) ** .5
    print(b.split('/')[-1], 'minus', sys.argv[1].split('/')[-1], 'n', len(k), '  '.join('%s %+.0f +- %.0f' % z for z in zip(('near6', 'near9', 'fault7', 'utmos', 'EAR'), m, s)), ' lower on %d' % (d[:, 4] < 0).sum())
