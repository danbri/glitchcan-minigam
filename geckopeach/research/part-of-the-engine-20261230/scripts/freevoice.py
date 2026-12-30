"""The training copy of the engine (engine3 of ../../natural-20261222/r3net/net3.py, the man's path) with the constants of the voice as free numbers.
Limits and reasons: ../constants.md, section 3. LIMITS: name -> (shape, today, low, high, step); K: dict of values; today(): the voice of today.
TRACT2_SO: the compiled tract2.c. sound2(c, raw, g, K, gci, key, rel, E) -> 16 kHz signal, tracks. E: numbers of arm (e), or None (model2.py)."""
import ctypes, os, sys
import numpy as np, jax, jax.numpy as jnp
from net3 import *
from net3 import _NZ
NB, NT = M.NB, int(os.environ.get('NT', '2'))
KHZ = jnp.asarray(np.arange(NB) * M.FS / M.NF / 1000, jnp.float32)
PLACES = np.array([0, .07, .14, .22, .36, .52, .72, 1.])  # places of the 8 widths, folds to lips
TOP = 60  # highest harmonic of the free pulse curves
f_ = lambda v, n: np.full(n, v, np.float32)
LIMITS = dict(
    # folds
    w0=((48,), 0, -1.5, 1.5, .3), wb=((4, 48), 0, -1.5, 1.5, .2), ws=((9, 4), 0, -1.5, 1.5, .1), h0=((2, TOP - 24), 0, -1, 1, .1), hb=((4, 2, TOP - 24), 0, -1, 1, .05),
    echo=((), .9, .6, .98, .03), gap=((), 0, 0, 3, .1),
    # tube
    length=((), 1, .9, 1.1, .01), width=((8,), 0, np.r_[f_(-.25, 2), f_(-.5, 6)], np.r_[f_(.4, 2), f_(.5, 6)], .05), body=((), .11, .07, .18, .01), tip=((), .06, .035, .1, .005), side=((), .6, .2, 1.6, .1), sidelen=((), 1, .69, 1.37, .03),
    # losses (for each cm)
    flat=((), None, 0, .011, .0005), wall=((), .003, 0, .012, .0005), root=((), 0, 0, .005, .0003), soft=((), 1, .29, 2.86, .1), mass=((), 1.5, .5, 3, .1), resist=((), 1, .4, 4, .1),
    # mouth to air
    airmass=((), 1, .6, 1.6, .05), airres=((), 1, .5, 2, .1),
    # nose
    noselen=((), 1, .85, 1.15, .02), nosearea=((), 1, .5, 1.8, .05), noseloss=((), 1, 1, 6, .3), nostril=((), -.9, -.95, -.5, .03), noseloud=((), 1, .3, 3, .1), hollow=((2,), 0, 0, .8, .03), hollowhz=((2,), np.array([550., 1700.]), np.array([300., 1000.]), np.array([900., 2600.]), np.array([30., 80.])),
    # breath, hiss, microphone, other
    ea=((24,), 0, -1.5, 1.5, .1), beat=((2, 12), 0, -1.386, 1.386, .1), ef=((24,), 0, -1.5, 1.5, .1), hissbeat=((), .25, 0, 1, .05), mic=((24,), 0, -1.5, 1.5, .1), phase=((8,), 0, -1, 1, .05),
    el=((24,), 0, -1.5, 1.5, .1), floor=((), 0, -1.5, 1.5, .1), bar=((), 0, -1.5, 1.5, .1), vb=((2,), 0, -1.5, 1.5, .1))
def today(c):
    return {k: jnp.asarray(np.broadcast_to(c.alpha0 / c.dx if t is None else t, s), jnp.float32) for k, (s, t, *_) in LIMITS.items()}
STEP = {k: jnp.asarray(v[4], jnp.float32) for k, v in LIMITS.items()}
def inside(K): return {k: jnp.clip(v, LIMITS[k][2], LIMITS[k][3]) if k in LIMITS else v for k, v in K.items()}
# ---- the kernel with free losses and walls
class Cfg(ctypes.Structure):
    _fields_ = [(k, ctypes.c_int) for k in ('n', 'n0', 'side', 'lat', 'vel')] + [('wall', ctypes.c_void_p)] + [(k, ctypes.c_float) for k in ('minR', 'wallK', 'wallMin')] + [(k, ctypes.c_void_p) for k in ('th', 'la', 'lb', 'Yw')]
