"""Controls of check.md, test B, for the man, behind the tube (as apply2.py).   python3 controls.py <root of make.mjs> <folder of corner.mjs> <net.pkl> <out folder> <noises of the engine>
Arms: tube = the form of `sharp`; flat = each pulse gets the mean correction of its sentence; later = the right correction 100 ms too late. Each with the sharp closing and the same balance of pulses and noise.
And   python3 controls.py colour <folder of the arm> <folder of the goal> <out folder>: one filter for each sentence, so that the mean spectrum of the arm is that of the goal (24 bands)."""
import glob, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../../learned-correction-20261230/scripts', H + '/../../../correction-other-half-20261230/scripts']; A = sys.argv[1:]; sys.argv = ['x', 'r', 'true', 'net', 'o', '1', 'none']
import numpy as np, soundfile as sf
from model import *
if A[0] == 'colour':
    from scipy.signal import firwin2, fftconvolve; W = np.asarray(spread(24, 513))
    def cover(x): X = np.abs(np.fft.rfft(np.pad(x, (0, -len(x) % 1024)).reshape(-1, 1024) * np.hanning(1024), axis=1)) ** 2; return np.log(X.mean(0) @ W.T / W.sum(1) + 1e-12)
    for f in glob.glob(A[1] + '/*/*.wav'):
        k = f[len(A[1]):]; x, y = (sf.read(d + k)[0] for d in A[1:3]); os.makedirs(os.path.dirname(A[3] + k), exist_ok=True); sf.write(A[3] + k, fftconvolve(x, firwin2(1025, np.linspace(0, 1, 513), np.exp(.5 * (cover(y) - cover(x)) @ W)), 'same'), FS, subtype='FLOAT')
    sys.exit()
import apply as A0, pickle; from cor import add; from split import CP, CN
root, wc, net, out, noises = A; Z = pickle.load(open(net, 'rb')); P = jax.tree.map(jnp.asarray, Z['P']); assert not Z['chance']; up = lambda c, d: np.clip((c - 900) / 300, 0, 1) * d / 8.686; much = .8
@jax.jit
def numbers(P, b): h = trunk(P, b['F']); e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q']], -1); return run(P['p2'], act(run(P['p1'], e))), run(P['n2'], act(run(P['n1'], e)))
@jax.jit
def sound(S, H, b): y, n = pulsed(S, H, b['g'], b['T'], b['m'], b['v'], b['n1']); return y + n
for i in sorted(f.split('/')[-1][:-5] for f in glob.glob(root + '/true/*.json')):
    d = add(load(root, i, 'true'), wc, 2.); n = len(d['x'][0]); K = len(d['g']); g = d['g']; v = d['Q'][:, 5]; on = np.clip(2 * v - .5, 0, 1)[:, None]; w = v / v.sum()
    for j, s in enumerate(noises.split(','), 1):
        b = A0.stack(P, Z, d, j); U, N = (np.asarray(q)[0] for q in numbers(P, b)); u, h = U[:K], N[:K]; late = lambda c: np.stack([np.interp(g - .1, g, q) for q in c.T], 1)
        for a, (p, q) in dict(tube=(u, h), flat=(np.repeat((w @ u)[None], K, 0), np.repeat((w @ h)[None], K, 0)), later=(late(u), late(h))).items():
            p, q = much * p, (much * q).reshape(K, 4, NB) + on[..., None] * up(CN, -12); p = p.copy(); p[:, :BANDS] += on * up(CP, 3); S = np.zeros((1, *U.shape), np.float32); T = np.zeros((1, len(U), 4, NB), np.float32); S[0, :K], T[0, :K] = p, q; y = np.asarray(sound(S, T, b))[0][:n]; assert np.isfinite(y).all(); os.makedirs(f'{out}/{a}/{s}', exist_ok=True); sf.write(f'{out}/{a}/{s}/{i}.wav', y, FS, subtype='FLOAT')
    print(i, 'pulses with voice %.2f, of them with the whole balance %.2f' % (np.mean(v > .5), np.mean(on > .99)), flush=True)
