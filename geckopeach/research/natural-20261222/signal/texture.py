"""Texture distance (Gram matrix over the frames of a sentence) of each file to its recording, in the layers of HuBERT base and in the four log-mel spectra.  python3 texture.py <data.pkl> <hubert.bin> <stats.npz> <out.json> <folder> ...
{folder: {id: {gram: [24], spread: [24], cent: [24]}}}: 20 layers as in layers.py, then the 4 spectra. gram: second moments, cent: covariance (without the mean), spread: mean and spread of each value."""
import sys
sys.argv = [sys.argv[0], 'dist'] + sys.argv[1:]
from layers import *
import wavloss
from net import lms, melfloor, S as SY
D = wavloss.D; P = load(sys.argv[3]); z = np.load(sys.argv[4]); out = sys.argv[5]; J = json.load(open(out)) if os.path.exists(out) else {}; M = [(jnp.asarray(z[f'm{j}']), jnp.asarray(1 / (z[f's{j}'] + .1 * np.median(z[f's{j}'])))) for j in range(20)]
def three(a, b, w):
    w = w / w.sum(); f = lambda h: (lambda m: (m, (h * w[:, None]).T @ h))((h * w[:, None]).sum(0)); (ma, A), (mb, B) = f(a), f(b); n = lambda x: jnp.sqrt((x ** 2).sum()); CA, CB = A - ma[:, None] * ma, B - mb[:, None] * mb; sd = lambda C: jnp.sqrt(jnp.maximum(jnp.diag(C), 1e-6)); return jnp.stack([n(B - A) / n(A), jnp.sqrt(((ma - mb) ** 2).mean()) + jnp.sqrt(((sd(CA) - sd(CB)) ** 2).mean()), n(CB - CA) / n(CA)])
@jax.jit
def f(P, x, n):
    o = [three((h[0] - m) * s, (h[1] - m) * s, (jnp.arange(nf) < nf * n / L).astype(jnp.float32)) for h, (m, s), nf in zip(feats(P, x), M, NF_)]; fl = melfloor(x[0], 1); a, b = lms(x[0], fl), lms(x[1], fl)
    for u, v, (_, _, h) in zip(a, b, SY.RES): m = u.mean(0); o.append(three((u - m) / 10, (v - m) / 10, (jnp.arange(u.shape[0]) * h < n).astype(jnp.float32)))
    return jnp.stack(o)
for p in sys.argv[6:]:
    J.setdefault(p, {})
    for w in sorted(glob.glob(p + '/*.wav')):
        i = os.path.basename(w)[:-4]
        if i in J[p] or i not in D or len(D[i]['x']) > L: continue
        y, _ = sf.read(w); x = fit(D[i]['x']); y = fit(y); a = np.convolve(x ** 2, np.ones(400), 'same'); m = a > a.max() * 10 ** -2.5; y = y * np.sqrt((x[m] ** 2).sum() / ((y[m] ** 2).sum() + 1e-9)); r = np.asarray(f(P, np.stack([x, y]).astype(np.float32), len(D[i]['x']))); J[p][i] = dict(gram=r[:, 0].round(5).tolist(), spread=r[:, 1].round(5).tolist(), cent=r[:, 2].round(5).tolist())
    json.dump(J, open(out, 'w')); print(p, len(J[p]), flush=True)