LIB = ctypes.CDLL(os.environ['TRACT2_SO'])
_KERNEL = {}
def kernel(c):
    if id(c) in _KERNEL: return _KERNEL[id(c)]
    wall = np.zeros(c.n, np.int32); wall[c.wj] = 1; th = np.asarray(c.th, np.float32); vp = ctypes.c_void_p
    ar = lambda x: np.ascontiguousarray(np.asarray(x), np.float32); ptr = lambda x: x.ctypes.data_as(vp); ptrs = lambda xs: (vp * len(xs))(*[x.ctypes.data for x in xs])
    cfg = lambda la, lb, Yw: Cfg(c.n, M.NOISE0, c.sideAt, c.latAt, c.velumAt, wall.ctypes.data, c.minR, 1., c.wallMinA, th.ctypes.data, la.ctypes.data, lb.ctypes.data, Yw.ctypes.data)
    def fwd(A, lam, w, la, lb, Yw, *fl):
        A, lam, w, la, lb, Yw, *fl = [ar(x) for x in (A, lam, w, la, lb, Yw, *fl)]; out = [np.empty_like(fl[0]) for _ in range(4)]; g = cfg(la, lb, Yw)
        LIB.tract_fwd(ctypes.byref(g), len(A), ptr(A), ptr(lam), ptr(w), ptrs(fl), ptrs(out), 1, NT); return tuple(out)
    def bwd(A, lam, w, la, lb, Yw, *r):
        A, lam, w, la, lb, Yw, *r = [ar(x) for x in (A, lam, w, la, lb, Yw, *r)]; fl, ct = r[:6], r[6:]; gA, gl, gw = np.empty_like(A), np.empty_like(lam), np.empty_like(w); gf = [np.empty_like(fl[0]) for _ in range(6)]; g = cfg(la, lb, Yw)
        ga, gb, gY = np.empty((len(A), NB), np.float32), np.empty((len(A), NB), np.float32), np.empty((len(A), 2, NB), np.float32)
        LIB.tract_vjp(ctypes.byref(g), len(A), ptr(A), ptr(lam), ptr(w), ptrs(fl), ptrs(ct), ptr(gA), ptr(gl), ptr(gw), ptrs(gf), ptr(ga), ptr(gb), ptr(gY), 1, NT); return (gA, gl, gw, ga.sum(0), gb.sum(0), gY.sum(0), *gf)
    spec = lambda x: jax.ShapeDtypeStruct(x.shape, jnp.float32)
    @jax.custom_vjp
    def f(*a): return jax.pure_callback(fwd, (spec(a[6]),) * 4, *a)
    f.defvjp(lambda *a: (f(*a), a), lambda a, ct: jax.pure_callback(bwd, tuple(spec(x) for x in a), *a, *ct)); _KERNEL[id(c)] = f; return f
