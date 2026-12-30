"""The correction: features, network, the two forms (filter behind the tube; pulse by pulse), distances, judges. JAX, 16 kHz. Arms: ../README.md, section 3."""
import glob, json, os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=' + os.environ.get('NT', '2')); os.environ['JAX_PLATFORMS'] = 'cpu'
import numpy as np, jax, jax.numpy as jnp
FS = 16000; HOP = 160; LATE = 82; BANDS = 32; NB = 24; PH = 16; HALFW = 288; NP = 200; CTX = 12
mel = lambda f: 2595 * np.log10(1 + np.asarray(f, float) / 700)
def spread(n, bins, lo=60., hi=7600., top=None):
    """(n, bins): numbers at places even on the scale of the ear -> each frequency of an FFT, straight lines between. top: over this frequency back to nothing at 9.5 kHz, as correction.js"""
    c = np.linspace(mel(lo), mel(hi), n); h = np.linspace(0, 8000, bins); f = mel(np.minimum(h, top or 8000)); return jnp.asarray(np.stack([np.interp(f, c, np.eye(n)[j]) for j in range(n)]) * (np.clip((9500 - h) / 2200, 0, 1) if top else 1), jnp.float32)
# ---- data
def load(root, i, kind):
    """one sentence: sounds (float32, moved so that they come as early as the teacher's), features each 10 ms, pulses"""
    J = json.load(open(f'{root}/{kind}/{i}.json')); x = np.fromfile(f'{root}/{kind}/{i}.bin', np.int16).reshape(-1, J['n']); x = np.pad(x[:, LATE:], ((0, 0), (0, LATE))); c = np.fromfile(f'{root}/{kind}/{i}.ctl', np.float32); s, m = J['steps'], len(J['names']); P = c[:J['rows'] * 40].reshape(-1, 40); K = c[J['rows'] * 40:].reshape(m, s).T
    f = f'{root}/teacher/{i}.bin'; t = np.fromfile(f, np.int16) if os.path.exists(f) else None; return features(P, K, J['names'], np.array(J['times'], np.float32), np.array(J['slack'], np.float32), np.array(J['level'], np.float32)) | dict(x=x, t=t, id=i, kind=kind)
def features(P, K, names, g, slack, level):
    s = len(K); P = P[np.minimum(np.arange(s), len(P) - 1)]; K = K.copy(); j = [names.index(k) for k in ('fc', 'pk')]; K[:, j] = np.log(np.maximum(K[:, j], 50.)); K = np.maximum(K, -12.); tm = np.arange(s) * .01; T = np.diff(g, append=g[-1] + .009); T = np.clip(T, .002, .02); v = np.minimum(1, 5 * np.exp(np.clip(level, -12, 3))); at = lambda y: np.interp(tm, g, y); vo = at(v); on = vo > .5; a = np.zeros(s); b = np.zeros(s); n = 0
    for k in range(s): n = n + 1 if on[k] else 0; a[k] = n
    n = 0
    for k in range(s)[::-1]: n = n + 1 if on[k] else 0; b[k] = n
    F = np.concatenate([P, K, np.stack([4 * np.log(at(T) / .009), vo, np.minimum(a, 30) / 10, np.minimum(b, 30) / 10, at(slack), np.clip(at(level), -6, 3)], 1)], 1).astype(np.float32); two = lambda u: u - .5 * (np.roll(u, 1) + np.roll(u, -1)); lT = np.log(T / .009)
    Q = np.stack([4 * lT, np.clip(40 * two(lT), -4, 4), slack, np.clip(level, -6, 3), np.clip(4 * two(level), -4, 4), v], 1).astype(np.float32); return dict(F=F, Q=Q, g=g.astype(np.float32))
# ---- network (plain dictionaries)
def dense(k, a, b, s=1.): return dict(w=s * jax.random.normal(k, (a, b)) / np.sqrt(a), b=jnp.zeros(b))
run = lambda p, x: x @ p['w'] + p['b']; act = lambda x: jax.nn.leaky_relu(x, .1)
def shifts(x, w):
    """layer of its own for each channel over time: w (n, channels)"""
    n = len(w); h = n // 2; X = jnp.pad(x, ((0, 0), (h, h), (0, 0))); T = x.shape[1]; return sum(X[:, j:j + T] * w[j] for j in range(n))
