"""The new pulse for the training copy of the engine (JAX, with gradients): stored curves + the part of a legal LF pulse above them.   python3 trainpulse.py <folder of folds.mjs with dump=1 (rec, no wander)> <folder of dump.mjs rec>
To use in r3net/net3.py engine3: replace M.pulses(...) by foldpulse(...) and drop the old LF term. Constants to learn (g['fold']): [ln rd0, per dB, per semitone, ln hf, ln Ta factor]; start = the man's values.
The test compares with the browser class FoldVoice (scripts/folds.mjs) and checks that values and gradients are finite for all Rd and Ta."""
import json, os, sys
import numpy as np, jax, jax.numpy as jnp
FS = 48000; START = np.array([np.log(.93), -2.77, 6.05, np.log(1.4), 0.], np.float32)
def legal(Rd, ta=1., room=3.):
    """LF parameters that always fit into one period: Te + room x Ta <= 1 (lfShape of tract-core.js with room)."""
    Rd = jnp.clip(Rd, .4, 2.4); Rk = .224 + .118 * Rd; Ra = jnp.maximum(.002, (-.01 + .048 * Rd) * ta); Ra = jnp.maximum(Ra, (.22 * Rd * (1 + Rk) / (Rk * (.5 + 1.2 * Rk)) - 1) / (2 * (1 + Rk) / Rk - room))
    Rg = Rk / 4 * (.5 + 1.2 * Rk) / (.11 * Rd - Ra * (.5 + 1.2 * Rk)); Tp = 1 / (2 * Rg); Te = Tp * (1 + Rk); e = 1 / Ra; sh = jnp.exp(-e * (1 - Te)); D = 1 - sh; low = -(Te - Tp) / 2 + (Ra * (sh - 1) + (1 - Te) * sh) / D; w = np.pi / Tp; s = jnp.sin(w * Te)
    y = jnp.maximum(np.pi * s * low / (2 * Tp), 1e-3); al = jnp.log(y) / (Tp / 2 - Te); return dict(Te=Te, e=e, sh=sh, D=D, al=al, E0=-1 / (s * jnp.exp(al * Te)), w=w)
def hp(fc, n=256):
    m = np.arange(n + 1) - n / 2; k = np.where(m == 0, 1 - 2 * fc / FS, -np.sin(2 * np.pi * fc * m / FS) / np.where(m == 0, 1, np.pi * m)); i = np.arange(n + 1); return k * (.42 - .5 * np.cos(2 * np.pi * i / n) + .08 * np.cos(4 * np.pi * i / n))
def train(gci, Rd, Ee, L, lead, ta=1.):
    """LF train, derivative of the flow; the closure is `lead` s before each instant of gci"""
    t = jnp.arange(L) / FS + lead; k = jnp.clip(jnp.searchsorted(gci, t, side='right') - 1, 0, len(gci) - 2); f = (t - gci[k]) / (gci[k + 1] - gci[k]); P = legal(Rd, ta); u0 = f + P['Te'][k]; j = jnp.where(u0 < 1, k, k + 1); u = jnp.where(u0 < 1, u0, f - 1 + P['Te'][k + 1]); q = {n: v[j] for n, v in P.items()}; uo = jnp.clip(u, 0, 1)
    op = q['E0'] * jnp.exp(q['al'] * uo) * jnp.sin(q['w'] * uo); cl = (-jnp.exp(-q['e'] * jnp.maximum(uo - q['Te'], 0)) + q['sh']) / q['D']; return jnp.where(u <= 0, 0., jnp.where(uo > q['Te'], cl, op)) * Ee[j]
