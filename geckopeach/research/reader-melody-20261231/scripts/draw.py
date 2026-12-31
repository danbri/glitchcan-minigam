"""Melodies of net.py for the texts and times of a table.   python3 draw.py <net.pkl> <table prefix,...> <out.npy>     T, T1: chance in the level and inside a syllable; MEAN=1: no chance; SEED; N: draw N readings and take the one of the middle probability (MODE=best: the most probable; MODE=near: the one that is most like the others)
The sentences of a paragraph come one after the other: each one hears the height and the end of the one before."""
import os, pickle, sys; from net import *; from train import Data, batches, SIZES; from tables import UNIT
def near(Y, on):
    """for each sentence the reading with the highest mean r with the other readings"""
    Z = Y * on[None, :, :, None]; n = 4 * np.maximum(1, on.sum(1)); Z = (Z - Z.sum((2, 3), keepdims=True) / n[None, :, None, None]) * on[None, :, :, None]; Z = Z / np.sqrt((Z ** 2).sum((2, 3), keepdims=True) + 1e-9); return np.einsum('abcd,ebcd->ab', Z, Z).argmax(0)
def melodies(net, D, T=1., T1=1., mean=False, seed=0, N=1, mode='middle'):
    w = {k: jnp.asarray(v) for k, v in net['w'].items()}; X = D.T; out = np.zeros((len(D.y) - 1, 4), np.float32); f = jax.jit(lambda x, on, key: draw(w, x, on, key, T, T1, mean)); at = {(q['reader'], q['id'].rsplit('_', 1)[0], q['index']): j for j, q in enumerate(X.S)}; before = np.array([at.get((q['reader'], q['id'].rsplit('_', 1)[0], q['index'] - 1), -1) for q in X.S]); turn = np.zeros(len(X.S), int)
    for j in range(len(turn)): # a sentence waits for the one before it
        k = j; n = 0
        while before[k] >= 0 and n < 200: k = before[k]; n += 1
        turn[j] = n
    key = jax.random.PRNGKey(seed); s = D.x.shape[1] - 3; use = 'before' not in net['drop']
    for t in range(turn.max() + 1):
        J = np.flatnonzero((turn == t) & (D.size > 0))
        for i in batches(D.first[J], np.maximum(D.size[J], 2), np.random.default_rng(0), 2048, True):
            x, _, _, on = D.at(i); j = X.i[i[:, 0]]; b = before[j]; k = (b >= 0) & use; x[:, :, s:] = 0
            for r in np.flatnonzero(k): v = out[X.first[b[r]]:X.first[b[r] + 1]].mean(1); x[r, :, s] = 1; x[r, :, s + 1] = np.clip(v.mean(), -3, 3); x[r, :, s + 2] = np.clip(v[-2:].mean(), -3, 3)
            R = []
            for n in range(1 if mean else N): key, q = jax.random.split(key); R.append(jax.device_get(f(x, on, q)))
            Y, l = np.stack([r[0] for r in R]), np.stack([r[1] for r in R]); o = near(Y, on) if mode == 'near' and len(R) > 1 else np.argsort(l, 0)[-1 if mode == 'best' else len(R) // 2]; y = Y[o, np.arange(len(x))]; z = i >= 0; out[i[z]] = y[z]
    return out * UNIT
if __name__ == '__main__':
    e = os.environ.get; D = Data(*sys.argv[2].split(',')); y = melodies(pickle.load(open(sys.argv[1], 'rb')), D, float(e('T', 1)), float(e('T1', e('T', 1))), bool(e('MEAN')), int(e('SEED', 0)), int(e('N', 1)), e('MODE', 'middle')); np.save(sys.argv[3], y); print(sys.argv[3], y.shape, 'SD', y.std().round(2), 'of the readers', D.T.y[D.T.o > 0].std().round(2))
