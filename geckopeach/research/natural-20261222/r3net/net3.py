"""Changes to ctrl/net.py for the third round. All switches are off by default = the engine and loss of w574.
engine3(...): net.fast() with (a) any number of sounds with other noise from one set of tract filters, (b) the tube of the page (46 sections, length 1).
edist(...): the loss of a RANDOM sound: distance to the recording minus half the distance of two of our own sounds with other noise (energy distance). README.md says why.
rawcost(...): cost on raw values far from the middle (dead outputs)."""
import os, sys
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../ctrl')
from net import *
from net import _NZ
W = '/home/user/wt-diff-dl/'
def const(n=43):
    """Constants of the tube. 46 sections: the place of the hiss keeps its raw values (the same part of the tube)."""
    if n == 43: return M.Const(W + 'js/js.json')
    c = M.Const(W + f'tract/consts/{n}.json'); a, b, d = S.COM['place']; f = lambda v: (v + .5) * n / 43 - .5; S.COM['place'] = (f(22.5), f(42.), f(37.)); return c
def fixlen(g): return {**g, 'length': jax.lax.stop_gradient(jnp.float32(S.inv(1., *S.GL['length'][:2])))}
# ---- repair 2 of the vocal folds (arm folds of ci/sound; in the page: src/folds.js, with the same tables). Only with g['co'] = [place, ln period, power]:
# instead of the LF part a corner in the pulse with harmonics 25 to 200, where the harmonics 12 to 24 of the stored curves have theirs, and the measured beat of the breath. The page needs the same: export-net.py writes `corner`.
CORNER = jnp.asarray(-2 * np.stack([np.cos(2 * np.pi * k * np.arange(1025) / 1024) / (2 * np.pi * k) ** 2 for k in range(25, 201)]).sum(0), jnp.float32); EARLY = .05
BEAT = jnp.asarray(.62 * 10 ** ((1.6 * np.array([[.6, .2, .2, .1, .1, 0, 0, .3, .1, -.5, -.5, -.2], [3.9, 2.4, .4, -.6, -2, -3.4, -3.2, -1.2, -1, -2, -1, 1.5]]) + [[0], [4]]) / 20), jnp.float32)
def corners(cur, early):
    """how sharp the corner of each curve (cosines and sines as w0) is at `early`: (n) for (n, 48)"""
    k = np.arange(12, 25); e = 2 * np.pi * k * early; return -2 * np.pi ** 2 / 13 * ((cur[:, 11:24] * jnp.cos(e) - cur[:, 35:48] * jnp.sin(e)) @ jnp.asarray(k ** 1.5, jnp.float32))
def corner(g, gci, amp, q, f):
    """(L) the new harmonics; amp (N, 5): weights of the curves with their level; q, f: number of the period and part of it at each sample"""
    e = g['co'][0] * EARLY; T = jnp.clip(jnp.diff(gci, append=gci[-1] + .008), 1e-3, .016); S_ = jnp.maximum(amp @ corners(jnp.concatenate([g['w0'][None], g['wb']]), e), 0) * jnp.exp(g['co'][2] * (jnp.log(T) - g['co'][1])); u = ((f + e) % 1) * 1024; i = jnp.clip(u.astype(int), 0, 1023)
    return (S_[q] * (1 - f) + S_[q + 1] * f) * (CORNER[i] + (u - i) * (CORNER[i + 1] - CORNER[i]))
def beats(g, f, lv):
    """[2] size of the breath under and over 2.5 kHz at each sample"""
    u = ((f + g['co'][0] * EARLY) % 1) * 12; i = jnp.clip(u.astype(int), 0, 11); return [1 - lv + lv * (b[i] + (u - i) * (b[(i + 1) % 12] - b[i])) for b in BEAT]
