"""The rule of README.md section 2.   python3 stats.py <scores.json of eval.sh> <valve nets a,b,..> <control nets a,b,..> [--ref 1]   (0, the default: the reference without bdl; 1: the old one of ear.py)
Pairs by position (same seed). d[s, i] = valve minus control for seed s and text i, each text = the mean of its renders. SE^2 = (seed part) / seeds + var over texts of the mean over seeds / texts. Seed part = the larger of the variance of the differences of the seeds and the sum of the variances of the two groups. ear x 100."""
import sys, json, numpy as np
J = json.load(open(sys.argv[1])); R = int(sys.argv[sys.argv.index('--ref') + 1]) if '--ref' in sys.argv else 0; K = ('near6', 'near9', 'fault7', 'utmos', 'EAR')
def net(n):
    F = [J[k] for k in sorted(J) if k.rsplit('-s', 1)[0] == n]; assert len(F) == 4, n; I = sorted(F[0]); a = np.mean([[f[i][R] for i in I] for f in F], 0) * 100; return np.c_[a, a.mean(1)]
def compare(A, B):
    """A, B: lists of nets [texts, 5] -> mean, SE (all), SE (texts only), each seed"""
    A, B = np.array(A), np.array(B); d = A - B; S, n = d.shape[:2]; m = d.mean((0, 1)); st = d.mean(0).var(0, ddof=1) / n; ms = lambda x: x.mean(1).var(0, ddof=1) if len(x) > 1 else np.zeros(x.shape[2]); sd = np.maximum(ms(d), ms(A) + ms(B)); return m, (sd / S + st) ** .5, st ** .5, d
if __name__ == '__main__':
    a, b = sys.argv[2].split(','), sys.argv[3].split(','); b = b * len(a) if len(b) == 1 else b; A, B = [net(n) for n in a], [net(n) for n in b]; m, s, t, d = compare(A, B)
    for n, x in {**dict(zip(a, A)), **dict(zip(b, B))}.items(): print('%-6s' % n, '  '.join('%s %5.1f' % z for z in zip(K, x.mean(0))), ' +- %.1f' % (x[:, 4].std(ddof=1) / len(x) ** .5))
    for p, q, e in zip(a, b, d): print(f'{p} - {q}:', '  '.join('%s %+.1f +- %.1f' % z for z in zip(K, e.mean(0), e.std(0, ddof=1) / len(e) ** .5)), ' lower on', (e[:, 4] < 0).sum(), 'of', len(e))
    print('MEAN of', len(a), 'pairs:', '  '.join('%s %+.1f +- %.1f' % z for z in zip(K, m, s)), '  (texts only: +- %.1f)' % t[4], ' lower on', (d.mean(0)[:, 4] < 0).sum(), ' ratio %.1f SE' % (m[4] / s[4]))
