"""Is the setting chosen from 30 too good by chance? Choice by the rule of ../README.md on one half of the sentences, gain measured on the other half (50 random halves).   python3 half.py"""
import sys, io, contextlib, itertools, os; W = '/home/user/wt-diff-dl/meaning'; sys.argv = ['x', W + '/today', W + '/new']; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from grid import *; from grid import A
with contextlib.redirect_stdout(io.StringIO()):
    base = line('today', parts(A[0], 'k'), B=False, g=1.3, sh=.6, me=.6); new = parts(A[1], 'n'); G = [(g, sh, me) for g, sh, me in itertools.product((1, 1.15, 1.3, 1.45, 1.6), (.6, 1), (0, .3, .6))]; L = [line('x', new, B=True, g=g, sh=sh, me=me) for g, sh, me in G]
m0 = base[0][:, 0]; M = np.array([l[0][:, 0] for l in L]); T = np.array([l[1] for l in L]); r = np.random.default_rng(1); D = []; C = []
for _ in range(50):
    p = r.permutation(len(m0)); a, b = p[:len(p) // 2], p[len(p) // 2:]; t = np.nanmean(T[:, a], 1); sd = np.nanstd(T[:, a, 3], 1); ok = (t[:, 0] >= 2) & (t[:, 0] <= 2.9) & (t[:, 5] >= 2.2) & (t[:, 5] <= 2.65) & (t[:, 2] >= -1.9) & (t[:, 2] <= -1.3) & (t[:, 3] >= -4.8) & (t[:, 3] <= -3.8)
    if not ok.any(): C.append(None); continue
    s = np.where(ok, M[:, a].mean(1), -1); j = int(s.argmax()); C.append(G[j]); D.append((100 * (M[j, a] - m0[a]).mean(), 100 * (M[j, b] - m0[b]).mean()))
D = np.array(D); import collections; print('gain on the half of the choice %+.1f, on the other half %+.1f points; no setting allowed in %d of 50 halves' % (*D.mean(0), sum(c is None for c in C))); print('chosen (gain, shape, mean):', collections.Counter(C).most_common(5)); j = G.index((1.6, 1, 0)); print('all 824, setting of the file: %+.1f +- %.1f' % (100 * (M[j] - m0).mean(), 100 * (M[j] - m0).std() / len(m0) ** .5))
