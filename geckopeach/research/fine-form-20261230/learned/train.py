"""Trains pulsenet.py.   python3 train.py <folder of data.py> <out.npz> <minutes> [seed] [start.npz]
Goal: (1) an energy distance between two made sources and the real one with the same conditions: 2 d(real, made 1) - d(made 1, made 2). It is least when the made ones have the right spread, not when they are the mean. d: spectra of five lengths, and the waveform itself in pieces under 1 kHz and under 3.6 kHz. (2) from a third of the time on: a judge network that sees windows of 128 ms with the conditions."""
import glob, os, pickle, sys, time; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=true intra_op_parallelism_threads=2'); H0 = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H0)
import numpy as np, jax, jax.numpy as jnp, pulsenet as G; from functools import partial
folder, out, minutes = sys.argv[1], sys.argv[2], float(sys.argv[3]); seed = int(sys.argv[4]) if len(sys.argv) > 4 else 0; rng = np.random.default_rng(seed); B, K, N = 16, 40, 1024; WG, WJ = 1., float(os.environ.get('JUDGE', 1.)); LRG, LRJ = 1e-3, 3e-4
D = [d for f in sorted(glob.glob(folder + '/*.pkl')) if not os.path.basename(f).startswith('t-') for d in pickle.load(open(f, 'rb'))]; WHO = sorted({d['who'] for d in D})
# four numbers of a person: noise under 0.8 kHz and at 1.5 to 2.5 kHz, change of the period, all in the loud voice; quiet part of the recording
def person(L):
    c = lambda k: np.concatenate([d['num'][k] for d in L]); m = c('loud') > -8; p = c('period')[m]; return [np.median(c('noise')[m, 0]), np.median(c('noise')[m, 2]), np.log(1.48 * np.nanmedian(np.abs(p)) + .05), np.median([d['quiet'] for d in L])]
P = {w: person([d for d in D if d['who'] == w]) for w in WHO}; Q = np.array(list(P.values())); PM, PS = Q.mean(0), Q.std(0) + 1e-3; P = {w: ((np.array(v) - PM) / PS).clip(-2.5, 2.5) for w, v in P.items()}; hz = {w: 2 ** np.median(np.concatenate([d['c'][:, 8] for d in D if d['who'] == w])) * 150 for w in WHO}
print(len(D), 'sentences,', len(WHO), 'persons,', sum(v < 160 for v in hz.values()), 'low voices,', sum(len(d['t']) for d in D), 'pulses; mean and spread of the four numbers', PM.round(2), PS.round(2), flush=True)
RUN = []
for d in D:
    for r in np.unique(d['run']): i = np.flatnonzero(d['run'] == r); RUN.append((d, i[0], len(i), np.r_[d['c'], np.zeros((0, 11), np.float32)], P[d['who']]))
w = np.array([r[2] * (2. if hz[r[0]['who']] < 160 else 1.) for r in RUN], float); w /= w.sum(); PITCH = [r for r in RUN]
from scipy.signal import firwin; fir = lambda *a, **k: firwin(129, *a, fs=8000, **k); NOISE = np.stack([fir(1000), fir((1000, 2200), pass_zero=False), fir(2200, pass_zero=False)]); LP = [jnp.asarray(fir(3500), jnp.float32), jnp.asarray(fir(1000), jnp.float32)]
def batch():
    o = [[] for _ in range(9)]
    for q in rng.choice(len(RUN), B, p=w):
        d, a, m, C, p = RUN[q]; s = int(rng.integers(0, max(1, m - 10))); s = 0 if rng.random() < .15 else s; warm = min(s, 3); k = np.arange(a + s - warm, a + min(m, s - warm + K)); t0 = (d['line'][a + s] - .004) * 8000 if s == 0 else d['line'][a + s] * 8000; t = d['line'][k] * 8000 - np.floor(t0); T = np.gradient(t) if len(t) > 1 else np.array([60.]); i0 = int(np.floor(t0)); x = np.zeros(N); on = np.zeros(N); e = min(N, len(d['s']) - i0); x[:e] = d['s'][i0:i0 + e]; on[:e] = d['on'][i0:i0 + e]; smp = np.arange(N); on *= (smp > t[0]) & (smp < t[-1])
        c = np.c_[C[k], np.repeat(p[None], len(k), 0)]; n = len(k); pad = K - n; L_ = np.r_[(d['t'] - d['line'])[k] * 8000 / T, np.zeros(pad)]; ok = np.r_[(np.arange(n) >= warm) & (t > T) & (t < N - T - 2) & (on[t.astype(int).clip(0, N - 1)] > 0), np.zeros(pad)]; t = np.r_[t, t[-1] + 80. * np.arange(1, pad + 1)]; T = np.r_[T, np.full(pad, 80.)]; c = np.r_[c, np.repeat(c[-1:], pad, 0)]
        for l, v in zip(o, (x, on, c, t, T, np.searchsorted(t, smp, 'right') - 1, np.zeros(1), L_, ok)): l.append(v)
    e = rng.standard_normal((2, B, G.NB, N)); F = np.fft.rfft(e, 1280); F = F * np.fft.rfft(NOISE, 1280)[None, None]; e = np.fft.irfft(F, 1280)[..., :N]; f = lambda v: np.asarray(v, np.float32); return dict(x=f(o[0]), on=f(o[1]), c=f(o[2]), t=f(o[3]), T=f(o[4]), late=f(o[7]), ok=f(o[8]), j=np.asarray(o[5], np.int32), e=f(e), z=f(rng.standard_normal((2, B, K, G.NZ))))
