"""Distance of each file to the recording of the same sentence in every layer of HuBERT base, and the present spectral loss.
  python3 layers.py stats <data.pkl> <hubert.bin> <out stats.npz>                         mean and spread of each value on 60 recordings of the training list
  python3 layers.py dist <data.pkl> <hubert.bin> <stats.npz> <out.json> <folder> ...      {folder: {id: {rms: [20], abs: [20], cos: [20], spec: x}}}; 20 = 7 convolutions + input of the transformer + 12 layers; keeps what is there"""
import sys, json, pickle, glob
from hubert import *
sys.path[:0] = [os.path.dirname(os.path.abspath(__file__)) + '/../ctrl']
import soundfile as sf
L = 56000; NF_ = [L]
for k, s in zip(K, ST): NF_.append((NF_[-1] - k) // s + 1)
NF_ = NF_[1:] + [NF_[-1]] * 13
def feats(P, x): C, H = apply(P, x); return C + H
fit = lambda x: np.pad(x[:L], (0, max(0, L - len(x)))).astype(np.float32)
if __name__ == '__main__':
    D = pickle.load(open(sys.argv[2], 'rb')); P = load(sys.argv[3])
    if sys.argv[1] == 'stats':
        from ctrl import split
        U = json.load(open('/home/user/wt-diff-dl/ctrl/usable.json')); tr, va, te = split(D, U, 999); I = [i for i in tr if len(D[i]['x']) < L][::8][:60]; assert not set(I) & set(va + te)
        f = jax.jit(lambda P, x, n: [(jnp.sum(h[0][:, :] * m[:, None], 0), jnp.sum(h[0] ** 2 * m[:, None], 0), m.sum()) for h, nf in zip(feats(P, x[None]), NF_) for m in [(jnp.arange(nf) < nf * n / L).astype(jnp.float32)]]); S = None
        for i in I: r = jax.tree.map(lambda v: np.asarray(v, np.float64), f(P, fit(D[i]['x']), len(D[i]['x']))); S = r if S is None else jax.tree.map(np.add, S, r)
        o = {}
        for j, (a, b, n) in enumerate(S): m = a / n; o[f'm{j}'] = m.astype(np.float32); o[f's{j}'] = np.sqrt(np.maximum(b / n - m * m, 0)).astype(np.float32); print(j, NF_[j], 'spread: median %.4f min %.5f max %.3f' % (np.median(o[f's{j}']), o[f's{j}'].min(), o[f's{j}'].max()))
        np.savez(sys.argv[4], **o); print(len(I), 'sentences'); sys.exit()
    import wavloss
    z = np.load(sys.argv[4]); M = [(jnp.asarray(z[f'm{j}']), jnp.asarray(1 / (z[f's{j}'] + .1 * np.median(z[f's{j}'])))) for j in range(20)]; out = sys.argv[5]; J = json.load(open(out)) if os.path.exists(out) else {}
    @jax.jit
    def f(P, x, n):
        o = []
        for h, (m, s), nf in zip(feats(P, x), M, NF_): w = (jnp.arange(nf) < nf * n / L).astype(jnp.float32); w = w / w.sum(); h = (h - m) * s; d = h[1:] - h[:1]; r = jnp.sqrt((d ** 2).mean(-1) + 1e-9); c = 1 - (h[1:] * h[:1]).sum(-1) / jnp.sqrt((h[1:] ** 2).sum(-1) * (h[:1] ** 2).sum(-1) + 1e-6); o.append(jnp.stack([(r * w).sum(-1), (jnp.abs(d).mean(-1) * w).sum(-1), (c * w).sum(-1)]))
        return jnp.stack(o)
    for p in sys.argv[6:]:
        J.setdefault(p, {})
        for w in sorted(glob.glob(p + '/*.wav')):
            i = os.path.basename(w)[:-4]
            if i in J[p] or i not in D or len(D[i]['x']) > L: continue
            y, fs = sf.read(w); assert fs == 16000; r = np.asarray(f(P, np.stack([fit(D[i]['x']), fit(y)]), len(D[i]['x'])))[..., 0]; J[p][i] = dict(rms=r[:, 0].round(5).tolist(), abs=r[:, 1].round(5).tolist(), cos=r[:, 2].round(5).tolist(), spec=round(float(wavloss.one(i, y)[0].mean()), 4))
        json.dump(J, open(out, 'w')); print(p, len(J[p]), flush=True)
