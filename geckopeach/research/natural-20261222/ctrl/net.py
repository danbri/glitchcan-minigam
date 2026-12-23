"""The controller network and its data batches (crops of many sentences, one after the other in one signal), and the loss on crops."""
import os, sys
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts')
import numpy as np, jax, jax.numpy as jnp, model as M, synth as S
from cdata import FV, PHONES, OUT, NM, bounds
jax.config.update('jax_compilation_cache_dir', '/home/user/wt-diff-dl/ctrl/jaxcache'); jax.config.update('jax_persistent_cache_min_compile_time_secs', 2)
MG = 12  # margin of the crops, in 10 ms steps, for the filters of the network
NF = FV.shape[1]; FVJ = jnp.asarray(FV)
PSD = None
def init(rng, h=192, emb=16, nflt=23, out=22, planner=True, scale=.02):
    W = lambda i, o, g=1.: jnp.asarray(rng.normal(size=(i, o)) * g / i ** .5, jnp.float32); d = 5 * emb + nflt + (22 if planner else 0)
    return dict(f=W(NF, emb, 1.5), e=jnp.zeros((len(PHONES), emb)), a=W(d, h, 1.2), ab=jnp.zeros(h), c=W(3 * h, h, 1.), cb=jnp.zeros(h), b=W(h, h, 1.2), bb=jnp.zeros(h), o=W(h, out, scale), ob=jnp.zeros(out), gain=jnp.ones(out))
def hann(n): w = np.hanning(n + 2)[1:-1]; return w / w.sum()
def smooth(y, n):  # (B, K, C) with a Hann window of n steps, same length
    w = hann(n); p = n // 2; z = jnp.pad(y, ((0, 0), (p, p), (0, 0)), 'edge'); return sum(w[i] * z[:, i:i + y.shape[1]] for i in range(n))
def net(w, idx, flt, pr, key=None, drop=0., pdrop=0., sm=(7, 3), resid=True):
    """idx (B, K, 5), flt (B, K, m), pr (B, K, 22) planner in raw units -> raw outputs (B, K, out)."""
    B, K = idx.shape[:2]; nk = iter(jax.random.split(key, 6)) if key is not None else None
    dr = lambda x, p: x if key is None or not p else x * jax.random.bernoulli(next(nk), 1 - p, x.shape) / (1 - p)
    ph = (FVJ @ w['f'] + w['e'])[idx].reshape(B, K, -1); x = [ph, flt]
    if w['a'].shape[0] > ph.shape[-1] + flt.shape[-1]: x.append(pr * .4)
    x = jnp.concatenate(x, -1)
    if key is not None and drop: x = x * jax.random.bernoulli(next(nk), 1 - drop * .5, (B, 1, x.shape[-1])) / (1 - drop * .5)
    h = dr(jnp.tanh(x @ w['a'] + w['ab']), drop); hp = jnp.pad(h, ((0, 0), (4, 4), (0, 0)), 'edge'); h = h + dr(jnp.tanh(jnp.concatenate([hp[:, :K], h, hp[:, 8:]], -1) @ w['c'] + w['cb']), drop)
    h = h + dr(jnp.tanh(h @ w['b'] + w['bb']), drop); y = h @ w['o'] * 3 + w['ob']
    if y.shape[-1] not in (22, 29): return smooth(y, 3)
    z = y[..., 22:]; y = y[..., :22]
    if resid: y = y + pr * w['gain']
    y = [smooth(y[..., :NM], sm[0]), smooth(y[..., NM:], sm[1])]; return jnp.concatenate(y + ([smooth(z[..., :5], sm[1]), smooth(z[..., 5:], sm[0])] if z.shape[-1] else []), -1)
def widen(w, rng):
    """22 -> 29 outputs: 5 more bands of glottal noise and 2 more shape modes of the tube, with no effect at the start."""
    return {**w, 'o': jnp.concatenate([w['o'], jnp.asarray(rng.normal(size=(w['o'].shape[0], 7)) * .002, jnp.float32)], 1), 'ob': jnp.concatenate([w['ob'], jnp.asarray([-6.] * 5 + [0.] * 2, jnp.float32)])}