def withcorner(g, hz):
    """start of `co` for each person (g: constants of all persons, hz: their median pitch): the place where the corner of the first curve is largest, their own period, power 1.5"""
    E = np.arange(-100, 101) / 1000; e = [E[np.argmax([float(corners(w[None], x)[0]) for x in E])] for w in np.asarray(g['w0'])]; return {**g, 'co': jnp.asarray([[x / EARLY, np.log(1 / h), 1.5] for x, h in zip(e, hz)], jnp.float32)}
def engine3(c, raw, g, gci, keys, half=True, rel=None, px=None, more=None):
    """more: a sound (48 kHz) that is added to the pulses of the folds (research/network-or-engine-20261230);
    px: changes of single pulses and of the breath (research/pulse-20261229): dA (N) ln strength, dR (N) shape, one for each closure instant; nz (5) ln gains of the breath bands and hf (1) of the hiss at the folds where there is voice;
    fr (1) ln gain of the hiss in the mouth where there is voice; be (2, 12) ln size of the breath over the period, under and over 2.5 kHz;
    lk (1): how much earlier a pulse counts as full voice for the beat of the breath (1 = level 0.2);
    hb (1): the hiss in the mouth beats as the breath does (1) or as before (0);
    co (4) the closing corner of corner(): size, place, ln period, power. LF pulse and all else stay"""
    K = raw.shape[0]; T = 2 * K; L = T * M.HOP; g = fixlen(g) if c.n != 43 else g; P = params(raw, {k: g[k] for k in ('rp', 'length', 'bar', 'floor', 'eq')}); t = gci * 100; i = jnp.clip(t.astype(int), 0, K - 2); f = jnp.clip(t - i, 0, 1); at = lambda j: raw[i, j] * (1 - f) + raw[i + 1, j] * f
    X, G = S.decode(c, 'a', P, T); X['place'] = (X['place'] + .5) * c.n / 43 - .5 if getattr(c, 'own', False) else X['place']; r2 = jnp.concatenate([raw, raw[-1:], raw[-1:]]); X['nz'], X['m56'] = jnp.clip(r2[:, 22:27], -9, 2), .5 * jnp.tanh(r2[:, 27:29]); fr = {k: S.at_frames(X[k], T) for k in X}; fk = {k: v[:K] for k, v in X.items()} if half else fr; logA = at(21); rRd = at(20)
    if px is not None: logA, rRd = logA + px['dA'], rRd + px['dR']
    A = shape6(c, fk, fk['m56']) + 2.5e-5; v, flow = M.pulses(gci, jnp.zeros_like(gci), .3 + 2.4 * jax.nn.sigmoid(rRd), jnp.clip(logA, -12, 3), G['rp'], L)
    ts = jnp.arange(L) / M.FS; q = jnp.clip(jnp.searchsorted(gci, ts, side='right') - 1, 0, gci.shape[0] - 2); ph = jnp.clip((ts - gci[q]) / (gci[q + 1] - gci[q]), 0, .9999) * 256; j0 = ph.astype(int); u = ph - j0
    lp = jnp.log(jnp.maximum(jnp.diff(gci, append=gci[-1] + .008), .002) / .008); a1, a2, a3 = rRd, jnp.clip(logA, -6, 1) + 2.5, 3 * jnp.clip(lp, -1, 1); st = jnp.stack([a1, a2, a3, a1 * a1, a2 * a2, a3 * a3, a1 * a2, a1 * a3, a2 * a3], 1)
    We = jnp.concatenate([jnp.ones((len(gci), 1)), st @ g['ws']], 1); tab = jnp.concatenate([g['w0'][None], g['wb']]) @ HARM; amp = jnp.exp(jnp.clip(logA, -12, 3))[:, None] * We; w = amp[q] * (1 - ph / 256)[:, None] + amp[q + 1] * (ph / 256)[:, None]; v = (0. if 'co' in g else v) + jnp.sum(w * (tab[:, j0] * (1 - u) + tab[:, j0 + 1] * u).T, 1)
    if 'co' in g: v = v + corner(g, gci, amp, q, ph / 256)
    if px is not None and 'co' in px: v = v + px['co'][0] * corner({**g, 'co': px['co'][1:]}, gci, amp, q, ph / 256)
    if more is not None: v = v + more
    ex = lambda k: jnp.exp(jnp.clip(g[k] @ MQ(g[k].shape[-1]), -3, 3)); lv = jax.lax.stop_gradient(jnp.interp(ts, gci, jnp.clip(jnp.exp(logA) * (5 if px is None else 5 * px['lk']), 0, 1))); gate = 1 - lv + lv * (.3 + .7 * flow); gg = None
    if 'co' in g: gg = beats(g, ph / 256, lv); gate = gg[1]; flow = (gate - 1 + lv) / jnp.maximum(lv, 1e-3) / .7 - 3 / 7
    if px is not None and 'be' in px: u_ = ph / 256 * 12; i_ = u_.astype(int) % 12; f_ = u_ - u_.astype(int); gg = [1 - lv + lv * (b[i_] * (1 - f_) + b[(i_ + 1) % 12] * f_) for b in jnp.exp(px['be'])]; gate = gg[1]
    j = jnp.arange(M.NOISE0, c.n); wn = jax.nn.softmax(-.5 * ((j[None] - fk['place'][:, None]) / .7) ** 2, axis=1)
    H_, Hn = M.tract(c, A, fk['velum'], fk['lat'], None, G['length'] * jnp.ones(len(A)), wn); up = lambda h: jnp.stack([h, .5 * (h + jnp.concatenate([h[1:], h[-1:]]))], 1).reshape(T, -1)
    if half: H_, Hn = up(H_), up(Hn)
    if px is not None: lf_ = lv[::L // T][:T, None]; fr = {**fr, 'nz': fr['nz'] + lf_ * px['nz'], 'hf': fr['hf'] + lf_[:, 0] * px['hf'], 'asp': fr['asp'] + lf_[:, 0] * px['nz'].mean(), 'fr': fr['fr'] + lf_[:, 0] * px['fr'], 'fout': fr['fout'] + lf_[:, 0] * px['fr']}
    og = c.ACOUSTIC['outGain'] * .33; V = M.spec(v, T); BAR = V * c.bar * jnp.exp(G['bar']); D0 = H_ * V * og + (BAR if rel is None else 0); va = None if rel is None else valve(jnp.arange(T * 80) / 16000, rel, g['vb']); BR = (c.aspH * jnp.exp(fr['asp'])[:, None] * ex('ea') + (jnp.exp(fr['nz']) @ NBH) * .5) * H_ * og; BH = c.hfH * jnp.exp(fr['hf'])[:, None] * ex('ea') * H_ * og
    if 'co' in g: op = 1 - lv[::L // T][:T, None] * (1 - 1 / (1 + (jnp.min((up(A) if half else A)[:, c.n // 2:], 1, keepdims=True) / .1) ** 4)); fr = {**fr, 'fr': fr['fr'] + jnp.log(op[:, 0]), 'fout': fr['fout'] + jnp.log(op[:, 0])}  # with voice and an open mouth the air makes no hiss
    FC = M.fric_colour(c, fr['fc'], fr['pk'], fr['db']) * ex('ef') * (Hn * (jnp.exp(fr['fr'])[:, None] * og * .5) + jnp.exp(fr['fout'])[:, None]); E = .6 * jnp.exp(jnp.clip(g['eq'] @ S.EQB + g['eq2'] @ MQ(25)[7:], -3, 3)); FL = c.floorH * jnp.exp(G['floor']) * ex('el'); o = []
    if 'co' in g or (px is not None and 'be' in px): Z_ = jnp.exp(fr['nz']) * .5 * jnp.ones(5)
    if 'ga' in g:  # the noise bands have their own size over the period (closure to closure): low (n0 n1 n2) and high (n3 n4)
        a12 = ph / 256 * 12; i12 = a12.astype(int) % 12; f12 = a12 - a12.astype(int); tb = jnp.exp(jnp.clip(g['ga'], -4, 3)); gg = [1 - lv + lv * (tb[b][i12] * (1 - f12) + tb[b][(i12 + 1) % 12] * f12) for b in range(2)]; Z_ = jnp.exp(fr['nz']) * .5 * jnp.ones(5)
    if gg is not None:
        gated = lambda n: H_ * og * (c.aspH * jnp.exp(fr['asp'])[:, None] * ex('ea') * M.spec(n * gate, T) + (Z_[:, :3] @ NBH[:3]) * M.spec(jnp.roll(n, 24001) * gg[0], T) + (Z_[:, 3:] @ NBH[3:]) * M.spec(jnp.roll(n, 48007) * gg[1], T))
    hg = 1 - .25 * lv * (1 - flow)
    if px is not None and 'be' in px: hg = hg + px['hb'] * (gg[1] - hg)
    for key in keys:
        off = jax.random.randint(key, (4,), 0, _NZ.shape[0] - L); n1, n2, n3, n4 = (jax.lax.dynamic_slice(_NZ, (off[j],), (L,)) for j in range(4)); m = (D0 + (BR * M.spec(n1 * gate, T) if gg is None else gated(n1)) + BH * M.spec(n2 * gate, T) + FC * M.spec(n3 * hg, T)) * E; fl = M.spec(n4, T) * FL
        o.append(M.ola(m + fl) if va is None else M.ola(m) * va + M.ola(BAR * E + fl + (clicks(key, ts, rel, g['gb'], T, L) * E if 'gb' in g else 0)))
    return o, X
def edist(mx, m1, m2, mk, ok, lam=1.):
    """[4]: for each resolution the mean of rho(y - x) - lam / 2 rho(y - y'), rho(d) = sqrt(d^2 + 1) - 1 dB"""
    r = lambda d: jnp.sqrt(d * d + 1) - 1; o = []
    for x, a, b, m, (n, _, h) in zip(mx, m1, m2, mk, S.RES): w = m * jnp.repeat(ok, 160 // h); o.append(jnp.sum(jnp.mean(.5 * (r(a - x) + r(b - x)) - .5 * lam * r(a - b), 1) * w) / jnp.sum(w))
    return jnp.stack(o)
REV = [OUT.index(k) for k in ('asp', 'hf', 'fr', 'place')]
def rawcost(r, lim=4.): return jnp.sum(jnp.mean(jnp.maximum(jnp.abs(r[:, jnp.asarray(REV + [OUT.index('fc'), OUT.index('fout')])]) - lim, 0) ** 2, 0))
def revive(SH, rng):
    """The dead outputs start again from the planner's tracks (weights near zero); the colour of the old breath noise, which drifted while nobody heard it, goes back to flat."""
    w = dict(SH['net']); o = np.array(w['o']); ob = np.array(w['ob']); ga = np.array(w['gain']); o[:, REV] = rng.normal(size=(o.shape[0], 4)) * .002; ob[REV] = 0; ga[REV] = 1.; return dict(net={**w, 'o': jnp.asarray(o), 'ob': jnp.asarray(ob), 'gain': jnp.asarray(ga)}, g={**SH['g'], 'ea': jnp.zeros(8)})
# ---- chance: one random vector for each phone, added to its embedding (5 phones see it). With the energy distance the network learns how much the same phone differs from one time to the next.
def netz(w, idx, flt, pr, zz=None, key=None, drop=0.):
    """net() of ctrl/net.py with zz (B, K, 5, nz): the random vector of each of the five phones of each step."""
    if zz is None or 'z' not in w: return net({k: v for k, v in w.items() if k != 'z'}, idx, flt, pr, key, drop)
    B, K = idx.shape[:2]; nk = iter(jax.random.split(key, 6)) if key is not None else None; dr = lambda x, p: x if key is None or not p else x * jax.random.bernoulli(next(nk), 1 - p, x.shape) / (1 - p)
    x = jnp.concatenate([((FVJ @ w['f'] + w['e'])[idx] + zz @ w['z']).reshape(B, K, -1), flt, pr * .4], -1); x = x * jax.random.bernoulli(next(nk), 1 - drop * .5, (B, 1, x.shape[-1])) / (1 - drop * .5) if key is not None and drop else x
    h = dr(jnp.tanh(x @ w['a'] + w['ab']), drop); hp = jnp.pad(h, ((0, 0), (4, 4), (0, 0)), 'edge'); h = h + dr(jnp.tanh(jnp.concatenate([hp[:, :K], h, hp[:, 8:]], -1) @ w['c'] + w['cb']), drop); h = h + dr(jnp.tanh(h @ w['b'] + w['bb']), drop); y = h @ w['o'] * 3 + w['ob']
    return jnp.concatenate([smooth(y[..., :NM] + (pr * w['gain'])[..., :NM], 7), smooth(y[..., NM:22] + (pr * w['gain'])[..., NM:], 3), smooth(y[..., 22:27], 3), smooth(y[..., 27:], 7)], -1)
def segs(d):
    """number of the phone at each step"""
    T0 = np.array([a[1][0] for a in d['al']]); return np.clip(np.searchsorted(T0, np.arange(len(d['idx'])) * .01, side='right') - 1, 0, len(T0) - 1)
class BatchZ(Batch):
    """Batch with seg (B, K + 2 MG): the number of the phone in the crop (0 ..)"""
    def crop(s, i, k0):
        c = Batch.crop(s, i, k0); d = s.D[i]
        if 'seg' not in d: d['seg'] = segs(d)
        q = d['seg'][np.clip(np.arange(k0 - MG, k0 + s.K + MG), 0, len(d['idx']) - 1)]; return (*c, q - q[0])
    def make(s, cr): return {**Batch.make(s, [c[:6] for c in cr]), 'seg': np.stack([c[6] for c in cr])}
def zof(key, seg, nz, n=80):
    """random vectors for the five phones round each step: the same phone has the same vector in all steps"""
    Z = jax.random.normal(key, (seg.shape[0], n + 4, nz)); s = jnp.clip(seg, 0, n - 1)[..., None] + jnp.arange(5); return jax.vmap(lambda z, i: z[i])(Z, s)
# ---- the irregular part of voiced sound: what differs from one period to the next, in 7 bands (voicing.py measures the same)
IB = np.array([70, 180, 350, 700, 1500, 2500, 4000, 7000.]); VOICED = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split())
class BatchI(BatchZ):
    """BatchZ with pm (N): 1 for a period in the middle of five voiced, even periods inside one crop"""
    def crop(s, i, k0):
        d = s.D[i]; c = BatchZ.crop(s, i, k0)
        if 'pm' not in d:
            g, v = d['gci'], d['vo'] > 0; n = len(g); q = np.zeros(n, bool); T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] in VOICED for a in d['al']]; st = np.abs(np.diff(np.log(np.diff(g))))
            for k in range(2, n - 4): q[k] = v[k - 2:k + 4].all() and P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] and st[k - 2:k + 2].max() < .06
            d['pm'] = q
        g = d['gci'] - k0 * .01; m = (g > .001) & (g < s.K * .01 - .001); q = d['pm'][m] & (g[m] > .03) & (g[m] < s.K * .01 - .045); q[:2] = False; q[-4:] = False; return (*c, q)
    def make(s, cr): b = BatchZ.make(s, [c[:7] for c in cr]); p = np.concatenate([c[7] for c in cr]).astype(np.float32); b['pm'] = np.r_[p, np.zeros(s.N - len(p), np.float32)]; return b