W, HID, DEEP = 128, 256, 3
def init(key, nin, form, chance, fine=0):
    k = iter(jax.random.split(key, 40)); w0 = lambda: jnp.zeros((7, W)).at[3].set(1.) + .05 * jax.random.normal(next(k), (7, W)); P = dict(i=dense(next(k), nin, W), s=w0(), B=[dict(c=w0(), a=dense(next(k), W, HID), b=dense(next(k), HID, W, .3)) for _ in range(DEEP)])
    if form == 'filter': P |= dict(h1=dense(next(k), W + chance, W), h2=dense(next(k), W, 2 * BANDS, .01))
    else: P |= dict(p1=dense(next(k), W + 6 + chance + fine, W), p2=dense(next(k), W, BANDS + PH, .01), n1=dense(next(k), W + 6 + chance + (4 * NB if fine else 0), W), n2=dense(next(k), W, 4 * NB, .01))
    return P
count = lambda P: sum(int(np.prod(v.shape)) for v in jax.tree.leaves(P))
def trunk(P, F):
    x = shifts(run(P['i'], F), P['s'])
    for b in P['B']: x = x + run(b['b'], act(run(b['a'], shifts(x, b['c']))))
    return x
SB, SN, SP = spread(BANDS, 513, top=7300.), spread(NB, 257, top=7300.), spread(PH, 513); SF = spread(BANDS, 257); LIM = 3.
soft = lambda z: LIM * jnp.tanh(z / LIM)
HANN = jnp.asarray(.5 - .5 * np.cos(2 * np.pi * np.arange(160) / 160), jnp.float32)
def frames(x, n, hop): N = (x.shape[-1] - n) // hop + 1; return x[..., jnp.arange(N)[:, None] * hop + jnp.arange(n)]
def filtered(G, x):
    """one filter each 5 ms (G: batch, 2 T, 32: ln of the size), pieces of 10 ms with half overlap. x: (batch, 160 T)"""
    B, N = x.shape; X = jnp.pad(x, (0, 0)) ; X = jnp.pad(x, ((0, 0), (80, 240))); f = frames(X, 160, 80)[:, :G.shape[1] + 1] * HANN; G = jnp.concatenate([G, G[:, -1:]], 1); y = jnp.fft.irfft(jnp.fft.rfft(jnp.pad(f, ((0, 0), (0, 0), (176, 176))), axis=-1) * jnp.exp(soft(G) @ SF), axis=-1); out = jnp.zeros((B, N + 1200)); i = jnp.arange(G.shape[1])[:, None] * 80 + jnp.arange(512); return out.at[:, i].add(y)[:, 256:256 + N]