def tract2(c, A, velum, lat, K, wn, more=0., B=None):
    """M.tract with the constants of K. The same equations; at today(c) the same numbers. more: admittance of the gap between the folds (T, NB), arm (e).
    B: branches that move (freedom.py): side, sidelen, echo, length (T, 1), hollow (T, 2) take the place of the numbers of K."""
    if B is not None: K = {**K, **B}
    n = c.n; A = jnp.maximum(A, 1e-4); th = jnp.asarray(c.th, jnp.float32); lam = jnp.ones(len(A)) * (K['length'] if B is None else K['length'][:, 0]); one = jnp.ones((len(A), 1))
    la = K['flat'] * c.dx * jnp.ones(NB); lb = (K['wall'] + K['root'] * jnp.sqrt(KHZ)) * c.dx
    # walls that move: mass and resistance as wallFilter of src/tract-core.js
    iw = jnp.exp(-2j * th); cc = M.FS * K['mass'] / (1000 * K['resist']); G = (cc / (1 + cc) * (1 - iw)) / (1 + (1 - cc) / (1 + cc) * iw) * iw; Yw = (1 - G) / (1 + G) * c.wallK * K['soft'] / K['resist']
    # lips: mass and resistance of the air in front
    l = 8 * jnp.sqrt(A[:, -1]) / (3 * np.pi ** 1.5 * M.C) * K['airmass']; r = 128 / (9 * np.pi ** 2) * K['airres']; q = 2 * M.FS * l; d0 = q * (r + 1) + r; rl = (((q * (r - 1) - r) / d0)[:, None] + ((-q * (r - 1) - r) / d0)[:, None] * iw) / (1 + ((-q * (r + 1) + r) / d0)[:, None] * iw)
    # nose: from the nostrils back to its first section
    NA = np.asarray(c.NA, np.float32); P, U = (1 + K['nostril']) * jnp.ones(NB, jnp.complex64), (1 - K['nostril']) * NA[-1] * K['nosearea'] * jnp.ones(NB, jnp.complex64); U0 = U; tn = jnp.exp(1j * th * K['noselen'])
    def section(P, U, a):
        E = tn * jnp.exp((la + lb / jnp.maximum(c.minR, jnp.sqrt(a / np.pi))) * K['noseloss']); ch, sh = (E + 1 / E) / 2, (E - 1 / E) / 2; return ch * P + sh / a * U, a * sh * P + ch * U
    for i in range(c.nn - 1, 0, -1): P, U = section(P, U, NA[i] * K['nosearea'])
    x = KHZ[None] * 1000 / K['hollowhz'][:, None]; y1 = U / P + K['hollow'] @ (1j * x / (1 - x * x + 1j * x / 6)); t1 = U0 / P
    va = jnp.maximum(velum, 1e-6); rv = jnp.sqrt(jnp.maximum(va, .05) / np.pi)[:, None]; E = tn[None] * jnp.exp((la[None] + lb[None] / rv) * K['noseloss']); ch, sh = (E + 1 / E) / 2, (E - 1 / E) / 2; Pn = ch + sh / va[:, None] * y1; Ynose = (va[:, None] * sh + ch * y1) / Pn; Tnose = t1 / Pn
    # the two pockets beside the voice box, the branch of L, the folds
    branch = lambda m, s: (lambda g: (1 - g) / (1 + g))(jnp.exp(-2 * m * s * (la + 1j * th))); Yside = one * (K['side'] * branch(c.ns, K['sidelen'])); Ylat = lat[:, None] * branch(c.nl, 1.); A0 = A[:, :1]; Yg = A0 * (1 - K['echo']) / (1 + K['echo']) / (1 + 1j * K['gap'] * KHZ[None]) + more
    sp = lambda x: jnp.stack([x.real, x.imag], 1); un = lambda x: jax.lax.complex(x[:, 0], x[:, 1]); Plip, Ulip = 1 + rl, (1 - rl) * A[:, -1:]
    P0, U0_, Pv, N = kernel(c)(A, lam, wn, la, lb, jnp.stack([Yw.real, Yw.imag]).astype(jnp.float32), *[sp(x.astype(jnp.complex64)) for x in (Plip, Ulip, Yg, Yside, Ylat, Ynose)])
    src = (un(U0_) + Yg * un(P0)) * (1 + K['echo']) / (2 * A0); return (Ulip + c.K['nasalGain'] * K['noseloud'] * Tnose * un(Pv)) / src * c.hold, Ulip * un(N)
