"""regions.py <work dir>: where in time is our voice far from real speech? Distance of each frame to its nearest real frame (layers 3, 6, 9), by phone class and by distance to a phone boundary.
Our phone times are the planner's. The real speaker (bdl or slt, out of the bank) gets them through DTW on WavLM layer 9. Gap = ours - real of the same class; part = time x gap, as a share of the total."""
import json, os, sys, io
import numpy as np, soundfile as sf
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]
import evalear as V, swap as S, norm as N
from feats import embed, LAY
Q = np.load(W + '/pca.npz'); Q = {k: Q[k] for k in Q}
C = {'vowel': 'AA AE AH AO AW AX AY EH ER EY IH IY OW OY UH UW'.split(), 'l r w y': 'L R W Y'.split(), 'nasal': 'M N NG'.split(), 'stop, affricate': 'P T K B D G CH JH'.split(), 'fricative, h': 'S Z SH ZH F TH V DH HH'.split()}
cl = lambda p: next((k for k, v in C.items() if p.rstrip('012') in v), 'silence')
def off(raw):
    """start of norm()'s cut in the raw clip, s"""
    x, fs = sf.read(raw); from math import gcd; from scipy.signal import resample_poly, fftconvolve
    g = gcd(16000, fs); x = fftconvolve(resample_poly(x, 16000 // g, fs // g), N.BAND, 'same'); a, _ = N.active(x); return max(0, np.flatnonzero(a)[0] * 160 - 800) / 16000
rows = []
for v, b in (('man-now', 'bdl'), ('woman-now', 'slt')):
    ph = json.load(open(f'{W}/raw/{v}/phones.json')); bank = {}
    for j, l in enumerate(LAY):
        for h in (0, 1):
            o = []
            for s in V.SP:
                if s == b: continue
                f = V.F['real-' + s]; c = np.r_[0, np.cumsum(f['nf'])]; o += [f['fr'][j][x:y:2].astype(np.float32) for x, y, i in zip(c, c[1:], f['ids']) if V.half[i] != h]
            bank[l, h] = np.concatenate(o)
    def nn(h, i, l): x = (h[l] - Q[f'm{l}']) @ Q[f'V{l}']; k = bank[l, V.half[i]]; return np.sqrt(np.maximum(((x ** 2).sum(1)[:, None] + (k ** 2).sum(1)[None] - 2 * x @ k.T).min(1), 0))
    for i in S.IDS[:12] + [q for q in V.IDS if q not in S.IDS][:12]:
        x, y = S.L(v, i), S.L('real-' + b, i); hx, ax = embed(S.P, x); hy, ay = embed(S.P, y); t0 = off(f'{W}/raw/{v}/{i}.wav'); t = (np.arange(hx.shape[1]) * 320 + 200) / 16000 + t0; seg = ph[i]
        k = np.array([next((n for n, (p, a, e) in enumerate(seg) if a <= u < e), -1) for u in t]); c = np.array([cl(seg[n][0]) if n >= 0 else 'silence' for n in k]); d = np.array([min(u - seg[n][1], seg[n][2] - u) * 1000 if n >= 0 else 0 for u, n in zip(t, k)])
        m = S.path(y, x); fy = (np.arange(hy.shape[1]) * 4 + 2.5); mx = np.clip(np.round((m[np.clip(fy.astype(int), 0, len(m) - 1)] - 2.5) / 4).astype(int), 0, len(c) - 1)
        rows.append((v, i, {l: nn(hx, i, l) for l in (3, 6, 9)}, {l: nn(hy, i, l) for l in (3, 6, 9)}, c, d, c[mx], d[mx], ax, ay)); print(v, i, file=sys.stderr, flush=True)
for v in ('man-now', 'woman-now'):
    q = [r for r in rows if r[0] == v]; cat = lambda k, a: np.concatenate([r[k][r[a]] for r in q]); c, d, cy, dy = cat(4, 8), cat(5, 8), cat(6, 9), cat(7, 9)
    print(f'\n{v}, {len(q)} sentences\n\n| region | time, % | ' + ' | '.join(f'layer {l}: real, ours, part of the gap' for l in (3, 6, 9)) + ' |\n|---|---|---|---|---|')
    X = {l: np.concatenate([r[2][l][r[8]] for r in q]) for l in (3, 6, 9)}; Y = {l: np.concatenate([r[3][l][r[9]] for r in q]) for l in (3, 6, 9)}
    regs = [(k, c == k, cy == k) for k in list(C) + ['silence']] + [('to 20 ms from a boundary', (d < 20) & (c != 'silence'), (dy < 20) & (cy != 'silence')), ('20 to 40 ms', (d >= 20) & (d < 40), (dy >= 20) & (dy < 40)), ('more than 40 ms', d >= 40, dy >= 40)]
    for n, a, b in regs: print(f'| {n} | {100 * a.mean():.0f} | ' + ' | '.join('%.2f, %.2f, %.0f %%' % (Y[l][b].mean(), X[l][a].mean(), 100 * a.mean() * (X[l][a].mean() - Y[l][b].mean()) / (X[l].mean() - Y[l].mean())) for l in (3, 6, 9)) + ' |')