NBH = jnp.asarray(np.maximum(0, 1 - np.abs(S._x[None] * 5 - .5 - np.arange(5)[:, None])), jnp.float32)  # 5 triangles on the mel axis, 0 to 8 kHz
def shape6(c, x, m):
    """M.shape_a with cosine modes 5 and 6 (m: (T, 2), each +- 0.5 cm)."""
    u0 = jnp.asarray(c.u, jnp.float32)[None]; L = c.LARYNX; nd = np.where(c.u < L['len'], L['d0'] + c.u / L['len'] * (L['d1'] - L['d0']), np.where(c.u < L['len'] + L['ramp'], L['d1'] + (c.u - L['len']) / L['ramp'] * (1.7 - L['d1']), 1.7))
    um = np.clip((c.u - .08) / (.99 - .08), 0, 1); tap = np.minimum(1, np.minimum(4 * um, 6 * (1 - um))) * ((c.u > .08) & (c.u < .99)); B = np.stack([np.cos((k + 1) * np.pi * um) * tap for k in range(6)], 1); q = jnp.concatenate([jnp.stack([x['q%d' % k] for k in range(4)], 1), m], 1); d = jnp.maximum(.08, jnp.asarray(nd, jnp.float32)[None] + q @ jnp.asarray(B.T, jnp.float32))
    bump = lambda p, w: .5 + .5 * jnp.cos(np.pi * jnp.clip((u0 - p[:, None]) / w, -1, 1)); d = d * jnp.maximum(0, 1 - x['bodyDeg'][:, None] * bump(x['bodyPlace'], .11)); d = d * jnp.maximum(0, 1 - x['tipDeg'][:, None] * bump(x['tipPlace'], .06))
    e = jnp.asarray((np.arange(c.n) + 1) / c.n, jnp.float32)[None]; cov = jnp.clip((e - (1 - x['lipLen'][:, None])) * c.n, 0, 1); d = d * (1 - cov) + jnp.minimum(d, jnp.maximum(0, x['lipAp'])[:, None]) * cov; return d * d