WIDTH = lambda c: jnp.asarray(np.stack([np.interp(c.u, PLACES, np.eye(8)[j]) for j in range(8)]), jnp.float32)
def shape2(c, x, m, K, more=0.):
    """shape6 of ctrl/net.py with other widths of the tube at rest and other humps; more: (T, n) cm, free widths in time (freedom.py)"""
    u0 = jnp.asarray(c.u, jnp.float32)[None]; R = c.LARYNX; nd = np.where(c.u < R['len'], R['d0'] + c.u / R['len'] * (R['d1'] - R['d0']), np.where(c.u < R['len'] + R['ramp'], R['d1'] + (c.u - R['len']) / R['ramp'] * (1.7 - R['d1']), 1.7))
    um = np.clip((c.u - .08) / (.99 - .08), 0, 1); tap = np.minimum(1, np.minimum(4 * um, 6 * (1 - um))) * ((c.u > .08) & (c.u < .99)); B = np.stack([np.cos((k + 1) * np.pi * um) * tap for k in range(6)], 1); q = jnp.concatenate([jnp.stack([x['q%d' % k] for k in range(4)], 1), m], 1); d = jnp.maximum(.08, (jnp.asarray(nd, jnp.float32) + K['width'] @ WIDTH(c))[None] + more + q @ jnp.asarray(B.T, jnp.float32))
    bump = lambda p, w: .5 + .5 * jnp.cos(np.pi * jnp.clip((u0 - p[:, None]) / w, -1, 1)); d = d * jnp.maximum(0, 1 - x['bodyDeg'][:, None] * bump(x['bodyPlace'], K['body'])); d = d * jnp.maximum(0, 1 - x['tipDeg'][:, None] * bump(x['tipPlace'], K['tip']))
    e = jnp.asarray((np.arange(c.n) + 1) / c.n, jnp.float32)[None]; cov = jnp.clip((e - (1 - x['lipLen'][:, None])) * c.n, 0, 1); d = d * (1 - cov) + jnp.minimum(d, jnp.maximum(0, x['lipAp'])[:, None]) * cov; return d * d
GRID = 1024
_k = np.arange(25, TOP + 1)[:, None] * 2 * np.pi * np.arange(GRID + 1) / GRID
HIGH = jnp.asarray(np.stack([np.cos(_k), np.sin(_k)]) / np.sqrt(np.arange(25, TOP + 1))[None, :, None], jnp.float32)  # harmonics 25 to 60, as HARM of ctrl/net.py
PHB = jnp.asarray(np.stack([np.sin(np.pi * k * S._x) for k in range(1, 9)]), jnp.float32)
def look1(tab, p, n):
    """row by row: the value of each curve of tab (m, n + 1) at the places p (L), 0 to n -> (m, L)"""
    j = p.astype(int); u = p - j; return tab[:, j] * (1 - u) + tab[:, j + 1] * u
