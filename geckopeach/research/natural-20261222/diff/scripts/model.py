"""Differentiable copy of the Geckopeach tube and source, in JAX (reverse-mode gradients), for fits to recordings.

Tract: the SAME discrete Kelly-Lochbaum line as src/tract-core.js in closed form (as src/transfer.js, plus the nose, the lateral
port and a noise source at any section), one filter per 5 ms frame. Time: the source is cut into 10 ms Hann pieces 5 ms apart, each
piece goes through the filter of its frame (FFT 32 ms at 48 kHz, output at 16 kHz), and the pieces are added.
Source: one LF pulse per period (lfShape of tract-core.js) with its own Rd, level and closure instant; noise at the glottis, at a
constriction and outside the lips. Options of condition c: glottal opening with a trachea, two piriform sinuses, two sinuses of the
nose, a tract length that changes in time. Record: docs/geckopeach-diff-20261222.md
"""
import ctypes, json, os
import numpy as np
import jax, jax.numpy as jnp

FS, FO = 48000, 16000
NF = 1536  # FFT at 48 kHz (32 ms); 16 kHz: 512
HOP = 240  # 5 ms at 48 kHz
SEG = 480  # Hann piece, 10 ms
NB = NF // 6 + 1  # bins up to 8 kHz
NOISE0 = 22  # noise sources start at this section (velar place 0.55 of the tract and further to the lips)
F = jnp.asarray(np.arange(NB) * FS / NF, jnp.float32).at[0].set(1.0)
C = 35000.0


class Const:
    def __init__(s, path):
        c = json.load(open(path))['consts']
        s.__dict__.update(c)
        a = c['ACOUSTIC']
        s.loss, s.visc, s.minR = a['loss'], a['viscous'], a['viscousMinR']
        s.alpha0 = -np.log(s.loss)
        s.sideA = a['sideArea']
        s.u = (np.arange(s.n) + 0.5) / s.n
        w = np.exp(1j * 2 * np.pi * np.asarray(F) * 1 / FS)  # one audio sample
        cc = FS * a['wallMass'] / a['wallRes']
        b0, b1, a1 = cc / (1 + cc), -cc / (1 + cc), (1 - cc) / (1 + cc)
        G = (b0 + b1 / w) / (1 + a1 / w) / w
        s.YwallN = np.asarray((1 - G) / (1 + G), np.complex64)  # times the port area
        s.Ywall = jnp.asarray(s.YwallN)
        s.wallK = a['wall'] * 1.14e-3 * C * a['wallEvery'] * s.dx / a['wallRes']
        s.wallMinA = a['wallMinA']
        s.th = 2 * np.pi * np.asarray(F) / (2 * FS)  # phase of one section at length 1
        z = np.exp(1j * s.th)
        def branch(m):
            g = (s.loss / z) ** (2 * m)
            return jnp.asarray((1 - g) / (1 + g), jnp.complex64)
        s.Yside, s.Ylat = branch(s.ns), branch(s.nl)
        s.hold = jnp.asarray(1 / z, jnp.complex64)  # two steps per sample; the even and odd step lattices make this exact
        # nose behind its first section (velum port), looking in at the start of section 1; and nostril flow per unit pressure there
        NA = np.asarray(s.NA)
        rn = s.noseReflection
        P = np.full(NB, 1 + rn, complex)
        U = np.full(NB, (1 - rn) * NA[-1], complex)
        U0 = U.copy()
        for i in range(s.nn - 1, 0, -1):
            P, U = s._sec(P, U, NA[i], z)
            s._n = i
        s.nose1 = (jnp.asarray(U / P, jnp.complex64), jnp.asarray(U0 / P, jnp.complex64))
        K = s.K
        def onepole(hz):
            k = 1 - np.exp(-2 * np.pi * hz / FS)
            return k / (1 - (1 - k) / w)
        s.bar = jnp.asarray(onepole(K['wallHz']) ** K['wallPoles'] * K['wallGain'], jnp.complex64)
        s.floorH = jnp.asarray(K['floor'] * .15 / np.abs(1 - .85 / w), jnp.float32)
        def bp(fr, bw):
            r = np.exp(-np.pi * bw / FS); th = 2 * np.pi * fr / FS
            return (1 - r * r) * .5 / (1 - 2 * r * np.cos(th) / w + r * r / w ** 2)
        def bq(kind, f0, q=.70710678):
            o = 2 * np.pi * f0 / FS; al = np.sin(o) / (2 * q); co = np.cos(o); a0 = 1 + al
            b = {'lp': ((1 - co) / 2, 1 - co, (1 - co) / 2), 'hp': ((1 + co) / 2, -(1 + co), (1 + co) / 2)}[kind]
            return (b[0] + b[1] / w + b[2] / w ** 2) / (a0 - 2 * co / w + (1 - al) / w ** 2)
        s.aspH = jnp.asarray(bp(2500, 3000), jnp.complex64)
        s.hfH = jnp.asarray(bq('hp', s.SK['hfHz']), jnp.complex64)
        s.topH = jnp.asarray(np.abs(bq('lp', K['noiseTop'])) ** 2, jnp.float32)
        s.hp500 = jnp.asarray(np.abs(1 - onepole(500)), jnp.float32)
        s.diff = jnp.asarray(np.abs(1 - 1 / w), jnp.float32)
        s.gainOut = 0.33 * a['outGain'] * 0.6

    def _sec(s, P, U, A, z):
        r = max(s.minR, np.sqrt(A / np.pi))
        E = z / (s.loss * np.exp(-s.visc * s.dx / r))
        c, h = (E + 1 / E) / 2, (E - 1 / E) / 2
        return c * P + h / A * U, A * h * P + c * U