def pieces(x, c, before, after, half, n):
    """windowed pieces of x round the times c (samples, float): rises from c - before, falls to c + after. -> pieces (batch, P, n), whole centres"""
    o = jnp.round(c).astype(int); d = jnp.arange(-half, half) - (c - o)[..., None]; w = jnp.where(d < 0, .5 + .5 * jnp.cos(jnp.pi * jnp.clip(d / before[..., None], -1, 0)), .5 + .5 * jnp.cos(jnp.pi * jnp.clip(d / after[..., None], 0, 1))); i = o[..., None] + jnp.arange(-half, half) + half; X = jnp.pad(x, ((0, 0), (half, half))); s = jnp.take_along_axis(X[:, None], jnp.clip(i, 0, X.shape[1] - 1), 2) * w * ((i >= 0) & (i < X.shape[1])); return jnp.pad(s, ((0, 0), (0, 0), (n // 2 - half, n // 2 - half))), o
def add(y, o, N):
    n = y.shape[-1]; i = jnp.clip(o[..., None] + jnp.arange(-n // 2, n // 2) + n, 0, N + 2 * n - 1); return jax.vmap(lambda a, b: jnp.zeros(N + 2 * n).at[a].add(b))(i, y)[:, n:n + N]
def pulsed(A, H, g, T, m, voice, noise):
    """A: (batch, P, 32 + 16) size and phase for each pulse; H: (batch, P, 4, 24) noise. g: times in samples, T: period after, m: there or not"""
    N = voice.shape[1]; B, P = g.shape; Tb = jnp.concatenate([T[:, :1], T[:, :-1]], 1); s, o = pieces(voice, g, Tb, T, HALFW, 1024); S = jnp.fft.rfft(s, axis=-1) * jnp.exp(soft(A[..., :BANDS]) @ SB + 1j * (3 * A[..., BANDS:]) @ SP); y = add(jnp.fft.irfft(S, axis=-1) * m[..., None], o, N)
    q = (g[..., None] + T[..., None] * jnp.arange(4) / 4).reshape(B, 4 * P); d = jnp.repeat(T / 4, 4, 1); db = jnp.concatenate([d[:, :1], d[:, :-1]], 1); s, o = pieces(noise, q, db, d, 80, 512); S = jnp.fft.rfft(s, axis=-1) * jnp.exp(soft(H.reshape(B, 4 * P, NB)) @ SN); return y, add(jnp.fft.irfft(S, axis=-1) * jnp.repeat(m, 4, 1)[..., None], o, N)
def at(x, u): i = jnp.clip(u.astype(int), 0, x.shape[1] - 2); f = jnp.clip(u - i, 0, 1)[..., None]; g = lambda j: jnp.take_along_axis(x, j[..., None], 1); return g(i) * (1 - f) + g(i + 1) * f
def fineof(b):
    """what only the control `fine` sees: for each pulse the teacher's size and phase against our voice part, and his spectrum at the four places"""
    T = b['T']; Tb = jnp.concatenate([T[:, :1], T[:, :-1]], 1); N = b['t'].shape[1]; Bn = SB / SB.sum(1, keepdims=True); X, Y = (jnp.fft.rfft(pieces(x, b['g'], Tb, T, HALFW, 1024)[0], axis=-1) for x in (b['v'], b['t'])); p = lambda Z: jnp.log((jnp.abs(Z) ** 2) @ Bn.T + 1e-6); c = (Y * jnp.conj(X)) @ Bn.T.astype(complex); c = c / jnp.sqrt((jnp.abs(X) ** 2 @ Bn.T) * (jnp.abs(Y) ** 2 @ Bn.T) + 1e-9)
    B, P = b['g'].shape; q = (b['g'][..., None] + T[..., None] * jnp.arange(4) / 4).reshape(B, 4 * P); d = jnp.repeat(T / 4, 4, 1); db = jnp.concatenate([d[:, :1], d[:, :-1]], 1); Sn = SN / SN.sum(1, keepdims=True); Z = jnp.log(jnp.abs(jnp.fft.rfft(pieces(b['t'], q, db, d, 80, 512)[0], axis=-1)) ** 2 @ Sn.T + 1e-6); return jnp.concatenate([p(Y) / 3, (p(Y) - p(X)) / 3, c.real, c.imag], -1), Z.reshape(B, P, 4 * NB) / 3
FINE = 4 * BANDS
def correct(P, b, noise, z, form, fine=False, much=1.):
    """b: F (batch, T + 2 CTX, features), Q, g, T, m, v (voice part). z: chance numbers, (batch, 2 T, c) or (batch, P, c); noise: our noise part -> the corrected sound. much: part of the correction that is used"""
    h = trunk(P, b['F'])
    if form == 'filter':
        h = h[:, CTX:-CTX]; N = h.shape[1]; h = jnp.repeat(h, 2, 1); u = run(P['h2'], act(run(P['h1'], jnp.concatenate([h, z], -1)))).reshape(h.shape[0], 2 * N, 2, BANDS); G = jnp.where((jnp.arange(2 * N) % 2 == 0)[None, :, None], u[:, :, 0], u[:, :, 1]); return filtered(much * G, b['v'] + noise)
    e = jnp.concatenate([at(h, b['g'] / HOP + CTX), b['Q'], z], -1); f1, f2 = fineof(b) if fine else (e[..., :0], e[..., :0]); A = run(P['p2'], act(run(P['p1'], jnp.concatenate([e, f1], -1)))); H = run(P['n2'], act(run(P['n1'], jnp.concatenate([e, f2], -1)))); y, n = pulsed(much * A, much * H.reshape(*H.shape[:2], 4, NB), b['g'], b['T'], b['m'], b['v'], noise); return y + n
# ---- distances
WIN = (128, 256, 512, 1024, 2048); RMS = 10 ** (-24.5 / 20)
def spectra(x):
    o = []
    for n in WIN:
        w = jnp.asarray(.5 - .5 * np.cos(2 * np.pi * np.arange(n) / n), jnp.float32); f = np.arange(n // 2 + 1) * FS / n; c = np.where((f > 60) & (f < 7300), 1 / (700 + f), 0); c = jnp.asarray(c / c.sum(), jnp.float32); s = float(RMS * np.sqrt((np.arange(n) * 0 + .375).sum())); S = jnp.fft.rfft(frames(x, n, n // 4) * w, axis=-1) / s; o.append((S, c))
    return o
def distance(a, b, cx=.5):
    """a, b of spectra(). Metrics that allow an energy distance: L2 of the ln sizes of a frame, L1 of the sizes, L2 of the complex values of a frame"""
    d = 0.
    for (A, c), (B, _) in zip(a, b):
        ma, mb = (jnp.sqrt(jnp.abs(Z) ** 2 + 1e-9) for Z in (A, B)); la, lb = (jnp.log(m + .004) for m in (ma, mb)); d += jnp.sqrt((c * (la - lb) ** 2).sum(-1) + 1e-6).mean() + (c * jnp.abs(ma - mb)).sum(-1).mean() + cx * jnp.sqrt((c * jnp.abs(A - B) ** 2).sum(-1) + 1e-6).mean()
    return d / len(WIN)
# ---- judges: three on spectra, three on the wave folded by a period
def conv(k, a, b, h, w): return dict(w=jax.random.normal(k, (h, w, a, b)) / np.sqrt(h * w * a), b=jnp.zeros(b))
def cv(p, x, s): return jax.lax.conv_general_dilated(x, p['w'], s, 'SAME', dimension_numbers=('NHWC', 'HWIO', 'NHWC')) + p['b']
JW, JP = (1024, 512, 256), (2, 3, 5)
def judges(key):
    k = iter(jax.random.split(key, 60)); S = [[conv(next(k), 1, 16, 3, 9), conv(next(k), 16, 32, 3, 5), conv(next(k), 32, 48, 3, 5), conv(next(k), 48, 48, 3, 3), conv(next(k), 48, 1, 3, 3)] for _ in JW]; Q = [[conv(next(k), 1, 16, 5, 1), conv(next(k), 16, 32, 5, 1), conv(next(k), 32, 64, 5, 1), conv(next(k), 64, 64, 5, 1), conv(next(k), 64, 1, 3, 1)] for _ in JP]; return dict(S=S, Q=Q)
def judge(D, x):
    """scores and inner layers"""
    o, L = [], []
    for n, P in zip(JW, D['S']):
        w = jnp.asarray(.5 - .5 * np.cos(2 * np.pi * np.arange(n) / n), jnp.float32); S = jnp.fft.rfft(frames(x, n, n // 4) * w, axis=-1)[..., :int(n * 7300 / FS)] / (RMS * np.sqrt(.375 * n)); h = (jnp.log(jnp.sqrt(jnp.abs(S) ** 2 + 1e-9) + .004) / 2)[..., None]
        for j, p in enumerate(P[:-1]): h = act(cv(p, h, ((1, 2), (1, 2), (2, 2), (1, 2))[j])); L.append(h)
        o.append(cv(P[-1], h, (1, 1)))
    for r, P in zip(JP, D['Q']):
        N = x.shape[1] // r * r; h = (x[:, :N] / RMS).reshape(x.shape[0], N // r, r, 1)
        for j, p in enumerate(P[:-1]): h = act(cv(p, h, (3, 1))); L.append(h)
        o.append(cv(P[-1], h, (1, 1)))
    return o, L
