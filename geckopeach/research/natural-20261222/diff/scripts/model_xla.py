"""Differentiable copy of the Geckopeach tube and source, in JAX (reverse-mode gradients), for fits to recordings.

Tract: the SAME discrete Kelly-Lochbaum line as src/tract-core.js in closed form (as src/transfer.js, plus the nose, the lateral
port and a noise source at any section), one filter per 5 ms frame. Time: the source is cut into 10 ms Hann pieces 5 ms apart, each
piece goes through the filter of its frame (FFT 32 ms at 48 kHz, output at 16 kHz), and the pieces are added.
Source: one LF pulse per period (lfShape of tract-core.js) with its own Rd, level and closure instant; noise at the glottis, at a
constriction and outside the lips. Options of condition c: glottal opening with a trachea, two piriform sinuses, two sinuses of the
nose, a tract length that changes in time. Record: docs/geckopeach-diff-20261222.md
"""
import json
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
    r = jnp.maximum(c.minR, jnp.sqrt(A / np.pi))
    m = jnp.exp((c.alpha0 + c.visc * c.dx / r) * lam[:, None])  # (T, n) growth of a wave over one section, backwards
    rl = lip_reflection(A[:, -1], c)
    # branch admittance at junction i (between i-1 and i)
    amean = jnp.maximum(c.wallMinA, (jnp.concatenate([A[:, :1], A[:, :-1]], 1) + A) / 2)
    Aw = c.wallK * 2 * jnp.sqrt(np.pi * amean)
    isw = np.zeros(n); isw[c.wj] = 1
    iss = np.zeros(n); iss[c.sideAt] = 1
    isl = np.zeros(n); isl[c.latAt] = 1
    isv = np.zeros(n); isv[c.velumAt] = 1
    va = jnp.maximum(velum, 1e-6)
    y1, t1 = c.nose1
    z = jnp.exp(1j * jnp.asarray(c.th, jnp.float32))
    rv = jnp.sqrt(jnp.maximum(va, .05) / np.pi)
    E = z[None] * jnp.exp(c.alpha0 + c.visc * c.dx / rv)[:, None]
    ch, sh = (E + 1 / E) / 2, (E - 1 / E) / 2
    if ext is not None:
        y1 = y1 + ext['ysinus']
    Pn = ch + sh / va[:, None] * y1
    Ynose = (va[:, None] * sh + ch * y1) / Pn
    Tnose = t1 / Pn
    Yside = c.sideA * c.Yside if ext is None else ext['yside']

    cth, sth = jnp.cos(lam[:, None] * jnp.asarray(c.th, jnp.float32)[None]), jnp.sin(lam[:, None] * jnp.asarray(c.th, jnp.float32)[None])
    mp, mm = (m + 1 / m) * .5, (m - 1 / m) * .5
    Yl = lat[:, None] * c.Ylat
    ylr, yli, ysr, ysi, ynr, yni, ywr, ywi = Yl.real, Yl.imag, Yside.real, Yside.imag, Ynose.real, Ynose.imag, c.Ywall.real, c.Ywall.imag
    XS = (A.T[:, :, None], mp.T[:, :, None], mm.T[:, :, None], (Aw * isw).T[:, :, None], jnp.asarray(iss, jnp.float32), jnp.asarray(isl, jnp.float32),
          jnp.asarray(isv, jnp.float32))

    # Real and imaginary parts apart: XLA on a CPU runs this faster than complex numbers.
    def sec(X, x, sg):
        Pr, Pi, Ur, Ui = X
        a, p, q = x[:3]
        cr, ci, hr, hi = p * cth, q * sth, q * cth * sg, p * sth * sg
        ia = 1 / a
        return (cr * Pr - ci * Pi + ia * (hr * Ur - hi * Ui), cr * Pi + ci * Pr + ia * (hr * Ui + hi * Ur),
                a * (hr * Pr - hi * Pi) + cr * Ur - ci * Ui, a * (hr * Pi + hi * Pr) + cr * Ui + ci * Ur)

    def branch(X, x, sg):
        Pr, Pi, Ur, Ui = X
        w, s_, l_, v_ = x[3:]
        yr = w * ywr + s_ * ysr + l_ * ylr + v_ * ynr
        yi = w * ywi + s_ * ysi + l_ * yli + v_ * yni
        return Pr, Pi, Ur + sg * (yr * Pr - yi * Pi), Ui + sg * (yr * Pi + yi * Pr)

    # backward: from the lips (p+ = 1). At the start of section i: (P, U); total nostril flow normalised to p+.
    Plip, Ulip = 1 + rl, (1 - rl) * A[:, -1:]

    def back(X, x):
        X = sec(X, x, 1)
        return branch(X, x, 1), X
    X = (Plip.real, Plip.imag, Ulip.real, Ulip.imag)
    sl = lambda i, j: tuple(x[i:j] for x in XS)
    X, S3 = jax.lax.scan(back, X, sl(NOISE0, n), reverse=True)
    X, _ = jax.lax.scan(lambda X, x: (back(X, x)[0], None), X, sl(c.velumAt, NOISE0), reverse=True)
    Un = Tnose * jax.lax.complex(X[0], X[1])  # P is continuous at the junction
    X, _ = jax.lax.scan(lambda X, x: (back(X, x)[0], None), X, sl(0, c.velumAt), reverse=True)
    P0, U0 = jax.lax.complex(X[0], X[1]), jax.lax.complex(X[2], X[3])
    A0 = A[:, :1]
    rg = c.rg
    Yg0 = A0 * (1 - rg) / (1 + rg)
    Yg = Yg0 if ext is None else Yg0 + ext['yglot']
    src = (U0 + Yg * P0) * (1 + rg) / (2 * A0)
    H = (Ulip + c.K['nasalGain'] * Un) / src * c.hold
    if wn is None:
        return H, None
    # forward: what a noise source sees behind it; at the glottis Y = Yg.
    one = jnp.ones_like(cth)
    Y0 = -Yg * jnp.ones_like(P0)

    def fwd(X, x):
        X = sec(branch(X, x, -1), x, -1)
        s = 1 / (jnp.abs(X[0]) + jnp.abs(X[1]) + 1e-6)
        return tuple(x * s for x in X), None
    X, _ = jax.lax.scan(fwd, (one, 0 * one, Y0.real, Y0.imag), sl(0, NOISE0))
    Fr, Fi = Ulip.real, Ulip.imag

    def fwdn(X, x):
        # P_right = N Yb / (Yb + Yf); Yb = -Ux / Px, Yf = Ub / Pb  ->  lips = Ulip N Ux / (Ux Pb - Ub Px)
        x, (br, bi, vr, vi), w = x
        X, hr, hi = X
        pr, pi, ur, ui = X = branch(X, x, -1)
        dr = ur * br - ui * bi - vr * pr + vi * pi
        di = ur * bi + ui * br - vr * pi - vi * pr
        q = w / (dr * dr + di * di + 1e-20)
        nr, ni = Fr * ur - Fi * ui, Fr * ui + Fi * ur
        hr, hi = hr + q * (nr * dr + ni * di), hi + q * (ni * dr - nr * di)
        return (fwd_sec(X, x), hr, hi), None

    def fwd_sec(X, x):
        X = sec(X, x, -1)
        s = 1 / (jnp.abs(X[0]) + jnp.abs(X[1]) + 1e-6)
        return tuple(x * s for x in X)
    (_, hr, hi), _ = jax.lax.scan(fwdn, (X, 0 * one, 0 * one), (sl(NOISE0, n), S3, wn.T[:, :, None]))
    return H, jax.lax.complex(hr, hi)


def lf(Rd, rp):
    """lfShape of tract-core.js. Returns the parameters as arrays."""
    Rd = jnp.clip(Rd, .3, 2.7)
    Ra = jnp.maximum(.002, (-.01 + .048 * Rd) * rp)
    Rk = .224 + .118 * Rd
    Rg = (Rk / 4 * (.5 + 1.2 * Rk)) / (.11 * Rd - Ra * (.5 + 1.2 * Rk))
    Tp = 1 / (2 * Rg)
    Te = Tp + Tp * Rk
    eps = 1 / Ra
    sh = jnp.exp(-eps * (1 - Te))
    D = 1 - sh
    rhs = ((1 / eps) * (sh - 1) + (1 - Te) * sh) / D
    lower = -(Te - Tp) / 2 + rhs
    om = np.pi / Tp
    s = jnp.sin(om * Te)
    y = -np.pi * s * -lower / (Tp * 2)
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