def lip_reflection(A, c):
    """tract-core.js lipFilter at the bins. A: (T,)"""
    l = 8 * jnp.sqrt(jnp.maximum(1e-4, A)) / (3 * np.pi ** 1.5 * C)
    r = 128 / (9 * np.pi ** 2)
    K = 2 * FS * l
    d0 = K * (r + 1) + r
    b0, b1, a1 = (K * (r - 1) - r) / d0, (-K * (r - 1) - r) / d0, (-K * (r + 1) + r) / d0
    iw = jnp.exp(-2j * jnp.asarray(c.th, jnp.float32))
    return (b0[:, None] + b1[:, None] * iw) / (1 + a1[:, None] * iw)


def tract(c, A, velum, lat, ext, lam, wn=None):
    """Responses per frame, in closed form. A (T, n) cm^2; velum, lat (T,) cm^2; lam (T,) length factor; ext: dict of condition c or None.
    Returns H (T, NB): lips + nostrils flow per unit LF source, and Hn (T, NB): the flow at the lips from a pressure source spread over the starts of sections
    NOISE0..n-1 with the weights wn (T, n - NOISE0)."""
    n = c.n
    A = jnp.maximum(A, 1e-4)
    rl = lip_reflection(A[:, -1], c)
    # branch admittance at junction i (between i-1 and i)
    va = jnp.maximum(velum, 1e-6)
    y1, t1 = c.nose1
    rv = jnp.sqrt(jnp.maximum(va, .05) / np.pi)
    E = jnp.exp(1j * jnp.asarray(c.th, jnp.float32))[None] * jnp.exp(c.alpha0 + c.visc * c.dx / rv)[:, None]
    ch, sh = (E + 1 / E) / 2, (E - 1 / E) / 2
    if ext is not None:
        y1 = y1 + ext['ysinus']
    Pn = ch + sh / va[:, None] * y1
    Ynose = (va[:, None] * sh + ch * y1) / Pn
    Tnose = t1 / Pn
    one = jnp.ones((A.shape[0], 1))
    Yside = one * (c.sideA * c.Yside if ext is None else ext['yside'])
    Ylat = lat[:, None] * c.Ylat
    Plip, Ulip = 1 + rl, (1 - rl) * A[:, -1:]
    A0 = A[:, :1]
    rg = c.rg
    Yg = A0 * (1 - rg) / (1 + rg) + (jnp.zeros((1, NB), jnp.complex64) if ext is None else ext['yglot'])
    sp = lambda x: jnp.stack([x.real, x.imag], 1)
    un = lambda x: jax.lax.complex(x[:, 0], x[:, 1])
    w = jnp.zeros((A.shape[0], n - NOISE0)) if wn is None else wn
    P0, U0, Pv, N = kernel(c, wn is not None)(A, lam, w, *[sp(x.astype(jnp.complex64)) for x in (Plip, Ulip, Yg, Yside, Ylat, Ynose)])
    src = (un(U0) + Yg * un(P0)) * (1 + rg) / (2 * A0)
    H = (Ulip + c.K['nasalGain'] * Tnose * un(Pv)) / src * c.hold
    return H, (None if wn is None else Ulip * un(N))


# ---- the C kernel (tract.c) with its adjoint
class Cfg(ctypes.Structure):
    _fields_ = [(k, ctypes.c_int) for k in ('n', 'n0', 'side', 'lat', 'vel')] + [('wall', ctypes.c_void_p)] + \
        [(k, ctypes.c_float) for k in ('alpha0', 'vdx', 'minR', 'wallK', 'wallMin')] + [('th', ctypes.c_void_p), ('Yw', ctypes.c_void_p)]


