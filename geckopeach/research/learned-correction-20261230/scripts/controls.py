"""Controls of check.md, test B.   python3 ctrl.py <root of make.mjs> <net.pkl> <out folder> <engine noises>     (apply.py and model.py of this folder)
Arms: small, pulses, noise, flat, slow, later, colour, teachercolour, now, teacher. Columns of the .bin file: voice, then one noise part for each number."""
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); root, net, out, noises = sys.argv[1:5]; sys.argv = ['x', root, 'true', net, out, noises, 'none']
import apply as A; from model import *; import soundfile as sf; from scipy.signal import firwin2, fftconvolve
N = A.Net(net); Z, P = N.Z, N.P; ids = sorted(f.split('/')[-1][:-5] for f in glob.glob(root + '/true/*.json')); S = noises.split(','); M = .75
@jax.jit
def numbers(P, b): h = trunk(P, b['F']); e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q']], -1); return M * run(P['p2'], act(run(P['p1'], e))), M * run(P['n2'], act(run(P['n1'], e)))
@jax.jit
def sound(U, H, b): y, n = pulsed(U, H.reshape(*H.shape[:2], 4, NB), b['g'], b['T'], b['m'], b['v'], b['n1']); return y + n
def cover(x): X = np.abs(np.fft.rfft(np.pad(x, (0, -len(x) % 1024)).reshape(-1, 1024) * np.hanning(1024), axis=1)) ** 2; W = np.asarray(spread(24, 513)); return np.log(X.mean(0) @ W.T / W.sum(1) + 1e-12), W
def coloured(x, y): a, W = cover(x); b, _ = cover(y); g = np.exp(.5 * (b - a) @ W); return fftconvolve(x, firwin2(1025, np.linspace(0, 1, 513), g), 'same')
for i in ids:
    d = load(root, i, 'true'); n = len(d['x'][0]); K = len(d['g']); g = d['g']; k = np.arange(K); D = np.abs(g[:, None] - g[None]); v = d['Q'][:, 5]
    for j, s in enumerate(S, 1):
        b = A.stack(P, Z, d, j); U, H = map(np.array, numbers(P, b)); u, h = U[0, :K], H[0, :K]; o = {}
        def make(a, c, b=b): a2, c2 = np.zeros_like(U), np.zeros_like(H); a2[0, :K], c2[0, :K] = a, c; return np.asarray(sound(jnp.asarray(a2), jnp.asarray(c2), b))[0][:n]
        now = (d['x'][0] + 0. + d['x'][j]) / 8192; o['now'] = now; o['small'] = make(u, h); o['pulses'] = make(u, 0 * h); o['noise'] = make(0 * u, h); w = v / v.sum(); o['flat'] = make(np.repeat((w @ u)[None], K, 0), np.repeat((w @ h)[None], K, 0)); q = (D < .035).astype(float); q /= q.sum(1, keepdims=True); o['slow'] = make(q @ u, q @ h)
        L = np.stack([np.interp(g - .1, g, c) for c in np.c_[u, h].T], 1); o['later'] = make(L[:, :u.shape[1]], L[:, u.shape[1]:]); t = d['t'][:n] / 8192; o['teacher'] = t; o['colour'] = coloured(now, o['small']); o['teachercolour'] = coloured(now, t)
        for a, y in o.items(): os.makedirs(f'{out}/{a}/{s}', exist_ok=True); assert np.isfinite(y).all(); sf.write(f'{out}/{a}/{s}/{i}.wav', y, FS, subtype='FLOAT')
    print(i, 'mean size of the correction of the pulses %.2f, the part that moves %.2f, faster than 70 ms %.2f' % tuple(np.sqrt((np.average(z ** 2, axis=0, weights=v)).mean()) for z in (u, u - w @ u, u - q @ u)), flush=True)