def irregular(x, g, pm):
    """(N, 7) dB: energy of the irregular part of each period and band, mean over about five neighbours. x 16 kHz, g closure instants."""
    n = x.shape[0]; X = jnp.fft.irfft(jnp.pad(jnp.fft.rfft(x), (0, 3 * n // 2)), 4 * n) * 4; T = jnp.append(jnp.diff(g), .008); N = len(g); t = jnp.arange(128) / 128
    j = jnp.clip(jnp.arange(N)[:, None] + jnp.arange(-2, 3), 0, N - 1); p = jnp.clip((g[j][..., None] + T[:, None, None] * t) * 64000, 0, 4 * n - 2); i = p.astype(int); f = p - i; s = X[i] * (1 - f) + X[i + 1] * f
    R = jnp.fft.rfft(jnp.einsum('j,njt->nt', jnp.asarray([1, -4, 6, -4, 1.]) / 70 ** .5, s), axis=1) / 128; e = jnp.abs(R) ** 2; fr = jnp.arange(65)[None] / T[:, None]; lo, hi = jnp.asarray(IB[:-1]), jnp.asarray(IB[1:])
    m = jax.nn.sigmoid((fr[..., None] - lo) / 25) * jax.nn.sigmoid((hi - fr[..., None]) / 25); E = jnp.einsum('nf,nfb->nb', e, m) / (m.sum(1) + 1e-3); sm = lambda v: v + jnp.roll(v, 1, 0) + jnp.roll(v, -1, 0) + .7 * (jnp.roll(v, 2, 0) + jnp.roll(v, -2, 0)); return 10 * jnp.log10(sm(E * pm[:, None]) / jnp.maximum(sm(pm), 1)[:, None] + 1e-9)
def irrloss(y, x, g, pm):
    """mean distance (dB) of the irregular parts, and the signed difference in each band"""
    a, b = irregular(y, g, pm), irregular(x, g, pm); w = pm[:, None] / (pm.sum() + 1); return jnp.sum((jnp.sqrt((a - b) ** 2 + 1) - 1) * w) / 7, jnp.sum((a - b) * w, 0)

# ---- inside the period: energy of the regular and of the irregular part in 5 bands x 5 parts of the period
CB = np.array([[70, 350], [350, 1000], [1000, 2500], [2500, 4500], [4500, 7500.]]); CP = np.array([0, .1, .3, .6, .9, 1.])
def cells(x, g, pm):
    """(2, N, 5 bands, 5 parts) dB"""
    n = x.shape[0]; F_ = jnp.arange(n // 2 + 1) * 16000. / n; Fx = jnp.fft.rfft(x); B_ = jnp.stack([Fx / jnp.sqrt((1 + (lo / jnp.maximum(F_, 1)) ** 8) * (1 + (F_ / hi) ** 8)) for lo, hi in CB]); X = jnp.fft.irfft(jnp.pad(B_, ((0, 0), (0, 3 * n // 2))), 4 * n, axis=1) * 4
    T = jnp.append(jnp.diff(g), .008); N = len(g); t = (jnp.arange(100) + .5) / 100; j = jnp.clip(jnp.arange(N)[:, None] + jnp.arange(-2, 3), 0, N - 1); p = jnp.clip((g[j][..., None] + T[:, None, None] * t) * 64000, 0, 4 * n - 2); i = p.astype(int); f = p - i; s = X[:, i] * (1 - f) + X[:, i + 1] * f
    W_ = jnp.asarray(np.array([[1, 4, 6, 4, 1.], [1, -4, 6, -4, 1.]]) / np.array([[16.], [70 ** .5]]), jnp.float32); e = jnp.einsum('aj,bnjt->anbt', W_, s) ** 2; t_ = (np.arange(100) + .5) / 100; q = np.stack([(t_ >= a) & (t_ < b) for a, b in zip(CP[:-1], CP[1:])], 1).astype(np.float32); E = e @ jnp.asarray(q / q.sum(0))
    m = pm[None, :, None, None]; sm = lambda v: v + jnp.roll(v, 1, 1) + jnp.roll(v, -1, 1) + .7 * (jnp.roll(v, 2, 1) + jnp.roll(v, -2, 1)); return 10 * jnp.log10(sm(E * m) / jnp.maximum(sm(m), 1) + 1e-9)
def cellloss(y, x, g, pm):
    a, b = cells(y, g, pm), cells(x, g, pm); w = pm[None, :, None, None] / (pm.sum() + 1); return jnp.sum((jnp.sqrt((a - b) ** 2 + 1) - 1) * w) / 50, jnp.sum((a - b) * w, 1)
def withgates(g):
    """start: low bands = the old gate at a usual Rd; high bands = a burst at the closure"""
    return {**g, 'ga': jnp.asarray(np.log([[.35, .3, .3, .3, .35, .5, .75, .95, 1., .9, .65, .45], [1.2, .6, .4, .3, .3, .3, .35, .4, .4, .4, .5, .9]]), jnp.float32)}

# ---- the valve: before the release of a stop the mouth is closed, and it opens in 1.5 ms. All sound of the mouth goes through it, but not the voice bar and the floor. Same in src/control-voice.js.
VBACK, VFADE, VDEC = .04, .008, .004
def valve(t, rel, vb):
    """t (L); rel (R, 6): closed from, release, end of the crop, voiced, depth dB, stop (STOP8); vb [2]: ln of the extra size at the release (no voice, voice), it goes away with 4 ms"""
    def one(q):
        r = q[1] - .00125; a = jnp.maximum(q[0], r - VBACK); f = jnp.minimum(VFADE, .5 * (r - a)); dn = .5 - .5 * jnp.cos(jnp.pi * jnp.clip((t - a) / f, 0, 1)); up = .5 - .5 * jnp.cos(jnp.pi * jnp.clip((t - r + .00075) / .0015, 0, 1)); return jnp.where(t < q[2], jnp.where(t < r + .00075, 1 - (1 - 10 ** (-q[4] / 20)) * dn * (1 - up), 0) + jnp.where(t >= r + .00075, 1 + (jnp.exp(jnp.clip(vb[0] * (1 - q[3]) + vb[1] * q[3], -2, 2)) - 1) * jnp.exp(-jnp.maximum(t - r, 0) / VDEC), 0), 1.)
    return jnp.prod(jax.lax.map(one, rel), 0)
NR = 40
def relpad(r): r = np.asarray(r, np.float32).reshape(-1, 6)[:NR]; return np.r_[r, np.tile(np.array([[1e3, 1e3 + 1, -1., 0., 0., 0.]], np.float32), (NR - len(r), 1))]
class BatchR(BatchI):
    """BatchI with rel: the releases of the four crops on the time line of the batch"""
    def crop(s, i, k0):
        t = k0 * .01; K = s.K * .01; return (*BatchI.crop(s, i, k0), [[max(a - t, 0.), r - t, K, v, h, stopof(s.D[i], a)] for a, r, v, h in s.D[i]['rel'] if .012 < r - t < K + .03 and a - t < K - .01])
    def make(s, cr): b = BatchI.make(s, [c[:8] for c in cr]); K = s.K * .01; b['rel'] = relpad([[a + j * K, r + j * K, e + j * K, v, h, p] for j, c in enumerate(cr) for a, r, e, v, h, p in c[8]]); return b
def withvalve(SH):
    """three more features (releases.py release()) with zero weights, after the 23 old ones"""
    w = dict(SH['net']); a = w['a']; return dict(net={**w, 'a': jnp.concatenate([a[:103], jnp.zeros((3, a.shape[1])), a[103:]])}, g={**SH['g'], 'vb': jnp.zeros(2)})

# ---- the click of a release: a hiss of 3 ms with a spectrum for each stop (5 mel bands), outside the valve. Same in src/control-voice.js.
STOP8 = {'P': 0, 'T': 1, 'K': 2, 'B': 3, 'D': 4, 'DX': 4, 'G': 5, 'CH': 6, 'JH': 7}; CDEC = .003
def stopof(d, a): return next(float(STOP8[p]) for p, t, _ in d['al'] if abs(t[0] - a) < 1e-6)
def clicks(key, ts, rel, gb, T, L):
    """spectra (T, 257) of the clicks; gb (8, 5): ln levels"""
    r = rel[:, 1] - .00125; i0 = jnp.clip(((r - .001) * M.FS).astype(int), 0, L - 1); n = 960; j = i0[:, None] + jnp.arange(n); t = j / M.FS - r[:, None]; e = jnp.where((j < L) & (rel[:, :1] < 900) & (j / M.FS < rel[:, 2:3]), (.5 - .5 * jnp.cos(jnp.pi * jnp.clip((t + .00075) / .0015, 0, 1))) * jnp.exp(-jnp.maximum(t, 0) / CDEC), 0.) * jax.random.choice(jax.random.fold_in(key, 7), _NZ, (rel.shape[0], n))
    lv = .5 * jnp.exp(jnp.clip(gb, -9, 3))[rel[:, 5].astype(int)]; jj = jnp.clip(j, 0, L - 1); return sum(NBH[b] * M.spec(jnp.zeros(L).at[jj].add(e * lv[:, b:b + 1]), T) for b in range(5))
def withclicks(g): return {**g, 'gb': jnp.full((8, 5), -3.)}
_BK = np.arange(65) * 125.; _CE = 700 * (10 ** (np.linspace(2595 * np.log10(1 + 150 / 700), 2595 * np.log10(1 + 7500 / 700), 14) / 2595) - 1); BK12 = jnp.asarray(np.stack([np.maximum(0, np.minimum((_BK - a) / (b - a), (c_ - _BK) / (c_ - b))) + 1e-9 for a, b, c_ in zip(_CE[:-2], _CE[1:-1], _CE[2:])]).T, jnp.float32)
def relloss(y, x, rel):
    """4 ms windows, each 1 ms from -6 to +14 ms round each release, 12 bands, dB"""
    w = jnp.asarray(np.hanning(66)[1:-1], jnp.float32); j = (rel[:, 1:2] * 16000).astype(int) + jnp.arange(-6, 15) * 16 - 32; ok = ((rel[:, 1] > .012) & (rel[:, 1] < x.shape[0] / 16000 - .02) & (rel[:, 1] + .018 < rel[:, 2])).astype(jnp.float32); f = lambda s: 10 * jnp.log10(jnp.abs(jnp.fft.rfft(s[jnp.clip(j[..., None] + jnp.arange(64), 0, len(s) - 1)] * w, 128)) ** 2 @ BK12 + 1e-5)
    return jnp.sum(jnp.mean(jnp.sqrt((f(y) - f(x)) ** 2 + 1) - 1, (1, 2)) * ok) / (ok.sum() + 1)

# ---- the level of the voice as one more input (join2; data: join2/levdata2.py), and a part of the loss that hears the level of the vowels
def withlevel(SH):
    """one more feature after the 26 (23 + releases), with zero weights: step 0 is the start network"""
    w = dict(SH['net']); a = w['a']; assert a.shape[0] == 5 * w['f'].shape[1] + 26 + 22; return {**SH, 'net': {**w, 'a': jnp.concatenate([a[:-22], jnp.zeros((1, a.shape[1])), a[-22:]])}}
VOWEL = FVJ[:, 0]
def levloss(y, x, idx, ok):
    """distance (dB) of the level in 50 ms windows, in the vowels. idx (B, K + 2 MG, 5)"""
    w = np.hanning(802)[1:-1]; w = jnp.asarray(w / w.sum(), jnp.float32); m = VOWEL[idx[:, MG:-MG, 2].reshape(-1)] * ok; j = jnp.clip(jnp.arange(len(m))[:, None] * 160 + jnp.arange(-400, 400), 0, len(x) - 1); f = lambda s: 10 * jnp.log10((s ** 2)[j] @ w + 1e-6); return jnp.sum((jnp.sqrt((f(y) - f(x)) ** 2 + 1) - 1) * m) / (m.sum() + 1)