LIB = ctypes.CDLL(os.environ.get('TRACT_SO', '/home/user/wt-diff-dl/tract.so'))
NT = int(os.environ.get('NT', '1'))


def kernel(c, noise):
    if (id(c), noise) in _K:
        return _K[id(c), noise]
    wall = np.zeros(c.n, np.int32); wall[c.wj] = 1
    th = np.asarray(c.th, np.float32); Yw = np.stack([c.YwallN.real, c.YwallN.imag]).astype(np.float32).copy()
    g = Cfg(c.n, NOISE0, c.sideAt, c.latAt, c.velumAt, wall.ctypes.data, c.alpha0, c.visc * c.dx, c.minR, c.wallK, c.wallMinA, th.ctypes.data, Yw.ctypes.data)
    keep = (wall, th, Yw, g)
    ar = lambda x: np.ascontiguousarray(np.asarray(x), np.float32)
    ptrs = lambda xs: (ctypes.c_void_p * len(xs))(*[x.ctypes.data for x in xs])

    def fwd(A, lam, w, *fl):
        keep
        A, lam, w, *fl = [ar(x) for x in (A, lam, w, *fl)]
        out = [np.empty_like(fl[0]) for _ in range(4)]
        LIB.tract_fwd(ctypes.byref(g), len(A), A.ctypes.data_as(ctypes.c_void_p), lam.ctypes.data_as(ctypes.c_void_p), w.ctypes.data_as(ctypes.c_void_p), ptrs(fl), ptrs(out), int(noise), NT)
        return tuple(out)

    def bwd(A, lam, w, *r):
        r = [ar(x) for x in r]
        A, lam, w = ar(A), ar(lam), ar(w)
        fl, ct = r[:6], r[6:]
        gA, gl, gw = np.empty_like(A), np.empty_like(lam), np.empty_like(w)
        gf = [np.empty_like(fl[0]) for _ in range(6)]
        v = ctypes.c_void_p
        LIB.tract_vjp(ctypes.byref(g), len(A), A.ctypes.data_as(v), lam.ctypes.data_as(v), w.ctypes.data_as(v), ptrs(fl), ptrs(ct),
                      gA.ctypes.data_as(v), gl.ctypes.data_as(v), gw.ctypes.data_as(v), ptrs(gf), int(noise), NT)
        return (gA, gl, gw, *gf)

    @jax.custom_vjp
    def f(*a):
        sh = jax.ShapeDtypeStruct(a[3].shape, jnp.float32)
        return jax.pure_callback(fwd, (sh,) * 4, *a)

    def ff(*a):
        return f(*a), a

    def fb(a, ct):
        return jax.pure_callback(bwd, tuple(jax.ShapeDtypeStruct(x.shape, jnp.float32) for x in a), *a, *ct)
    f.defvjp(ff, fb)
    _K[id(c), noise] = f
    return f


_K = {}


def lf(Rd, rp):
    """lfShape of tract-core.js. Returns the parameters as arrays."""
    Rd = jnp.clip(Rd, .3, 2.7)
    Ra = jnp.maximum(.002, (-.01 + .048 * Rd) * rp)
    Rk = .224 + .118 * Rd
    Rg = (Rk / 4 * (.5 + 1.2 * Rk)) / (.11 * Rd - Ra * (.5 + 1.2 * Rk))
    Tp = 1 / (2 * Rg)
    Te = Tp + Tp * Rk
    Te = jnp.where(jnp.abs(1 - Te) < 1e-4, 1 - 1e-4, Te)  # at Te = 1 the return phase has no room: 0 / 0
    eps = 1 / Ra
    sh = jnp.exp(-eps * (1 - Te))
    D = 1 - sh
    rhs = ((1 / eps) * (sh - 1) + (1 - Te) * sh) / D
    lower = -(Te - Tp) / 2 + rhs
    om = np.pi / Tp
    s = jnp.sin(om * Te)
    y = jnp.maximum(-np.pi * s * -lower / (Tp * 2), .02)  # no solution at a high Rd with a short return phase (Te > 1): keep the shape at the edge
    al = jnp.log(y) / (Tp / 2 - Te)
    E0 = -1 / (s * jnp.exp(al * Te))
    return dict(Te=Te, eps=eps, sh=sh, D=D, al=al, E0=E0, om=om, Tp=Tp)


