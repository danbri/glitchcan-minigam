#!/usr/bin/env python3
"""C6 of CHECK.md: change only the spread between phones of ONE kind, moving filter, no World in the sound.   python3 habit.py <data-rel2.pkl> <folder man> <folder rec-g0> <out>
habit of a voiced phone = its mean envelope (24 mel bands, level of each frame away) minus the mean of its kind over the 20 sentences (kinds with 5 phones or more)."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, glob, pickle, numpy as np, soundfile as sf
from scipy.signal import stft, istft
from scipy.ndimage import gaussian_filter1d as G
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/..', H + '/../../ear/scripts']; from norm import norm; from vary import analyse, E as EDGE, C, F as FQ
VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX L R W Y M N NG'.split()); D = pickle.load(open(sys.argv[1], 'rb')); OUT = sys.argv[4]; ONLY = sys.argv[5:]
def spec(x):
    X = stft(np.pad(x, (0, 80)), 16000, nperseg=640, noverlap=560, nfft=1024)[2]; return X, np.abs(X.T) ** 2 + 1e-12
FB = np.array([np.interp(FQ, EDGE[i:i + 3], [0, 1, 0], 0, 0) for i in range(24)]); FB /= FB.sum(1, keepdims=True); f2 = np.log(np.maximum(FQ, 1)); c2 = np.log(C)
def prep(folder):
    o = {}
    for f in sorted(glob.glob(folder + '/*.wav')):
        i = os.path.basename(f)[:-4]; x, fs = sf.read(f)
        if fs != 16000: from scipy.signal import resample_poly; x = resample_poly(x, 16000, fs)
        X, P = spec(x); L = np.log(P @ FB.T); L -= L.mean(1, keepdims=True); al = D[i]['al']; T0 = [a[1][0] for a in al]; T1 = T0[1:] + [D[i]['dur']]; q = []
        for a, s, e in zip(al, T0, T1):
            if a[0] not in VO: continue
            u = (np.arange(len(L)) * .005 - s) / max(e - s, .02); w = np.interp(u, [0, .2, .8, 1], [0, 1, 1, 0]) * (u > 0) * (u < 1)
            if w.sum() > .5: q.append((a[0], s, e, w @ L / w.sum()))
        o[i] = (x, X, P, q)
    return o
def habits(V):
    K = {}
    for i, (_, _, _, q) in V.items():
        for j, t in enumerate(q): K.setdefault(t[0], []).append((i, j, t[3]))
    return {(i, j): (m - np.mean([z[2] for z in v], 0), p) for p, v in K.items() if len(v) >= 5 for i, j, m in v}
def apply(v, i, d):
    x, X, P, q = v; g = np.zeros((X.shape[1], 24))
    for j, (p, s, e, m) in enumerate(q):
        if (i, j) in d: t = np.arange(len(g)) * .005; g += ((t >= s) & (t < e))[:, None] * np.clip(d[i, j], -2.8, 2.8)
    g = G(g, 2, axis=0); g = np.array([np.interp(f2, c2, r) for r in g]); r = P[:len(g)]; k = np.log((np.exp(g) * r).sum(1) / r.sum(1)); g -= k[:, None] * (np.abs(g).max(1) > 1e-6)[:, None]
    return istft(X * np.exp(g.T / 2), 16000, nperseg=640, noverlap=560, nfft=1024)[1][:len(x)]
M, U = prep(sys.argv[2]), prep(sys.argv[3]); ids = sorted(set(M) & set(U)); M, U = {i: M[i] for i in ids}, {i: U[i] for i in ids}; hm, hu = habits(M), habits(U); r = np.random.default_rng(4); sh = {}
for p in {v[1] for v in hm.values()}: k = [q for q in hm if hm[q][1] == p]; n = r.permutation(len(k)); sh.update({k[a]: k[b] for a, b in zip(n, np.roll(n, 1))})
assert set(hm) == set(hu); print('sentences', len(ids), 'voiced phones', len(hm))
ARM = {'man-same': (M, lambda k: 0 * hm[k][0]), 'man-U': (M, lambda k: -hm[k][0]), 'man-U5': (M, lambda k: -.5 * hm[k][0]), 'man-S': (M, lambda k: hm[sh[k]][0] - hm[k][0]),
       'g0-k0.8': (U, lambda k: -.2 * hu[k][0]), 'g0-k0.9': (U, lambda k: -.1 * hu[k][0]), 'g0-k1.1': (U, lambda k: .1 * hu[k][0]), 'g0-k1.2': (U, lambda k: .2 * hu[k][0]), 'g0-T5': (U, lambda k: .5 * (hm[k][0] - hu[k][0])),
       'g0-same': (U, lambda k: 0 * hu[k][0]), 'g0-U': (U, lambda k: -hu[k][0]), 'g0-T': (U, lambda k: hm[k][0] - hu[k][0]), 'g0-S': (U, lambda k: hm[sh[k]][0] - hu[k][0])}
for a, (V, f) in ARM.items():
    if ONLY and a not in ONLY: continue
    os.makedirs(f'{OUT}/{a}', exist_ok=True); d = {k: f(k) for k in hm}
    for i in ids: y = apply(V[i], i, d); sf.write(f'{OUT}/{a}/{i}.wav', y * min(1, .98 / np.abs(y).max()), 16000)
    W = prep(f'{OUT}/{a}'); h = habits(W); sd = np.sqrt(np.mean([h[k][0] ** 2 for k in h], 0)) * 10 / np.log(10); e = np.sqrt(np.mean([(h[k][0] - hm[k][0]) ** 2 for k in h], 0)) * 10 / np.log(10); e2 = np.sqrt(np.mean([(W[i][3][j][3] - M[i][3][j][3]) ** 2 for i, j in h], 0)) * 10 / np.log(10)
    print('%-9s SD of the habits, dB: %.2f %.2f %.2f | distance of the habits to the man %.2f | of the whole phone %.2f' % (a, sd[:8].mean(), sd[8:16].mean(), sd[16:].mean(), e.mean(), e2.mean()), flush=True)
