"""What the man did in each phone that the text, the times and the pitch do not give: numbers z for each phone, from the recordings (no network in it).
  python3 zdata.py <data-rel2.pkl> <out.pkl> [--nz 8]
For each phone: mean of 24 log-mel bands (100 Hz to 7.6 kHz) over the phone, and second half minus first half. A ridge regression for each phone kind takes away what the neighbours, stress, place, length and pitch give (fit on the training sentences only).
What is left -> principal components, each with SD 1 over the training phones. Silence: 0. out: {id: (phones, nz)}, and '_' = the tables."""
import sys, pickle, json, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0] + '/../ctrl')
from cdata import FV, PHONES, V as VOW
D = pickle.load(open(sys.argv[1], 'rb')); NZ = int(sys.argv[sys.argv.index('--nz') + 1]) if '--nz' in sys.argv else 8; W = '/home/user/wt-diff-dl/'
U = json.load(open(W + 'ctrl/usable.json')); te = open(W + 't20.txt').read().split(); r = [i for i in U if i in D and i not in te]; va = r[-20:]; no = set(va + te); tr = [i for i in D if i not in no]
F = np.fft.rfftfreq(512, 1 / 16000); mel = lambda f: 2595 * np.log10(1 + f / 700); c = np.linspace(mel(100), mel(7600), 26); m = mel(F); B = np.maximum(0, np.minimum((m[:, None] - c[:-2]) / (c[1:-1] - c[:-2]), (c[2:] - m[:, None]) / (c[2:] - c[1:-1])))
def spec(x): n = len(x) // 80; p = np.pad(x, (200, 400)); w = np.hanning(400); return 10 * np.log10(np.abs(np.fft.rfft(p[np.arange(n)[:, None] * 80 + np.arange(400)] * w, 512)) ** 2 @ B + 1e-3)
X, Y, K = [], [], []
for i, d in D.items():
    S = spec(d['x']); S = np.maximum(S, S.max() - 62); al = d['al']; T0 = np.array([a[1][0] for a in al]); T1 = np.append(T0[1:], d['dur']); P = [PHONES.index(a[0]) for a in al]; q = [0, 0] + P + [0, 0]; lev = np.log10(np.mean(d['x'] ** 2))
    for k, a in enumerate(al):
        s, e = T0[k], T1[k]; L = max(e - s, .02); u = (np.arange(len(S)) * .005 - s) / L; w = np.interp(u, [0, .2, .8, 1], [0, 1, 1, 0]) * (u > 0) * (u < 1)
        if w.sum() < .5: w = np.exp(-.5 * ((u - .5) / .3) ** 2)
        h = w * (u > .5); g = w * (u <= .5); av = lambda z: z @ S / (z.sum() + 1e-9); j = min(int((s + e) * 50), len(d['flt']) - 1); f = d['flt'][j]
        Y.append(np.r_[av(w), (av(h) - av(g)) * .5 if h.sum() > .3 and g.sum() > .3 else np.zeros(24)]); X.append(np.r_[FV[q[k + 1]], FV[q[k + 3]], FV[q[k]] * .5, FV[q[k + 4]] * .5, np.log(L / .08), np.log(L / .08) ** 2, f[12:14], f[12] ** 2, f[14:21], f[21:23], lev, 1.]); K.append((i, k, P[k]))
X, Y = np.array(X), np.array(Y); ids = np.array([k[0] for k in K]); ph = np.array([k[2] for k in K]); T = ~np.isin(ids, list(no)); R = np.zeros_like(Y); fold = np.array([hash(i) % 5 for i in ids]); ev = np.zeros(2)
FT = np.array([sum(map(ord, i)) % 5 for i in ids])
for p in range(1, len(PHONES)):
    M = ph == p
    if (M & T).sum() < 30: continue
    def fit(t): mu, sd = X[t].mean(0), X[t].std(0) + .3; A = (X[t] - mu) / sd; b = Y[t].mean(0); C = np.linalg.solve(A.T @ A + 40 * np.eye(A.shape[1]), A.T @ (Y[t] - b)); return lambda x: (x - mu) / sd @ C + b
    f0 = fit(M & T); R[M] = Y[M] - f0(X[M])
    for v in range(5): t, e = M & T & (FT != v), M & T & (FT == v); R[e] = Y[e] - fit(t)(X[e]) if e.any() else R[e]     # training phones: from the other four parts, so that the rest is not made small by the fit
    ev += [(R[M & T] ** 2).sum(), ((Y[M & T] - Y[M & T].mean(0)) ** 2).sum()]
SP = ph > 0; mu = R[T & SP].mean(0); C = np.cov((R[T & SP] - mu).T); l, E = np.linalg.eigh(C); l, E = l[::-1], E[:, ::-1]; Z = np.where(SP[:, None], (R - mu) @ E[:, :NZ] / np.sqrt(l[:NZ]), 0); Z = np.clip(Z, -3, 3)
print('phones', len(K), 'training', T.sum(), '| text, times and pitch give %.2f of the variance inside a phone kind | rest: SD %.1f dB for each value; %d numbers hold %.2f of it (each: %s)' % (1 - ev[0] / ev[1], np.sqrt(C.trace() / 48), NZ, l[:NZ].sum() / l.sum(), np.round(l[:NZ] / l.sum(), 2)))
nx = np.array([a[0] == b[0] and a[2] > 0 and b[2] > 0 for a, b in zip(K, K[1:])]) & T[1:]; print('correlation of each number with the same number in the next phone', np.round([np.corrcoef(Z[:-1][nx, j], Z[1:][nx, j])[0, 1] for j in range(NZ)], 2))
v = np.isin(ph, [PHONES.index(p) for p in VOW]); print('SD of each number, vowels', Z[v & T].std(0).round(2), 'other', Z[~v & SP & T].std(0).round(2)); print('mean over the bands of the first three:', *[np.round(E[:24, j].mean() * np.sqrt(l[j]), 1) for j in range(3)])
o = {i: Z[ids == i].astype(np.float32) for i in D}; o['_'] = dict(E=E[:, :NZ], l=l[:NZ], X=X[T], z=Z[T], ph=ph[T], ids=ids[T], k=np.array([k[1] for k in K])[T]); pickle.dump(o, open(sys.argv[2], 'wb'))