conv = lambda x, h: jax.lax.conv_general_dilated(x[:, None], h[None, None], (1,), 'SAME')[:, 0]
def frames(x, n, h): i = np.arange(n)[None] + h * np.arange((x.shape[1] - n) // h + 1)[:, None]; return x[:, i]
def feats(x):
    o = []; a = conv(x, LP[0]); b = conv(x, LP[1])
    for n in (64, 128, 256, 512, 1024): F = jnp.fft.rfft(frames(a, n, n // 4) * np.hanning(n).astype(np.float32)) [..., :int(n * 3500 / 8000)]; m = jnp.sqrt(F.real ** 2 + F.imag ** 2 + 1e-6) / (n * .375) ** .5; o.append((m, jnp.log(m + 2e-2)))
    return o, [(frames(b, 32, 16), 1.), (frames(b, 128, 32), 1.), (frames(a, 32, 16), .6), (frames(a, 96, 32), .6)]
def dist(p, q):
    s = 0.
    for (a, la), (b, lb) in zip(p[0], q[0]): n = a.shape[-1]; s += jnp.abs(a - b).mean((1, 2)) + .5 * jnp.sqrt(((la - lb) ** 2).mean(-1) + 1e-6).mean(1)
    for (a, k), (b, _) in zip(p[1], q[1]): s += k * jnp.sqrt(((a - b) ** 2).mean(-1) + 1e-6).mean(1)
    return s
# pulse against pulse: each pulse at its own closing, how much it differs from the one before it in five bands, the powers and the change of the period; three pulses together
BAND = np.array([(60, 400), (400, 800), (800, 1500), (1500, 2400), (2400, 3500)])
def pulses(x, q, late):
    u = jnp.arange(-32, 32) / 32; i = jnp.clip((q['t'] + late * q['T'])[..., None] + u * q['T'][..., None], 0, N - 2); k = jnp.floor(i).astype(int); f = i - k; g = lambda m: jnp.take_along_axis(x, m.reshape(len(x), -1), 1).reshape(m.shape); F = jnp.fft.rfft((g(k) * (1 - f) + g(k + 1) * f) * (.5 + .5 * jnp.cos(np.pi * u))); h = jnp.arange(33) / 2 * 8000 / q['T'][..., None]
    M = jax.nn.sigmoid((h[..., None, :] - BAND[:, :1]) / 40) * jax.nn.sigmoid((BAND[:, 1:] - h[..., None, :]) / 40); e = lambda F: ((F.real ** 2 + F.imag ** 2)[..., None, :] * M[:, 1:]).sum(-1) / 32; o = jnp.log(jnp.concatenate([e(F[:, 1:] - F[:, :-1]), e(F[:, 1:])], -1) + 3e-3) / 1.5; r = jnp.log(e(F[:, 1:] - F[:, :-1]) + 1e-3) - jnp.log(e(F[:, 1:]) + e(F[:, :-1]) + 2e-3); dl = jnp.arcsinh((late[:, 1:] - late[:, :-1]) / .005); o = jnp.concatenate([o, r, dl[..., None] * 1.5, late[:, 1:, None] * float(os.environ.get('LATE', 60))], -1); ok = q['ok'][:, 1:] * q['ok'][:, :-1]
    return jnp.concatenate([o[:, :-2], o[:, 1:-1], o[:, 2:]], -1), ok[:, :-2] * ok[:, 1:-1] * ok[:, 2:]
def pdist(a, b, ok): return (jnp.sqrt(((a - b) ** 2).mean(-1) + 1e-6) * ok).sum() / (ok.sum() + 1)
# the judge: waveform with the place in the period, and the spectrum with narrow lines
def dinit(rng):
    n = lambda *s: jnp.asarray(rng.normal(size=s) * (2 / np.prod(s[1:])) ** .5, jnp.float32); W = {}; ch = [4, 24, 48, 64, 96]
    for k in range(4): W[f'w{k}'] = n(ch[k + 1], ch[k], 9); W[f'wb{k}'] = jnp.zeros((ch[k + 1], 1))
    W['we'] = n(96, 96 + G.NC, 5); W['web'] = jnp.zeros((96, 1)); W['wo'] = n(1, 96, 1) * .1; ch = [1, 16, 32, 48]
    for k in range(3): W[f's{k}'] = n(ch[k + 1], ch[k], 5, 3); W[f'sb{k}'] = jnp.zeros((ch[k + 1], 1, 1))
    W['se'] = n(64, 48 * 9 + G.NC, 3); W['seb'] = jnp.zeros((64, 1)); W['so'] = n(1, 64, 1) * .1; return W
lr = lambda x: jnp.where(x > 0, x, .2 * x); C1 = lambda x, w, b, s: jax.lax.conv_general_dilated(x, w, (s,), 'SAME') + b
def judge(W, x, q):
    a = conv(x, LP[0]) * q['on']; k = jnp.clip(q['j'], 0, K - 1); ph = (jnp.arange(N)[None] - jnp.take_along_axis(q['t'], k, 1)) / jnp.take_along_axis(q['T'], k, 1); h = jnp.stack([a, q['on'], jnp.cos(2 * np.pi * ph), jnp.sin(2 * np.pi * ph)], 1)
    for i, s in enumerate((2, 2, 4, 4)): h = lr(C1(h, W[f'w{i}'], W[f'wb{i}'], s))
    c = jnp.take_along_axis(q['c'], k[:, 32::64, None], 1).swapaxes(1, 2); h = lr(C1(jnp.concatenate([h, c], 1), W['we'], W['web'], 1)); o = C1(h, W['wo'], 0., 1)[:, 0]
    F = jnp.fft.rfft(frames(jnp.pad(a, ((0, 0), (160, 160))), 320, 64) * np.hanning(320).astype(np.float32), 512)[..., 1:225]; g = jnp.log(jnp.sqrt(F.real ** 2 + F.imag ** 2 + 1e-6) / 11 + 2e-2)[:, None]; g = g.swapaxes(2, 3) # B 1 224 frames
    for i, s in enumerate((3, 3, 3)): g = lr(jax.lax.conv_general_dilated(g, W[f's{i}'], (s, 1), 'SAME') + W[f'sb{i}'])
    n = g.shape[-1]; g = g.reshape(len(x), -1, n); c = jnp.take_along_axis(q['c'], k[:, (np.arange(n) * 64).clip(0, N - 1), None], 1).swapaxes(1, 2); return o, C1(lr(C1(jnp.concatenate([g, c], 1), W['se'], W['seb'], 1)), W['so'], 0., 1)[:, 0]
def make(W, q, v, more=False): o, d = G.sound(W, q['c'], q['z'][v], q['t'], q['T'], q['j'], q['e'][v], N, True); return (o * q['on'], d) if more else o * q['on']
def loss(W, V, q, wj):
    (a, da), (b, db) = make(W, q, 0, True), make(W, q, 1, True); px, pa, pb = pulses(q['x'] * q['on'], q, q['late']), pulses(a, q, da), pulses(b, q, db); ps = pdist(px[0], pa[0], px[1]) + pdist(px[0], pb[0], px[1]) - pdist(pa[0], pb[0], px[1]); fx, fa, fb = feats(q['x'] * q['on']), feats(a), feats(b); g = (dist(fx, fa) + dist(fx, fb) - dist(fa, fb)).mean(); f = sum(jax.nn.softplus(-o).mean() for o in judge(V, a, q)) if WJ else 0.; return WG * g + WP * ps + wj * f, (g, ps, f)
def dloss(V, W, q, reg):
    a = jax.lax.stop_gradient(make(W, q, 0)); x = q['x'] * q['on']; l = sum(jax.nn.softplus(-o).mean() for o in judge(V, x, q)) + sum(jax.nn.softplus(o).mean() for o in judge(V, a, q)); r = 0.
    return l
def r1(V, q, W): f = lambda x: sum(o.sum(1).mean() * 0 + o.mean(1).sum() for o in judge(V, x, q)); g = jax.grad(f)(q['x'] * q['on']); a = jax.lax.stop_gradient(make(W, q, 0)); h = jax.grad(f)(a); return .5 * ((g ** 2).sum(1).mean() + (h ** 2).sum(1).mean())
def adam(p, g, s, lr, b1=.5, b2=.99):
    m, v, t = s; t = t + 1; m = jax.tree.map(lambda a, b: b1 * a + (1 - b1) * b, m, g); v = jax.tree.map(lambda a, b: b2 * a + (1 - b2) * b * b, v, g); return jax.tree.map(lambda p, m, v: p - lr * (m / (1 - b1 ** t)) / (jnp.sqrt(v / (1 - b2 ** t)) + 1e-8), p, m, v), (m, v, t)
clip = lambda g, c: jax.tree.map(lambda v: v * jnp.minimum(1., c / (jnp.sqrt(sum((q ** 2).sum() for q in jax.tree.leaves(g))) + 1e-9)), g)
@jax.jit
def gstep(W, V, s, q, wj, lr): (l, a), g = jax.value_and_grad(loss, has_aux=True)(W, V, q, wj); W, s = adam(W, clip(g, 5.), s, lr); return W, s, a
@jax.jit
def dstep(V, W, s, q, lr): l, g = jax.value_and_grad(dloss)(V, W, q, 0.); V, s = adam(V, clip(g, 10.), s, lr); return V, s, l
@jax.jit
def rstep(V, W, s, q, lr): l, g = jax.value_and_grad(lambda V: 8 * GAMMA * r1(V, q, W))(V); V, s = adam(V, clip(g, 10.), s, lr); return V, s, l
WP = float(os.environ.get('PULSES', 1)); GAMMA = float(os.environ.get('GAMMA', .02))
if len(sys.argv) > 5: z = np.load(sys.argv[5]); W = {k: jnp.asarray(z[k]) for k in z.files if not k.startswith('_')}; print('goes on from', sys.argv[5])
else: # the start: the main forms of real pulses
    A = []; m = G.M; U = np.arange(-m, m) / m
    for q in rng.choice(len(RUN), 1500, p=w): d, a, n, _, _ = RUN[q]; t = d['line'][a:a + n]; k = int(rng.integers(1, n - 1)); A.append(np.interp((d['t'][a + k] + U * (t[k + 1] - t[k - 1]) / 2) * 8000, np.arange(len(d['s'])), d['s']) * G.HANN)
    A = np.array(A); mean = A.mean(0); u, s_, v = np.linalg.svd(A - mean, full_matrices=False); C = np.r_[mean[None] / 3, v[:G.J - 1] * (s_[:G.J - 1, None] / len(A) ** .5)] / np.maximum(G.HANN, .02); W = G.init(rng, C)
V = dinit(rng); V = {k: jnp.asarray(v) for k, v in np.load(sys.argv[6]).items()} if len(sys.argv) > 6 else V; zero = lambda p: (jax.tree.map(jnp.zeros_like, p), jax.tree.map(jnp.zeros_like, p), 0); sg, sd = zero(W), zero(V); E = jax.tree.map(lambda v: v, W); t0 = time.time(); n = 0; log = []; seen = False
while True:
    t = (time.time() - t0) / 60 / minutes
    if t >= 1: break
    f = min(1., n / 200) * (1. if t < .6 else max(.03, (1 - t) / .4)); on = WJ > 0 and (t > (.02 if len(sys.argv) > 5 else .33)); q = batch()
    if on and not seen: np.savez(out[:-4] + '-first.npz', **{k: np.asarray(v) for k, v in E.items()}, _pm=PM, _ps=PS); seen = True # the energy distance alone
    if on: V, sd, dl = dstep(V, W, sd, q, LRJ * max(f, .3)); 
    if on and n % 8 == 0: V, sd, _ = rstep(V, W, sd, batch(), LRJ * max(f, .3))
    ramp = 0. if not on else WJ * min(1., (t - (.02 if len(sys.argv) > 5 else .33)) / .05) * .3
    W, sg, a = gstep(W, V, sg, q, ramp, LRG * f); E = jax.tree.map(lambda e, v: .998 * e + .002 * v, E, W) if n > 500 else W; log.append([float(v) for v in a] + [float(dl) if on else 0]); n += 1
    if n % 500 == 0: print(n, 'steps, %.1f min' % ((time.time() - t0) / 60), 'energy distance %.4f, of the pulses %.4f, judge against us %.3f, judge %.3f' % tuple(np.mean(log[-500:], 0)), flush=True)
    if n % 2000 == 0: np.savez(out, **{k: np.asarray(v) for k, v in E.items()}, _pm=PM, _ps=PS)
np.savez(out, **{k: np.asarray(v) for k, v in E.items()}, _pm=PM, _ps=PS); pickle.dump(P, open(out[:-4] + '-persons.pkl', 'wb')); np.savez(out[:-4] + '-judge.npz', **{k: np.asarray(v) for k, v in V.items()}); print('end', n, 'steps')
