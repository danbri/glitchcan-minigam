"""How strong are the noise and the pulses in the corrected sound?   python3 parts.py <root> <ids> <net.pkl> <amount> [folder with the .npz of fit.py ...]   -> dB of noise against pulses in 7 bands, voiced periods; first line: without a correction"""
import sys, pickle; sys.argv, A = [sys.argv[0], *sys.argv[1:4], 'x', '1'], sys.argv; from model import *; import apply as AP
root, ids, net, much, *fits = A[1:]; Z = pickle.load(open(net, 'rb')); P = jax.tree.map(jnp.asarray, Z['P']); E = [100, 500, 1000, 1700, 2500, 3500, 4500, 7000]; R = {}
def bands(x, on): m = 512; w = np.hanning(m); q = [i for i in range(0, len(x) - m, 128) if on[i:i + m].min() > 0]; S = np.array([np.abs(np.fft.rfft(x[i:i + m] * w)) ** 2 for i in q]).sum(0); f = np.arange(257) * FS / m; return np.array([S[(f >= a) & (f < b)].sum() for a, b in zip(E, E[1:])])
@jax.jit
def nums(P, b): h = trunk(P, b['F']); e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q'], jnp.zeros((*b['g'].shape, Z['chance']))], -1); return run(P['p2'], act(run(P['p1'], e))), run(P['n2'], act(run(P['n1'], e)))
split = jax.jit(lambda A, H, b: pulsed(A, H.reshape(*H.shape[:2], 4, NB), b['g'], b['T'], b['m'], b['v'], b['n1']))
for i in ids.split(','):
    d = load(root, i, 'true'); b = AP.stack(P, Z, d, 1); g, v = np.load(f'{root}/teacher/{i}.vo.npy'); t = g * FS; on = np.zeros(b['v'].shape[1]); [on.__setitem__(slice(int(p), int(q)), 1) for p, q, u in zip(t, t[1:], v) if u > 0 and q - p < 240]; A_, H_ = nums(P, b); o = {'now': (0 * A_, 0 * H_), 'net': (float(much) * A_, float(much) * H_)}
    for f in fits: F = np.load(f'{f}/{i}.npz'); pad = lambda x: jnp.asarray(np.pad(x.astype(np.float32), [(0, b['g'].shape[1] - len(x))] + [(0, 0)] * (x.ndim - 1))[None]); o[f] = (pad(F['A']), pad(F['H']))
    for n, (a_, h_) in o.items(): y, z = split(a_, h_, b); R.setdefault(n, []).append((bands(np.asarray(y[0]), on), bands(np.asarray(z[0]), on)))
    R.setdefault('teacher', []).append((bands(d['t'] / 8192, on), bands(d['t'] / 8192, on)))
print('bands', E); T = sum(r[0] for r in R['teacher'])
for n, r in R.items(): p, z = (sum(q[k] for q in r) for k in (0, 1)); print(n, 'noise against pulses', (10 * np.log10(z / p)).round(1), 'pulses against the teacher', (10 * np.log10(p / T)).round(1), 'noise against the teacher', (10 * np.log10(z / T)).round(1))