def pulses(gci, dt, Rd, logA, rp, L):
    """LF source at 48 kHz. gci: closure instants (s), one per period; dt: fitted shift (s). Returns v (L,) and the flow gate (L,)."""
    t = jnp.arange(L) / FS
    g = gci + dt
    k = jnp.clip(jnp.searchsorted(jax.lax.stop_gradient(g), t, side='right') - 1, 0, g.shape[0] - 2)
    psi = k + (t - g[k]) / (g[k + 1] - g[k])
    P = lf(Rd, rp)
    kk = jnp.clip(jnp.floor(psi + .65).astype(int), 0, Rd.shape[0] - 1)
    q = {a: b[kk] for a, b in P.items()}
    u = jnp.clip(psi - kk + q['Te'], 0., 1.)
    op = q['E0'] * jnp.exp(q['al'] * u) * jnp.sin(q['om'] * u)
    cl = (-jnp.exp(-q['eps'] * jnp.maximum(u - q['Te'], 0)) + q['sh']) / q['D']
    a = jnp.exp(logA)[kk]
    v = jnp.where(u > q['Te'], cl, op) * a
    fl = jnp.where(u < q['Tp'], jnp.sin(.5 * np.pi * u / q['Tp']) ** 2,
                   jnp.where(u < q['Te'], jnp.cos(.5 * np.pi * (u - q['Tp']) / (q['Te'] - q['Tp'])) ** 2, 0.))
    return v, fl


WIN = jnp.asarray(np.hanning(SEG + 1)[:-1], jnp.float32)


def frames(x, T):
    """(T, SEG) Hann pieces; the centre of piece k is at k * HOP."""
    x = jnp.pad(x, (HOP, SEG))
    idx = jnp.arange(T)[:, None] * HOP + jnp.arange(SEG)[None]
    return x[idx] * WIN


def spec(x, T):
    return jnp.fft.rfft(frames(x, T), NF)[:, :NB]


def ola(Y):
    """Frames of 16 kHz spectra -> signal of T * 80 samples."""
    T = Y.shape[0]
    Y = Y.at[:, 0].set(0).at[:, -1].set(0)
    y = jnp.fft.irfft(Y, 512) / 3
    out = jnp.zeros((T + 8) * 80)
    idx = jnp.arange(T)[:, None] * 80 + jnp.arange(512)[None]
    return out.at[idx].add(y)[80:80 + T * 80]


def peaking(f0, db, q):
    a = 10 ** (db / 40)
    x = F[None] / f0[:, None]
    # analogue peaking filter: (s^2 + s a/q + 1) / (s^2 + s/(a q) + 1), s = j x
    re = 1 - x * x
    return jnp.sqrt((re ** 2 + (x * a[:, None] / q) ** 2) / (re ** 2 + (x / a[:, None] / q) ** 2))


def fric_colour(c, fc, pk, db):
    """Spectrum of the constriction noise: corner fc, 500 Hz high-pass, differentiator, peak, cut above noiseTop (tract-core.js)."""
    lp = 1 / jnp.sqrt(1 + (F[None] / fc[:, None]) ** 2)
    return lp * c.hp500 * c.diff * peaking(pk, db, c.K['pkQ']) * c.topH * ((1e4 / fc) ** .85)[:, None]


def shape_a(c, x):
    """articulators.js shapeDiameters. x: dict of (T,) arrays. Returns areas (T, n)."""
    u0 = jnp.asarray(c.u, jnp.float32)[None]
    L = c.LARYNX
    nd = np.where(c.u < L['len'], L['d0'] + c.u / L['len'] * (L['d1'] - L['d0']),
                  np.where(c.u < L['len'] + L['ramp'], L['d1'] + (c.u - L['len']) / L['ramp'] * (1.7 - L['d1']), 1.7))
    um = np.clip((c.u - .08) / (.99 - .08), 0, 1)
    tap = np.minimum(1, np.minimum(4 * um, 6 * (1 - um))) * ((c.u > .08) & (c.u < .99))
    B = np.stack([np.cos((k + 1) * np.pi * um) * tap for k in range(4)], 1)
    q = jnp.stack([x['q%d' % k] for k in range(4)], 1)
    d = jnp.maximum(.08, jnp.asarray(nd, jnp.float32)[None] + q @ jnp.asarray(B.T, jnp.float32))

    def bump(p, w):
        v = jnp.clip((u0 - p[:, None]) / w, -1, 1)
        return .5 + .5 * jnp.cos(np.pi * v)
    d = d * jnp.maximum(0, 1 - x['bodyDeg'][:, None] * bump(x['bodyPlace'], .11))
    d = d * jnp.maximum(0, 1 - x['tipDeg'][:, None] * bump(x['tipPlace'], .06))
    e = jnp.asarray((np.arange(c.n) + 1) / c.n, jnp.float32)[None]
    cov = jnp.clip((e - (1 - x['lipLen'][:, None])) * c.n, 0, 1)
    d = d * (1 - cov) + jnp.minimum(d, jnp.maximum(0, x['lipAp'])[:, None]) * cov
    return d * d
