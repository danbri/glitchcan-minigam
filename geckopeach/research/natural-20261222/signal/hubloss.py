"""The new part of the loss: distance of our sound to the recording of the same sentence, frame by frame, in chosen layers of HuBERT base (hubert.py). Each value is divided by its spread on recordings (stats.npz of layers.py)."""
from hubert import *
class Hub:
    def __init__(s, path, stats, layers, B, K, edge=2):
        """layers: numbers as in layers.py (0 to 6 convolutions, 7 input of the transformer, 8 to 19 its layers); B crops of K steps of 10 ms; edge: frames at each end that do not count"""
        s.ls = sorted(layers); s.top = max(0, s.ls[-1] - 7) if s.ls[-1] >= 7 else -1; s.P = load(path, max(s.top, 0)); z = np.load(stats); s.M = {j: (jnp.asarray(z[f'm{j}']), jnp.asarray(1 / (z[f's{j}'] + .1 * np.median(z[f's{j}'])))) for j in s.ls}; s.B, s.n, s.e = B, K * 160, edge
        if s.top < 0: s.P = {k: v for k, v in s.P.items() if k.startswith('feature_extractor')}
        s.t = {}   # centre of each frame, in samples
        n, c, st = s.n, 0., 1
        for i, (k, r) in enumerate(zip(K_, ST)): c += (k - 1) / 2 * st; st *= r; n = (n - k) // r + 1; s.t[i] = c + st * np.arange(n)
        for j in range(7, 20): s.t[j] = s.t[6]
    def feats(s, P, x):
        """x (B, T) -> {layer: (B, frames, values)}, divided by the spread"""
        C, H = (apply(P, x, s.top) if s.top > 0 else ([h.transpose(0, 2, 1) for h in convs(P, x, s.ls[-1] + 1)], []) if s.top < 0 else pre(P, x)); F = C + H if s.top >= 0 else C
        return {j: (F[j] - s.M[j][0]) * s.M[j][1] for j in s.ls}
    def dist(s, fa, fb, ok):
        """[layers]: mean over the frames of the root mean square over the values. ok (B, K): 1 = inside the sentence"""
        o = []
        for j in s.ls: w = ok[:, np.minimum((s.t[j] / 160).astype(int), ok.shape[1] - 1)] * jnp.asarray(((s.t[j] > s.e * 320) & (s.t[j] < s.n - s.e * 320)).astype(np.float32)); r = jnp.sqrt(((fa[j] - fb[j]) ** 2).mean(-1) + 1e-6); o.append((r * w).sum() / (w.sum() + 1e-6))
        return jnp.stack(o)
K_ = K
def pre(P, x): return apply({**P}, x, 1) if 'encoder.layers.0.layer_norm.weight' in P else (_ for _ in ()).throw(ValueError('layer 7 alone is not made'))