class Batch:
    """B crops of K steps (10 ms) -> one signal of T = 2 B K frames of 5 ms."""
    def __init__(s, D, ids, B, K, rng, xkey='x'): s.D, s.ids, s.B, s.K, s.rng, s.N, s.p, s.xk = D, ids, B, K, rng, int(B * K * 2.6), [], xkey
    def crop(s, i, k0):
        d, K = s.D[i], s.K; n = len(d['idx']); j = np.clip(np.arange(k0 - MG, k0 + K + MG), 0, n - 1); a = k0 * 160; x = np.zeros(K * 160, np.float32); q = d[s.xk][max(a, 0):a + K * 160]; x[:len(q)] = q
        g = d['gci'] - k0 * .01; g = g[(g > .001) & (g < K * .01 - .001)]; return d['idx'][j], d['flt'][j], d['pr'][j], x, g, (np.arange(K) + k0 < n - 2).astype(np.float32)
    def make(s, cr):
        g = np.concatenate([c[4] + b * s.K * .01 for b, c in enumerate(cr)]); assert len(g) < s.N, len(g); g = np.append(g, g[-1] + .008 * np.arange(1, s.N - len(g) + 1))
        return dict(idx=np.stack([c[0] for c in cr]), flt=np.stack([c[1] for c in cr]), pr=np.stack([c[2] for c in cr]), x=np.concatenate([c[3] for c in cr]), gci=g.astype(np.float32), ok=np.concatenate([c[5] for c in cr]))
    def next(s):
        c = []
        for _ in range(s.B):
            if not s.p: s.p = list(s.rng.permutation(s.ids))
            i = s.p.pop(); n = len(s.D[i]['idx']) - 2; c.append(s.crop(i, int(s.rng.integers(-3, max(-2, n - s.K + 4)))))
        return s.make(c)
    def all(s):
        """Fixed batches that cover all sentences once (for the held-out loss)."""
        c = [s.crop(i, k) for i in s.ids for k in range(0, max(1, len(s.D[i]['idx']) - 2 - s.K // 3), s.K)]; c += [c[0]] * (-len(c) % s.B); return [s.make(c[j:j + s.B]) for j in range(0, len(c), s.B)]
def masks(B, K):
    """For each resolution: 1 for frames whose window does not touch a join of two crops."""
    o = []; L = K * 160
    for n, m, h in S.RES: t = (np.arange(B * L // h) * h) % L; o.append((np.minimum(t, L - t) >= n / 2 + 160).astype(np.float32))
    return o
def melfloor(x, B, db=60.):
    """Floor for each crop: db under the strongest band of the crop (with a lower limit), as an array for each resolution."""
    o = []
    for z, (n, m, h) in zip(S.logmels(x, floor=1e-9), S.RES): p = z.reshape(B, -1).max(1); f = 10 ** ((jnp.maximum(p, p.max() - 12) - db) / 10); o.append(jnp.repeat(f, z.shape[0] // B)[:, None])
    return o
def lms(x, fl):
    o = []
    for (n, m, h), W, f in zip(S.RES, S.BANK, fl):
        w = jnp.asarray(np.hanning(n + 1)[:-1], jnp.float32); yp = jnp.pad(x, (n // 2, n)); T = x.shape[0] // h; i = np.arange(T)[:, None] * h + np.arange(n)[None]; o.append(10 * jnp.log10(jnp.abs(jnp.fft.rfft(yp[i] * w, n)) ** 2 / (n * .375) @ W.T + f))
    return o
def specloss(y, x, fl, mk, ok, K):
    l = []
    for u, v, m, (n, _, h) in zip(lms(y, fl), lms(x, fl), mk, S.RES):
        w = m * jnp.repeat(ok, 160 // h); l.append(jnp.sum(jnp.mean(jnp.sqrt((u - v) ** 2 + 1), 1) * w) / jnp.sum(w))
    return jnp.stack(l)
def specloss_(mx, my, mk, ok, K):
    l = []
    for u, v, m, (n, _, h) in zip(my, mx, mk, S.RES): w = m * jnp.repeat(ok, 160 // h); l.append(jnp.sum(jnp.mean(jnp.sqrt((u - v) ** 2 + 1), 1) * w) / jnp.sum(w))
    return jnp.stack(l)
def params(raw, g):
    """raw (K, 22) -> the parameters of synth.py (space a)."""
    r = jnp.concatenate([raw, raw[-1:], raw[-1:]]); return dict(g=g, t={k: dict(s1=r[:, j]) for j, k in enumerate(OUT[:20])})
def engine(c, raw, g, gci, key):
    """raw (K, 22) at 100 Hz -> 16 kHz signal of 160 K samples and the decoded tracks."""
    K = raw.shape[0]; P = params(raw, g); t = gci * 100; i = jnp.clip(t.astype(int), 0, K - 2); f = jnp.clip(t - i, 0, 1); at = lambda j: raw[i, j] * (1 - f) + raw[i + 1, j] * f; P['p'] = dict(Rd=at(20), logA=at(21), dt=jnp.zeros_like(gci)); y, X, G = S.synth(c, 'a', P, gci, 2 * K, key); return y, X
def smoothcost(X, B, K, sm=.15):
    s = 0.; e = jnp.asarray((np.arange(B * K - 1) % K != K - 1).astype(np.float32)); e2 = e[1:] * e[:-1]
    for k in OUT[:20]:
        vm = 250. if k in ('asp', 'hf', 'fr', 'fout') else S.VMAX[k]; v = X[k][:B * K]; dv = (v[1:] - v[:-1]) / .01 / vm; o = jnp.maximum(jnp.abs(dv) - 1, 0); s = s + jnp.sum(o * o * e) / e.sum() * 3 + jnp.sum((dv[1:] - dv[:-1]) ** 2 * e2) / e2.sum() * sm
    if 'nz' in X:
        for v, vm in ((X['nz'], 250.), (X['m56'], 15.)): dv = (v[1:B * K] - v[:B * K - 1]) / .01 / vm; s = s + sm * jnp.sum(jnp.sum((dv[1:] - dv[:-1]) ** 2, 1) * e2) / e2.sum()
    return s
_NZ = jnp.asarray(np.random.default_rng(5).uniform(-1, 1, 1 << 21), jnp.float32)
MQ = lambda n: jnp.asarray(np.stack([np.cos(np.pi * k * S._x) for k in range(n)]), jnp.float32)
HARM = jnp.asarray(np.concatenate([np.stack([np.cos(2 * np.pi * k * np.arange(257) / 256) for k in range(1, 25)]), np.stack([np.sin(2 * np.pi * k * np.arange(257) / 256) for k in range(1, 25)])]) / np.sqrt(np.r_[1:25, 1:25])[:, None], jnp.float32)
def extras(rng, g):
    """More constants of the voice: a finer equaliser (24 terms), the spectra of the breath, of the hiss and of the floor (8 terms each), and a pulse shape that is LF plus 1 + 4 stored shapes whose weights follow Rd, level and pitch."""
    n = lambda *s: jnp.asarray(rng.normal(size=s) * .02, jnp.float32); return {**g, 'eq2': jnp.zeros(18), 'ea': jnp.zeros(8), 'ef': jnp.zeros(8), 'el': jnp.zeros(8), 'w0': jnp.zeros(48), 'wb': n(4, 48), 'ws': n(9, 4)}
def fast(c, raw, g, gci, key, half=True):
    """engine() for the training: the tract responses at 100 Hz (half), linear between them, and noise from a table. Faster; the same sound but for the noise samples. Also the constants of extras()."""
    K = raw.shape[0]; T = 2 * K; L = T * M.HOP; x = 'w0' in g; P = params(raw, {k: g[k] for k in ('rp', 'length', 'bar', 'floor', 'eq')}); t = gci * 100; i = jnp.clip(t.astype(int), 0, K - 2); f = jnp.clip(t - i, 0, 1); at = lambda j: raw[i, j] * (1 - f) + raw[i + 1, j] * f
    X, G = S.decode(c, 'a', P, T); fr = {k: S.at_frames(X[k], T) for k in X}; fk = {k: v[:K] for k, v in X.items()} if half else fr; logA = at(21); wide = raw.shape[1] == 29; r2 = jnp.concatenate([raw, raw[-1:], raw[-1:]])
    if wide: X['nz'], X['m56'] = jnp.clip(r2[:, 22:27], -9, 2), .5 * jnp.tanh(r2[:, 27:29])
    A = (shape6(c, fk, X['m56'][:K] if half else S.at_frames(X['m56'], T)) if wide else M.shape_a(c, fk)) + 2.5e-5; rRd = at(20)
    v, flow = M.pulses(gci, jnp.zeros_like(gci), .3 + 2.4 * jax.nn.sigmoid(rRd), jnp.clip(logA, -12, 3), G['rp'], L); off = jax.random.randint(key, (4,), 0, _NZ.shape[0] - L); n1, n2, n3 = (jax.lax.dynamic_slice(_NZ, (off[j],), (L,)) for j in range(3))
    if x:
        ts = jnp.arange(L) / M.FS; q = jnp.clip(jnp.searchsorted(gci, ts, side='right') - 1, 0, gci.shape[0] - 2); ph = jnp.clip((ts - gci[q]) / (gci[q + 1] - gci[q]), 0, .9999) * 256; j0 = ph.astype(int); u = ph - j0
        lp = jnp.log(jnp.maximum(jnp.diff(gci, append=gci[-1] + .008), .002) / .008); a1, a2, a3 = rRd, jnp.clip(logA, -6, 1) + 2.5, 3 * jnp.clip(lp, -1, 1); st = jnp.stack([a1, a2, a3, a1 * a1, a2 * a2, a3 * a3, a1 * a2, a1 * a3, a2 * a3], 1)
        W = jnp.concatenate([jnp.ones((len(gci), 1)), st @ g['ws']], 1); tab = jnp.concatenate([g['w0'][None], g['wb']]) @ HARM; amp = jnp.exp(jnp.clip(logA, -12, 3))[:, None] * W; w = amp[q] * (1 - ph / 256)[:, None] + amp[q + 1] * (ph / 256)[:, None]; v = v + jnp.sum(w * (tab[:, j0] * (1 - u) + tab[:, j0 + 1] * u).T, 1)
    ex = lambda k: jnp.exp(jnp.clip(g[k] @ MQ(8), -3, 3)) if x else 1.
    lv = jax.lax.stop_gradient(jnp.interp(jnp.arange(L) / M.FS, gci, jnp.clip(jnp.exp(logA) * 5, 0, 1))); gate = 1 - lv + lv * (.3 + .7 * flow); j = jnp.arange(M.NOISE0, c.n); w = jax.nn.softmax(-.5 * ((j[None] - fk['place'][:, None]) / .7) ** 2, axis=1)
    H, Hn = M.tract(c, A, fk['velum'], fk['lat'], None, G['length'] * jnp.ones(len(A)), w)
    if half: up = lambda h: jnp.stack([h, .5 * (h + jnp.concatenate([h[1:], h[-1:]]))], 1).reshape(T, -1); H, Hn = up(H), up(Hn)
    V, N1, N2 = M.spec(v, T), M.spec(n1 * gate, T), M.spec(n2 * gate, T); asp = (c.aspH * N1 * jnp.exp(fr['asp'])[:, None] + c.hfH * N2 * jnp.exp(fr['hf'])[:, None]) * ex('ea'); asp = asp + N1 * (jnp.exp(S.at_frames(X['nz'], T)) @ NBH) * .5 if wide else asp; Nf = M.spec(n3 * (1 - .25 * lv * (1 - flow)), T) * M.fric_colour(c, fr['fc'], fr['pk'], fr['db']) * ex('ef')
    Y = H * (V + asp) * c.ACOUSTIC['outGain'] * .33 + Hn * Nf * (jnp.exp(fr['fr'])[:, None] * .33 * c.ACOUSTIC['outGain'] * .5) + Nf * jnp.exp(fr['fout'])[:, None] + V * c.bar * jnp.exp(G['bar']); E = g['eq'] @ S.EQB + (g['eq2'] @ MQ(25)[7:] if x else 0.)
    Y = Y * .6 * jnp.exp(jnp.clip(E, -3, 3)) + M.spec(jax.lax.dynamic_slice(_NZ, (off[3],), (L,)), T) * c.floorH * jnp.exp(G['floor']) * ex('el'); return M.ola(Y), X
def engine_any(c, raw, g, gci, key): return fast(c, raw, g, gci, key, False) if 'w0' in g or raw.shape[1] == 29 else engine(c, raw, g, gci, key)
