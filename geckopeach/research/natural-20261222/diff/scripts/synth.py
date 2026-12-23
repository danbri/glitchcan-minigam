"""Parameters -> sound, for the four spaces of the experiment, and the loss.
  a: the articulators of src/articulators.js (4 shape modes, lips, tip, body, velum) and the lateral port, as free tracks
  b: a free diameter at 32 places from glottis to lips (velum and lateral port as in a)
  c: b, plus: glottal opening with a trachea behind it, two piriform sinuses with fitted lengths, two sinuses on the nose, a tract length that moves
  d: c, plus a free smooth filter (16 cosines on a mel axis) and 20 free noise bands: an upper limit, not physical
All spaces have the same source: per period Rd, level and closure instant; breath noise (two bands) at the glottis; noise at a constriction and
outside the lips with a level, a place and a colour that move; one tract length and one 6-term equaliser (microphone) per sentence.
Every value is lo + (hi - lo) sigmoid(raw). raw is a sum of tracks at 10, 40 and 160 ms (coarse and fine steps together)."""
import numpy as np, jax, jax.numpy as jnp
import model as M

ART = dict(q0=(-1.6, 1.6, 0), q1=(-1, 1, 0), q2=(-1, 1, 0), q3=(-1, 1, 0), lipAp=(0, 3.2, 1.4), lipLen=(.02, .17, .06), tipPlace=(.76, .97, .87), tipDeg=(0, 1.12, .06),
           bodyPlace=(.48, .8, .63), bodyDeg=(0, 1.12, .06))
# velum: port area; lat: port area; gains are ln
COM = dict(velum=(0, 1.3, .1), lat=(0, .7, .02), asp=(-9, 1, -5), hf=(-9, 0, -5), fr=(-9, 2, -6), fout=(-9, 2, -7), place=(22.5, 42., 37.), fc=(800, 12000, 5000), pk=(900, 7800, 4000), db=(-10, 20, 3))
EXT = dict(go=(-9, 1.5, -4), lam=(-.09, .09, 0))
# speed limits per second. Articulators: the fastest movement of the engine (OMEGA x range / e); diameters: 30 cm/s
VMAX = dict(q0=35, q1=22, q2=22, q3=22, lipAp=35, lipLen=2, tipPlace=5, tipDeg=32, bodyPlace=5, bodyDeg=22, velum=12, lat=12, place=700, fc=4e5, pk=3e5, db=900, lam=2)
NS = 32
GL = dict(rp=(.2, 1.3, .45), length=(.88, 1.24, 1.0), bar=(-3, 3, 0), floor=(-7, 1, -1))
GLC = dict(p1=(1.5, 2.6, 2.1), p2=(1.0, 2.2, 1.6), a1=(.02, .8, .3), a2=(.02, .8, .3), Ag=(.05, .3, .12), Lt=(9, 14, 11.5), s1f=(300, 900, 550), s2f=(1000, 2600, 1700), s1a=(-7, 0, -3), s2a=(-7, 0, -3))
SCALES = (1, 4, 16)


def inv(v, lo, hi):
    p = np.clip((np.asarray(v, np.float32) - lo) / (hi - lo), 1e-3, 1 - 1e-3)
    return np.log(p / (1 - p)).astype(np.float32)


def at(x, t):
    """Targets x['ph'] at the times x['m'] + shift (at most 40 % of the distance to the next one), cosine between them, at the times t (s)."""
    m = jax.lax.stop_gradient(x['m']); g = jnp.minimum(jnp.diff(m, prepend=m[0] - .1), jnp.diff(m, append=m[-1] + .1)); m = m + .4 * g * jnp.tanh(x['sh'])
    j = jnp.clip(jnp.searchsorted(jax.lax.stop_gradient(m), t) - 1, 0, m.shape[0] - 2)
    u = .5 - .5 * jnp.cos(np.pi * jnp.clip((t - m[j]) / (m[j + 1] - m[j]), 0, 1))
    return x['ph'][j] * (1 - u) + x['ph'][j + 1] * u


def pulse(p, gci):
    """Values per pulse; Rd and logA can be targets (one or more for each phone)."""
    return {k: at(v, gci) if isinstance(v, dict) else v for k, v in p.items()}


