"""Paired differences on V, each sentence = the mean of four renders (seeds 0 to 3).  python3 many.py <A> <B> ...   B minus A, x 100, +- 1 SE"""
import sys, json, numpy as np
W = '/home/user/wt-diff-dl/r3net/'; f = lambda d: {k: np.array(v['v'][0]) * 100 for k, v in json.load(open(W + d + '/score.json')).items()}
def g(n): S = [f('v/' + n)] + [f(f'sd/{n}-s{s}') for s in (1, 2, 3)]; a = np.array([np.mean([q[i] for q in S], 0) for i in sorted(S[0])]); return np.c_[a, a.mean(1)]
A = g(sys.argv[1]); N = ('near6', 'near9', 'fault7', 'utmos', 'EAR'); se = lambda a: a.std(0, ddof=1) / len(a) ** .5; print('%-14s' % sys.argv[1], '  '.join('%s %.0f +- %.0f' % z for z in zip(N, A.mean(0), se(A))))
for n in sys.argv[2:]: B = g(n); d = B - A; print('%-14s' % n, '  '.join('%s %.0f +- %.0f' % z for z in zip(N, B.mean(0), se(B)))); print('   difference ', '  '.join('%s %+.1f +- %.1f' % z for z in zip(N, d.mean(0), se(d))), ' lower on %d of %d' % ((d[:, 4] < 0).sum(), len(d)))
