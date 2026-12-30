"""The melody and the pauses of real readers.   python3 train.py <folder with new-voice-away.*> <out.pkl> <minutes for each melody network> <test prefix (dev)> <prefix> ...
Order: pauses (women and men together), length of the pauses (a line), style (a line and its rest), then for each sex the melody: first with the style only, then also with the weight of each strong word (what the first network does not explain there)."""
import pickle, sys, zlib; from base import *
away, out, mins = sys.argv[1], sys.argv[2], float(sys.argv[3]); D, T = Table(sys.argv[4]), Table(*sys.argv[5:]); P = {}
for n, t in (('dev', D), ('learn', T)): print(n, 'sentences', len(t.S), 'women', sum(v == 'F' for v in t.sex.values()), 'men', sum(v == 'M' for v in t.sex.values()), 'width (st)', {k: round(float(v), 2) for k, v in t.width.items()}, flush=True)
FILES = dict(F=(f'{away}/new-voice-away.json', f'{away}/new-voice-away.bin'), M=(G + 'data/new-voice.json', G + 'data/new-voice.bin'))
# Pauses. Each reader has an own habit; the network learns the usual one.
def ps(t): return t.px, t.py[:, None], np.ones((len(t.py), 1), np.float32), t.pi
bce = lambda f, y: float(np.mean(np.logaddexp(0, f) - f * y)); X, Y, W, I = ps(T)
for g, f in FILES.items(): p = run(stored(*f, 'pause'), D.px, D.pi)[:, 0]; print('pauses of today', g, 'loss on dev', round(bce(p, D.py), 4), 'share', round(float((p > 0).mean()), 3), 'readers', round(float(D.py.mean()), 3))
w = fit(stored(*FILES['F'], 'pause'), X, Y, W, I, 'bce', 1.5, 1.5e-3, .2, .08, test=ps(D), say='pauses'); P['pause'] = put(w); p = run(w, D.px, D.pi)[:, 0]; print('pauses new', round(bce(p, D.py), 4), 'share over 0', round(float((p > 0).mean()), 3))
line = lambda X, Y, k: (lambda A: np.linalg.solve(A.T @ A + k * np.diag(np.r_[np.ones(A.shape[1] - 1), 0]), A.T @ Y))(np.c_[X, np.ones(len(X))]); at = lambda c, X: np.c_[X, np.ones(len(X))] @ c
c = line(T.lx, T.ly, 30.); e = D.ly - at(c, D.lx); P['pauseLength'] = c; P['pauseRest'] = float(np.std(T.ly - at(c, T.lx))); print('length of a pause: SD of ln', round(float(D.ly.std()), 3), 'rest', round(float(e.std()), 3), 'middle (s)', round(float(.1 * np.exp(np.median(D.ly))), 3))
# Style
P['style'] = {}
def usual(t, S): u = at(S['c'], t.u); return u
for g in 'FM':
    k = (T.g == g) & np.isfinite(T.z[:, 0]); Z = T.z[k].copy(); U = T.u[k]; mu, sd = np.nanmean(Z, 0), np.nanstd(Z, 0); Z = (Z - mu) / sd; c = np.stack([line(U[np.isfinite(z)], z[np.isfinite(z)], 60.) for z in Z.T], 1); R = Z - at(c, U); ok = np.isfinite(R).all(1); C = np.cov(R[ok].T); L = np.linalg.cholesky(C + 1e-6 * np.eye(5)); q = R @ np.linalg.inv(L).T; j = np.flatnonzero(k); row = {(T.S[a]['reader'], T.S[a]['text'], T.S[a]['at'], T.S[a]['place']): z for z, a in enumerate(j)}; nb = []
    for z, a in enumerate(j):
        v = T.S[a]; w = [row.get((v['reader'], v['text'], v['at'], v['place'] + 1)), row.get((v['reader'], v['text'], v['at'] + 1, 0))]; w = w[0] if w[0] is not None else w[1]
        if w is not None and np.isfinite(q[z]).all() and np.isfinite(q[w]).all(): nb.append((z, w))
    nb = np.array(nb, int).reshape(-1, 2)
    keep = [float(np.corrcoef(q[nb[:, 0], i], q[nb[:, 1], i])[0, 1]) for i in range(5)] if len(nb) > 50 else [0.] * 5; kd = (D.g == g) & np.isfinite(D.z).all(1); Zd = (D.z[kd] - mu) / sd; P['style'][g] = S = dict(mu=mu, sd=sd, c=c, L=L, keep=np.clip(keep, 0, .9), n=int(k.sum()), pairs=len(nb)); print('style', g, 'SD (height, ln width, slope, last, ln speed)', sd.round(3), 'mean', mu.round(3), '\n   explained by the text, other readers', (1 - ((Zd - at(c, D.u[kd])) ** 2).mean(0) / Zd.var(0)).round(3), 'neighbours', np.round(keep, 2), len(nb)); print('   between the five:\n', np.corrcoef(R[ok].T).round(2), flush=True)