def up(x, K):
    """Tracks at several rates -> one track of K knots at 10 ms, or targets (at)."""
    if 'ph' in x: return at(x, jnp.arange(K) * .01)
    y = 0.
    for s, v in x.items():
        s = int(s[1:])
        if s == 1:
            y = y + v[:K]; continue
        t = jnp.arange(K) / s; i = t.astype(int); f = t - i
        f = f.reshape((-1,) + (1,) * (v.ndim - 1))
        y = y + v[i] * (1 - f) + v[i + 1] * f
    return y


def track(raw, K):
    raw = np.asarray(raw, np.float32)
    return {'s%d' % s: (raw if s == 1 else np.zeros((K // s + 2,) + raw.shape[1:], np.float32)) for s in SCALES}


def sig(r, b):
    return b[0] + (b[1] - b[0]) * jax.nn.sigmoid(r)


def limits_b(c):
    """Diameter limits per place (cm): larynx tube, pharynx, mouth, lips. Areas are d^2 (as in the engine), so 0.02 cm is a closure."""
    u = np.linspace(.01, .99, NS)
    lo = np.where(u < .13, .3, np.where(u < .3, .35, .02))
    hi = np.where(u < .13, 1.2, np.where(u < .19, 2.0, np.where(u < .95, 3.4, 3.0)))
    return u, lo.astype(np.float32), hi.astype(np.float32)


def init(c, cond, T, gci, rng=None, art=None, diam=None, spread=0.):
    """Start values. art: dict of tracks (space a); diam: (K, NS) for b, c, d; spread: size of random steps (raw units)."""
    K = T // 2 + 2
    n = lambda *s: (spread * rng.normal(size=s)).astype(np.float32) if spread else np.zeros(s, np.float32)
    P = {'t': {}, 'g': {}, 'p': {}}
    for k, b in {**(ART if cond == 'a' else {}), **COM, **(EXT if cond in 'cd' else {})}.items():
        v = np.full(K, b[2]) if art is None or k not in art else np.interp(np.arange(K), np.arange(len(art[k])), art[k])
        P['t'][k] = track(inv(v, *b[:2]) + n(1) + 0 * n(K), K)
    if cond != 'a':
        u, lo, hi = limits_b(c)
        if diam is None:
            diam = np.tile(np.interp(u, c.u, np.sqrt(np.asarray(M.shape_a(c, {k: jnp.full((1,), b[2]) for k, b in ART.items()}))[0])), (K, 1))
        P['t']['d'] = track(inv(diam, lo, hi) + n(1, NS), K)
    for k, b in {**GL, **(GLC if cond in 'cd' else {})}.items():
        P['g'][k] = np.float32(inv(b[2], *b[:2]))
    P['g']['eq'] = np.zeros(6, np.float32)
    N = len(gci)
    P['p'] = dict(Rd=np.full(N, inv(1.0, .3, 2.7), np.float32), logA=np.full(N, -3., np.float32), dt=np.zeros(N, np.float32))
    if cond == 'd':
        P['t']['filt'] = track(np.zeros((K, 16)), K)
        P['t']['nb'] = track(np.full((K, 20), -4.), K)
    return P


MEL = lambda f: 2595 * np.log10(1 + f / 700)
_x = MEL(np.asarray(M.F)) / MEL(8000)
EQB = jnp.asarray(np.stack([np.cos(np.pi * k * _x) for k in range(1, 7)]), jnp.float32)
FIB = jnp.asarray(np.stack([np.cos(np.pi * k * _x) for k in range(16)]), jnp.float32)
NBB = jnp.asarray(np.maximum(0, 1 - np.abs(_x[None] * 19 - np.arange(20)[:, None])), jnp.float32)


def at_frames(x, T):
    """10 ms knots -> 5 ms frames."""
    t = jnp.arange(T) / 2; i = t.astype(int); f = t - i
    f = f.reshape((-1,) + (1,) * (x.ndim - 1))
    return x[i] * (1 - f) + x[i + 1] * f


def at_samples(x, L):
    t = jnp.arange(L) / 480; i = t.astype(int); f = t - i
    return x[i] * (1 - f) + x[i + 1] * f


def decode(c, cond, P, T):
    K = T // 2 + 2
    bs = {**ART, **COM, **EXT}
    X = {k: sig(up(v, K), bs[k]) for k, v in P['t'].items() if k in bs}
    if cond != 'a':
        u, lo, hi = limits_b(c)
        X['d'] = lo + (hi - lo) * jax.nn.sigmoid(up(P['t']['d'], K))
    for k in ('filt', 'nb'):
        if k in P['t']: X[k] = up(P['t'][k], K)
    G = {k: sig(v, {**GL, **GLC}[k]) for k, v in P['g'].items() if k != 'eq'}
    return X, G


def soft0(d):
    return .5 * (d + jnp.sqrt(d * d + 1e-4))


def areas(c, cond, X, T):
    fr = {k: at_frames(X[k], T) for k in X}
    if cond == 'a':
        return M.shape_a(c, fr) + 2.5e-5, fr
    u = np.linspace(.01, .99, NS)
    W = np.zeros((NS, c.n), np.float32)
    for j, x in enumerate(np.clip(c.u, .01, .99)):
        q = (x - .01) / .98 * (NS - 1); i = min(int(q), NS - 2); W[i, j] = 1 - (q - i); W[i + 1, j] = q - i
    d = fr['d'] @ jnp.asarray(W)
    return d * d, fr


def extras(c, X, fr, G):
    """Condition c: glottal opening in series with a lossy trachea; piriform sinuses; sinuses of the nose as two Helmholtz branches."""
    om = 2 * np.pi * M.F
    k = om / M.C
    # normalised impedances (rho c = 1, cm^2): glottis, area Ag: resistance (viscous and flow) and inertance (0.3 cm long); trachea 2.5 cm^2
    Ag = G['Ag']
    al = .006 + 1j * k
    g = -.6 * jnp.exp(-2 * al * G['Lt'])  # pressure-release, lossy lung end
    Zt = (1 + g) / (1 - g) / 2.5
    Zg = 1.3 * (.1 / Ag) + 1j * k * .3 / Ag * 1.2 + Zt
    yglot = (jnp.exp(fr['go']) * Ag / .12)[:, None] / Zg[None]
    def closed(L, a):
        q = jnp.exp(-2 * (.006 + 1j * k) * L)
        return a * (1 - q) / (1 + q)
    ys = (closed(G['p1'], G['a1']) + closed(G['p2'], G['a2']))[None]
    def helm(f0, a, Q=6.):
        x = M.F / f0
        return jnp.exp(a) * 1j * x / (1 - x * x + 1j * x / Q)
    return dict(yglot=yglot, yside=ys, ysinus=(helm(G['s1f'], G['s1a']) + helm(G['s2f'], G['s2a']))[None])


def synth(c, cond, P, gci, T, key):
    """Returns the 16 kHz signal (T * 80 samples) and the decoded tracks."""
    L = T * M.HOP
    X, G = decode(c, cond, P, T)
    A, fr = areas(c, cond, X, T)
    ext = extras(c, X, fr, G) if cond in 'cd' else None
    lam = G['length'] * jnp.ones(T) * (1 + (fr['lam'] if cond in 'cd' else 0))
    p = pulse(P['p'], gci)
    v, flow = M.pulses(gci, .0012 * jnp.tanh(p['dt']), .3 + 2.4 * jax.nn.sigmoid(p['Rd']), jnp.clip(p['logA'], -12, 3), G['rp'], L)
    k1, k2, k3, k4 = jax.random.split(key, 4)
    n1, n2, n3 = (jax.random.uniform(k, (L,), minval=-1, maxval=1) for k in (k1, k2, k3))
    lv = jax.lax.stop_gradient(jnp.interp(jnp.arange(L) / M.FS, gci, jnp.clip(jnp.exp(p['logA']) * 5, 0, 1)))
    gate = 1 - lv + lv * (.3 + .7 * flow)  # noise at a vibrating glottis follows the flow
    # a noise source is used as volume velocity at the lips: differentiated, as in tract-core.js
    j = jnp.arange(M.NOISE0, c.n)
    w = jax.nn.softmax(-.5 * ((j[None] - fr['place'][:, None]) / .7) ** 2, axis=1)
    H, Hn = M.tract(c, A, fr['velum'], fr['lat'], ext, lam, w)
    V, N1, N2 = M.spec(v, T), M.spec(n1 * gate, T), M.spec(n2 * gate, T)
    asp = c.aspH * N1 * jnp.exp(fr['asp'])[:, None] + c.hfH * N2 * jnp.exp(fr['hf'])[:, None]
    Nf = M.spec(n3 * (1 - .25 * lv * (1 - flow)), T) * M.fric_colour(c, fr['fc'], fr['pk'], fr['db'])
    Y = H * (V + asp) * c.ACOUSTIC['outGain'] * .33 + Hn * Nf * (jnp.exp(fr['fr'])[:, None] * .33 * c.ACOUSTIC['outGain'] * .5) \
        + Nf * jnp.exp(fr['fout'])[:, None] + V * c.bar * jnp.exp(G['bar'])
    Y = Y * .6
    if cond == 'd':
        Y = Y * jnp.exp(jnp.clip(fr['filt'] @ FIB, -2.5, 2.5))
        Y = Y + M.spec(jax.random.normal(k4, (L,)) * gate, T) * (jnp.exp(jnp.clip(fr['nb'], -9, 1)) @ NBB) * .05
    Y = Y * jnp.exp(jnp.clip(P['g']['eq'] @ EQB, -2.5, 2.5)) + M.spec(jax.random.uniform(k4, (L,), minval=-1, maxval=1), T) * c.floorH * jnp.exp(G['floor'])
    X['A'] = A
    return M.ola(Y), X, G


# ---------- loss
def melbank(nfft, nm, lo=60, hi=7900):
    m = np.linspace(MEL(lo), MEL(hi), nm + 2); f = 700 * (10 ** (m / 2595) - 1)
    k = np.arange(nfft // 2 + 1) * M.FO / nfft
    W = np.maximum(0, np.minimum((k[None] - f[:-2, None]) / (f[1:-1] - f[:-2])[:, None], (f[2:, None] - k[None]) / (f[2:] - f[1:-1])[:, None]))
    for i in range(nm):  # a band narrower than one bin takes its nearest bin
        if W[i].sum() < .3: W[i, np.argmin(np.abs(k - f[i + 1]))] = 1
    return jnp.asarray(W / W.sum(1, keepdims=True), jnp.float32)


RES = [(1024, 100, 160), (512, 64, 80), (256, 40, 40), (128, 24, 40)]
BANK = [melbank(n, m) for n, m, h in RES]


def logmels(y, floor=1e-6):
    out = []
    for (n, m, h), W in zip(RES, BANK):
        w = jnp.asarray(np.hanning(n + 1)[:-1], jnp.float32)
        yp = jnp.pad(y, (n // 2, n))
        T = y.shape[0] // h
        idx = np.arange(T)[:, None] * h + np.arange(n)[None]
        S = jnp.abs(jnp.fft.rfft(yp[idx] * w, n)) ** 2 / (n * .375)
        out.append(10 * jnp.log10(S @ W.T + floor))
    return out


def smooth_cost(X, cond):
    """Speed over the limits (per knot of 10 ms) and a small cost on acceleration. Diameters: cm."""
    s = 0.
    for k, v in X.items():
        if k in ('A', 'filt', 'nb'): continue
        vm = 30. if k == 'd' else VMAX.get(k, 1500.)
        if k in ('asp', 'hf', 'fr', 'fout', 'go'): vm = 250.
        dv = (v[1:] - v[:-1]) / .01 / vm
        o = jnp.maximum(jnp.abs(dv) - 1, 0)
        s = s + jnp.mean(o * o) * 3 + jnp.mean((dv[1:] - dv[:-1]) ** 2) * SM
        if k == 'd':
            dx = v[:, 2:] - 2 * v[:, 1:-1] + v[:, :-2]
            s = s + .1 * jnp.mean(dx * dx)
    if cond == 'd':
        s = s + 1e-2 * jnp.mean(X['filt'] ** 2) + .3 * jnp.mean((X['filt'][1:] - X['filt'][:-1]) ** 2) + .03 * jnp.mean((X['nb'][1:] - X['nb'][:-1]) ** 2)
    return s


SM = .15
