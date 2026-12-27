"""Rule G1 of README.md: h minus a over speakers, seeds and texts.   python3 stats4.py <folder with <net>-<speaker>-s<render>/score4.json> h0,h1 a0,a1 [renders, e.g. 0,1]
Each text = the mean of its renders. SE as in ../signal/stats.py: sqrt(seed part / seeds + variance over the texts of the mean over seeds (and speakers) / texts); seed part = the larger of the variance of the differences of the seeds and the sum of the variances of the two groups."""
import sys, json, numpy as np
O, a, b = sys.argv[1], sys.argv[2].split(','), sys.argv[3].split(','); R = (sys.argv[4] if len(sys.argv) > 4 else '0,1').split(','); SPK = ['bdl', 'rms', 'slt', 'clb']; K = ('near6', 'near9', 'fault7', 'utmos', 'EAR')
def net(n, s): F = [json.load(open(f'{O}/{n}-{s}-s{r}/score4.json')) for r in R]; I = sorted(F[0]); v = np.mean([[f[i]['v'] for i in I] for f in F], 0); return np.c_[v, v.mean(1)]
def compare(A, B):
    A, B = np.array(A), np.array(B); d = A - B; S, n = d.shape[:2]; ms = lambda x: x.mean(1).var(0, ddof=1) if len(x) > 1 else np.zeros(x.shape[2]); sd = np.maximum(ms(d), ms(A) + ms(B)); return d.mean((0, 1)), (sd / S + d.mean(0).var(0, ddof=1) / n) ** .5, d
X = {n: {s: net(n, s) for s in SPK} for n in dict.fromkeys(a + b)}; f = lambda v, e: '  '.join('%s %+6.1f +- %.1f' % z for z in zip(K, v, e))
for n in X: print('%-4s' % n, '  '.join('%s %5.1f' % (s, X[n][s][:, 4].mean()) for s in SPK), '  mean %.1f' % np.mean([X[n][s][:, 4].mean() for s in SPK]), ' parts ', ' '.join('%s %.0f' % z for z in zip(K, np.mean([X[n][s].mean(0) for s in SPK], 0))))
b2 = b * len(a) if len(b) == 1 else b
for s in SPK: m, e, d = compare([X[n][s] for n in a], [X[n][s] for n in b2]); print('%-5s' % s, f(m, e), ' each seed', d.mean(1)[:, 4].round(1), ' lower on', (d.mean(0)[:, 4] < 0).sum(), 'of', d.shape[1])
m, e, d = compare([np.mean([X[n][s] for s in SPK], 0) for n in a], [np.mean([X[n][s] for s in SPK], 0) for n in b2]); print('ALL  ', f(m, e), ' each seed', d.mean(1)[:, 4].round(1), ' lower on', (d.mean(0)[:, 4] < 0).sum(), 'of', d.shape[1], ' %.1f SE' % (m[4] / e[4]))