# Melody
P['pitch'] = {}; P['weight'] = {}; P['width'] = dict(T.width)
def r2(y, f, o): m = (y * o).sum() / o.sum(); return 1 - (((y - f) ** 2) * o).sum() / (((y - m) ** 2) * o).sum()
def inner(y, i, o): # less the mean of each sentence
    n = i.max() + 1; a = np.bincount(i, (y * o).sum(1), n) / np.maximum(1, np.bincount(i, o.sum(1), n)); return y - a[i][:, None]
def sel(t, g, S):
    k = np.isin(t.i, np.flatnonzero((t.g == g) & np.isfinite(t.z[:, 0]))); Z = np.clip(np.nan_to_num((t.z[:, :4] - S['mu'][:4]) / S['sd'][:4]), -2.5, 2.5); return np.c_[t.x[k], Z[t.i[k]]].astype(np.float32), t.y[k] / UNIT, t.o[k], t.i[k], t.strong[k]
OTHER = .5 # weight of the readers of the other sex; the same start for both voices: the network of the woman (96 wide)
for g in 'FM':
    S = P['style'][g]; q = [sel(T, h, P['style'][h]) for h in 'FM']; X, Y, O, I, A = [np.concatenate(v) for v in zip(*q)]; O = O * np.concatenate([np.full((len(v[0]), 1), 1. if h == g else OTHER) for h, v in zip('FM', q)]).astype(np.float32); x, y, o, i, a = sel(D, g, S); old = stored(*FILES[g], 'pitch'); f = run(old, x[:, :-4], i); say = lambda n, f: print(g, n, 'explained on other readers: all', round(r2(y, f, o), 3), 'inside a sentence', round(r2(inner(y, i, o), inner(f, i, o), o), 3), 'SD', round(float(np.std(f[o > 0]) * 3), 2), 'readers', round(float(np.std(y[o > 0]) * 3), 2), flush=True)
    b = (inner(f, i, o) * inner(y, i, o) * o).sum() / (inner(f, i, o) ** 2 * o).sum(); say('melody of today', f); say(f'melody of today x {b:.2f}', inner(f, i, o) * b)
    n1 = fit(wider(stored(*FILES['F'], 'pitch'), 4), X, Y, O, I, 'mse', mins, 1.5e-3, .2, .03, test=(x, y, o, i), say=g + ' style'); f1 = run(n1, x, i); say('readers, style known', f1); z = x.copy(); z[:, -4:] = at(S['c'], D.u)[i][:, :4]; say('readers, style from the text', run(n1, z, i))
    F1 = run(n1, X, I); wt = lambda y, f, o, a: np.where((o > 0).sum(1) > 1, ((y - f) * (o > 0)).sum(1) / np.maximum(1, (o > 0).sum(1)), 0) * a; R, r = wt(Y, F1, O, A), wt(y, f1, o, a); sd = float(R[A > 0].std()); q = np.abs(R[A > 0]) / sd; P['weight'][g] = dict(sd=sd, over2=float((q > 2).mean())); print(g, 'weight of a strong word: SD', round(3 * sd, 2), 'semitones; other readers', round(3 * float(r[a > 0].std()), 2))
    n2 = fit(wider(n1, 1), np.c_[X, np.clip(R / sd, -3, 3)].astype(np.float32), Y, O, I, 'mse', mins, 1e-3, .15, .02, test=(np.c_[x, np.clip(r / sd, -3, 3)].astype(np.float32), y, o, i), say=g + ' weight'); say('readers, style and weights known', run(n2, np.c_[x, np.clip(r / sd, -3, 3)].astype(np.float32), i)); say('  the same network, weights 0', run(n2, np.c_[x, r * 0].astype(np.float32), i)); P['pitch'][g] = put(n2)
    pickle.dump(P, open(out, 'wb'))