def sound2(c, raw, g, K, gci, key, rel, E=None):
    T = 2 * raw.shape[0]; L = T * M.HOP; Kn = raw.shape[0]; g = fixlen(g); P = params(raw, {k: g[k] for k in ('rp', 'length', 'bar', 'floor', 'eq')}); t = gci * 100; i = jnp.clip(t.astype(int), 0, Kn - 2); f = jnp.clip(t - i, 0, 1); at = lambda j: raw[i, j] * (1 - f) + raw[i + 1, j] * f
    X, G = S.decode(c, 'a', P, T); X['place'] = (X['place'] + .5) * c.n / 43 - .5 if getattr(c, 'own', False) else X['place']; r2 = jnp.concatenate([raw, raw[-1:], raw[-1:]]); X['nz'], X['m56'] = jnp.clip(r2[:, 22:27], -9, 2), .5 * jnp.tanh(r2[:, 27:29]); fr = {k: S.at_frames(X[k], T) for k in X}; logA, rRd = at(21), at(20)
    A = shape2(c, fr, fr['m56'], K, 0. if E is None or 'widths' not in E else E['widths'](T)) + 2.5e-5; v, flow = M.pulses(gci, jnp.zeros_like(gci), .3 + 2.4 * jax.nn.sigmoid(rRd), jnp.clip(logA, -12, 3), G['rp'], L)
    ts = jnp.arange(L) / M.FS; q = jnp.clip(jnp.searchsorted(gci, ts, side='right') - 1, 0, gci.shape[0] - 2); ph = jnp.clip((ts - gci[q]) / (gci[q + 1] - gci[q]), 0, .9999)
    # the pulses: five curves, their amounts follow softness, level and period
    lp = jnp.log(jnp.maximum(jnp.diff(gci, append=gci[-1] + .008), .002) / .008); a1, a2, a3 = rRd, jnp.clip(logA, -6, 1) + 2.5, 3 * jnp.clip(lp, -1, 1); st = jnp.stack([a1, a2, a3, a1 * a1, a2 * a2, a3 * a3, a1 * a2, a1 * a3, a2 * a3], 1); We = jnp.concatenate([jnp.ones((len(gci), 1)), st @ (g['ws'] + K['ws'])], 1)
    tab = jnp.concatenate([(g['w0'] + K['w0'])[None], g['wb'] + K['wb']]) @ HARM; high = jnp.einsum('mak,akt->mt', jnp.concatenate([K['h0'][None], K['hb']]), HIGH); amp = jnp.exp(jnp.clip(logA, -12, 3))[:, None] * We; w = amp[q] * (1 - ph)[:, None] + amp[q + 1] * ph[:, None]; v = v + jnp.sum(w.T * (look1(tab, ph * 256, 256) + look1(high, ph * GRID, GRID)), 0)
    X['_logA'] = logA
    if E is not None and 'pulse' in E: v = v + E['pulse'](E, X, raw, gci, q, ph, amp)
    # breath and hiss
    lv = jax.lax.stop_gradient(jnp.interp(ts, gci, jnp.clip(jnp.exp(logA) * 5, 0, 1))); a12 = ph * 12; i12 = a12.astype(int) % 12; f12 = a12 - a12.astype(int); tb = jnp.exp(K['beat']); own = [tb[b][i12] * (1 - f12) + tb[b][(i12 + 1) % 12] * f12 for b in range(2)]; own = [a * b for a, b in zip(own, E['breath'](E, raw, gci, q, ph))] if E is not None and 'breath' in E else own; gate = [1 - lv + lv * (.3 + .7 * flow) * o for o in own]
    j = jnp.arange(M.NOISE0, c.n); wn = jax.nn.softmax(-.5 * ((j[None] - fr['place'][:, None]) / .7) ** 2, axis=1); H_, Hn = tract2(c, A, fr['velum'], fr['lat'], K, wn, E['leak'](E, raw, T) if E is not None and 'leak' in E else 0., None if E is None or 'branches' not in E else E['branches'](T))
    curve = lambda k: jnp.exp(jnp.clip((g[k] + K[k]) @ MQ(24), -3, 3)); og = c.ACOUSTIC['outGain'] * .33; V = M.spec(v, T); BAR = V * c.bar * jnp.exp(G['bar'] + K['bar']); nz = jnp.exp(fr['nz'])
    off = jax.random.randint(key, (4,), 0, _NZ.shape[0] - L); n1, n2, n3, n4 = (jax.lax.dynamic_slice(_NZ, (off[j],), (L,)) for j in range(4)); ea = curve('ea')
    BR = H_ * og * ((c.aspH * jnp.exp(fr['asp'])[:, None] * ea + nz[:, :3] @ NBH[:3] * .5) * M.spec(n1 * gate[0], T) + nz[:, 3:] @ NBH[3:] * .5 * M.spec(n1 * gate[1], T)); BH = c.hfH * jnp.exp(fr['hf'])[:, None] * ea * H_ * og * M.spec(n2 * gate[1], T)
    FC = M.fric_colour(c, fr['fc'], fr['pk'], fr['db']) * curve('ef') * (Hn * (jnp.exp(fr['fr'])[:, None] * og * .5) + jnp.exp(fr['fout'])[:, None]) * M.spec(n3 * (1 - K['hissbeat'] * lv * (1 - flow)), T)
    # microphone (size and phase), noise floor, stops
    Q_ = .6 * jnp.exp(jnp.clip(g['eq'] @ S.EQB + g['eq2'] @ MQ(25)[7:] + K['mic'] @ MQ(25)[1:], -3, 3)) * jnp.exp(1j * (K['phase'] @ PHB)) * (1. if E is None or 'filter' not in E else E['filter'](T)); FL = c.floorH * jnp.exp(G['floor'] + K['floor']) * curve('el'); va = valve(jnp.arange(T * 80) / 16000, rel, g['vb'] + K['vb'])
    return M.ola((H_ * V * og + BR + BH + FC) * Q_) * va + M.ola(BAR * Q_ + M.spec(n4, T) * FL), X
