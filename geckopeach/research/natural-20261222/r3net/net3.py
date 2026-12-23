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
def fixlen(g): return {**g, 'length': jax.lax.stop_gradient(jnp.float32(S.inv(1., .88, 1.24)))}
def engine3(c, raw, g, gci, keys, half=True):
    K = raw.shape[0]; T = 2 * K; L = T * M.HOP; g = fixlen(g) if c.n != 43 else g; P = params(raw, {k: g[k] for k in ('rp', 'length', 'bar', 'floor', 'eq')}); t = gci * 100; i = jnp.clip(t.astype(int), 0, K - 2); f = jnp.clip(t - i, 0, 1); at = lambda j: raw[i, j] * (1 - f) + raw[i + 1, j] * f
    X, G = S.decode(c, 'a', P, T); r2 = jnp.concatenate([raw, raw[-1:], raw[-1:]]); X['nz'], X['m56'] = jnp.clip(r2[:, 22:27], -9, 2), .5 * jnp.tanh(r2[:, 27:29]); fr = {k: S.at_frames(X[k], T) for k in X}; fk = {k: v[:K] for k, v in X.items()} if half else fr; logA = at(21); rRd = at(20)
    A = shape6(c, fk, fk['m56']) + 2.5e-5; v, flow = M.pulses(gci, jnp.zeros_like(gci), .3 + 2.4 * jax.nn.sigmoid(rRd), jnp.clip(logA, -12, 3), G['rp'], L)
    ts = jnp.arange(L) / M.FS; q = jnp.clip(jnp.searchsorted(gci, ts, side='right') - 1, 0, gci.shape[0] - 2); ph = jnp.clip((ts - gci[q]) / (gci[q + 1] - gci[q]), 0, .9999) * 256; j0 = ph.astype(int); u = ph - j0
    lp = jnp.log(jnp.maximum(jnp.diff(gci, append=gci[-1] + .008), .002) / .008); a1, a2, a3 = rRd, jnp.clip(logA, -6, 1) + 2.5, 3 * jnp.clip(lp, -1, 1); st = jnp.stack([a1, a2, a3, a1 * a1, a2 * a2, a3 * a3, a1 * a2, a1 * a3, a2 * a3], 1)
    We = jnp.concatenate([jnp.ones((len(gci), 1)), st @ g['ws']], 1); tab = jnp.concatenate([g['w0'][None], g['wb']]) @ HARM; amp = jnp.exp(jnp.clip(logA, -12, 3))[:, None] * We; w = amp[q] * (1 - ph / 256)[:, None] + amp[q + 1] * (ph / 256)[:, None]; v = v + jnp.sum(w * (tab[:, j0] * (1 - u) + tab[:, j0 + 1] * u).T, 1)
    ex = lambda k: jnp.exp(jnp.clip(g[k] @ MQ(8), -3, 3)); lv = jax.lax.stop_gradient(jnp.interp(ts, gci, jnp.clip(jnp.exp(logA) * 5, 0, 1))); gate = 1 - lv + lv * (.3 + .7 * flow); j = jnp.arange(M.NOISE0, c.n); wn = jax.nn.softmax(-.5 * ((j[None] - fk['place'][:, None]) / .7) ** 2, axis=1)
    H_, Hn = M.tract(c, A, fk['velum'], fk['lat'], None, G['length'] * jnp.ones(len(A)), wn); up = lambda h: jnp.stack([h, .5 * (h + jnp.concatenate([h[1:], h[-1:]]))], 1).reshape(T, -1)
    if half: H_, Hn = up(H_), up(Hn)
    og = c.ACOUSTIC['outGain'] * .33; V = M.spec(v, T); D0 = H_ * V * og + V * c.bar * jnp.exp(G['bar']); BR = (c.aspH * jnp.exp(fr['asp'])[:, None] * ex('ea') + (jnp.exp(fr['nz']) @ NBH) * .5) * H_ * og; BH = c.hfH * jnp.exp(fr['hf'])[:, None] * ex('ea') * H_ * og
    FC = M.fric_colour(c, fr['fc'], fr['pk'], fr['db']) * ex('ef') * (Hn * (jnp.exp(fr['fr'])[:, None] * og * .5) + jnp.exp(fr['fout'])[:, None]); E = .6 * jnp.exp(jnp.clip(g['eq'] @ S.EQB + g['eq2'] @ MQ(25)[7:], -3, 3)); FL = c.floorH * jnp.exp(G['floor']) * ex('el'); o = []
    for key in keys:
        off = jax.random.randint(key, (4,), 0, _NZ.shape[0] - L); n1, n2, n3, n4 = (jax.lax.dynamic_slice(_NZ, (off[j],), (L,)) for j in range(4)); o.append(M.ola((D0 + BR * M.spec(n1 * gate, T) + BH * M.spec(n2 * gate, T) + FC * M.spec(n3 * (1 - .25 * lv * (1 - flow)), T)) * E + M.spec(n4, T) * FL))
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
