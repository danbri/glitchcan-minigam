"""Can the 16 free amounts of each pulse (arm b of ../../network-or-engine-20261230) be known from the controls? Ridge and nearest neighbours, each sentence left out once. numpy only.
  python3 predict.py <controls.npz>"""
import sys, numpy as np; Z = np.load(sys.argv[1]); IDS = ['f1', 'f2', 'f3', 'f4', 'f5']; names = {k.split('/')[-1] for k in Z.files}; print(sorted(names))
def one(i, arm='b'):
    raw, gci, am = (Z[f'{arm}/{i}/{k}'] for k in ('raw', 'gci', 'am')); first = len(gci) - len(am); g = gci[first:]; t = g * 100; j = np.clip(t.astype(int), 0, len(raw) - 2); f = (t - j)[:, None]; at = lambda z: z[j] * (1 - f) + z[j + 1] * f; r = at(raw); d = np.concatenate([(at(np.roll(raw, -s, 0)) - at(np.roll(raw, s, 0))) for s in (3,)], 1); T = np.append(np.diff(g), .008); lp = np.log(np.clip(T, .002, .02) / .008); two = lambda v: v - .5 * (np.roll(v, 1) + np.roll(v, -1)); ok = (np.abs(am).sum(1) > .01) & (r[:, 21] > -3) & (T < .015); ok[:4] = ok[-4:] = False
    X = np.concatenate([np.tanh(r / 3), np.tanh(d), np.stack([2 * lp, np.tanh(20 * two(lp)), np.tanh(4 * two(r[:, 21]))], 1)], 1); sm = np.apply_along_axis(lambda v: np.convolve(np.pad(v, 3, 'edge'), np.ones(7) / 7, 'valid'), 0, am); prev = np.roll(am, 1, 0); return X[ok], am[ok], sm[ok], prev[ok]
D = {i: one(i) for i in IDS}; print('pulses', [len(D[i][0]) for i in IDS]); r2 = lambda y, p: 1 - ((y - p) ** 2).sum(0) / ((y - y.mean(0)) ** 2).sum(0)
def test(target, use):
    o = {}
    for i in IDS:
        cat = lambda k: np.concatenate([D[j][k] for j in IDS if j != i]); X, Y, V, W = use(cat(0), cat(3)), cat(target), use(D[i][0], D[i][3]), D[i][target]; m, s = X.mean(0), X.std(0) + 1e-6; X, V = (X - m) / s, (V - m) / s; mu = Y.mean(0)
        for l in (30, 300, 3000): B = np.linalg.solve(X.T @ X + l * np.eye(X.shape[1]), X.T @ (Y - mu)); o.setdefault(f'ridge {l}', []).append(((W - V @ B - mu) ** 2).sum(0)); 
        q = ((V[:, None] - X[None]) ** 2).sum(-1); n = np.argsort(q, 1)[:, :25]; o.setdefault('25 nearest', []).append(((W - Y[n].mean(1)) ** 2).sum(0)); o.setdefault('mean', []).append(((W - mu) ** 2).sum(0)); o.setdefault('zero', []).append((W ** 2).sum(0))
    base = np.sum(o['zero'], 0); return {k: (1 - np.sum(v, 0).sum() / base.sum(), (1 - np.sum(v, 0) / base).round(2)) for k, v in o.items()}
for name, t in (('amounts of each pulse', 1), ('their mean over 7 pulses', 2)):
    for w, use in (('controls', lambda x, p: x), ('controls and the pulse before', lambda x, p: np.concatenate([x, p], 1))):
        print(name, 'from', w); [print('   %-12s part of the power that is known: %.3f' % (k, v[0]), v[1]) for k, v in test(t, use).items() if k != 'zero']
A = np.concatenate([D[i][1] for i in IDS]); S_ = np.concatenate([D[i][2] for i in IDS]); print('power of the amounts', (A ** 2).mean().round(3), 'of the mean over 7 pulses', (S_ ** 2).mean().round(3))