def foldpulse(gci, depth, on, h, c, L, lead=.45e-3, edge=None):
    """depth: closing speed of the stored curves of each pulse (>= 0); on: 1 = voiced; h = hp(24.5 x median pitch); c = the learned constants"""
    T = jnp.diff(gci, append=gci[-1] + .008); m = lambda v: jnp.nanmedian(jnp.where(on > 0, v, jnp.nan)); m = jax.tree_util.Partial(m); dB = jnp.clip(20 * jnp.log10(jnp.maximum(depth, 1e-6) / jax.lax.stop_gradient(m(depth))), -15, 10); st = jnp.clip(12 * jnp.log2(m(T) / T), -8, 8)
    Rd = jnp.exp(c[0] + (c[1] * dB + c[2] * st + (0. if edge is None else edge)) / 100); v = train(gci, Rd, depth, L, lead, jnp.exp(c[4])); N = L + len(h); return jnp.exp(c[3]) * jnp.fft.irfft(jnp.fft.rfft(v, 2 * N) * jnp.fft.rfft(jnp.asarray(h, jnp.float32), 2 * N), 2 * N)[128:128 + L], Rd
if __name__ == '__main__':
    A, B = sys.argv[1:3]
    for i in ('bdl-b0126', 'bdl-b0017'):
        q = json.load(open(f'{B}/{i}.json')); s = np.fromfile(f'{B}/{i}.src.f32', np.float32).reshape(3, -1); p = np.fromfile(f'{A}/{i}.pulse.f32', np.float32); new = p - s[1]; W = np.array(q['W']).reshape(-1, 5); S = np.array(q['shapes']); depth = np.maximum(0, -(W @ S)[:, 128:].min(1)); g = np.array(q['gci']); a = np.array(q['logA']); T = np.diff(g, append=g[-1]); on = (a > -4) & (T < .022); on[-1] = False
        # start and end of a voiced part (as folds.mjs)
        n = len(g); run = np.zeros(n); left = np.zeros(n); 
        for k in range(n): run[k] = (run[k - 1] if k else 0) + 1 if on[k] else 0
        for k in range(n):
            while left[k] < 6 and k + int(left[k]) < n and on[k + int(left[k])]: left[k] += 1
        edge = 7.5 * np.maximum(0, 1 - run / 4) + 8 * np.maximum(0, 1 - left / 4); f0 = 1 / np.sort(T[on])[on.sum() // 2]; h = hp(24.5 * f0); f = lambda c: foldpulse(jnp.asarray(g, jnp.float32), jnp.asarray(depth, jnp.float32), jnp.asarray(on, jnp.float32), h, c, len(p), edge=jnp.asarray(edge, jnp.float32)); v, Rd = f(jnp.asarray(START)); v = np.asarray(v)
        G = jax.grad(lambda c: jnp.sum(f(c)[0] ** 2))(jnp.asarray(START)); print(i, 'against the browser class: error %.1f dB, correlation %.5f; Rd %.2f %.2f %.2f; gradient' % (10 * np.log10(np.sum((v - new) ** 2) / np.sum(new ** 2)), np.corrcoef(v, new)[0, 1], *np.percentile(np.asarray(Rd)[on], (5, 50, 95))), np.asarray(G).round(3))
    R, T_ = np.meshgrid(np.linspace(.3, 2.7, 97), np.exp(np.linspace(-1.6, .7, 47))); R, T_ = R.ravel().astype(np.float32), T_.ravel().astype(np.float32); u = jnp.linspace(0, 1, 201)
    def one(r, t): P = legal(r, t); op = P['E0'] * jnp.exp(P['al'] * u) * jnp.sin(P['w'] * u); cl = (-jnp.exp(-P['e'] * jnp.maximum(u - P['Te'], 0)) + P['sh']) / P['D']; return jnp.where(u > P['Te'], cl, op)
    V = jax.vmap(one)(R, T_); GR = jax.vmap(jax.grad(lambda r, t: jnp.sum(one(r, t) ** 2), (0, 1)))(R, T_); P = jax.vmap(legal)(R, T_); net = np.asarray(jnp.trapezoid(V, u, axis=1)); print('all Rd .3 to 2.7 and Ta x 0.2 to 2: finite', bool(np.isfinite(V).all()), 'gradient finite', bool(all(np.isfinite(g).all() for g in GR)), 'latest closure Te %.3f' % P['Te'].max(), 'largest gradient %.1f' % max(np.abs(g).max() for g in GR), 'largest net flow %.4f (0 = the folds close fully)' % np.abs(net).max())
