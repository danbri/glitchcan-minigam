"""What does it cost when a part of the TEACHER's own sound becomes noise with his own size in time and frequency?   python3 chance.py <root of make.mjs + pack.py> <out folder> <ids>
Over a border (Hz) his sound is taken away, and white noise with the sizes of his sound comes in its place: sizes in `bands` numbers at `places` places of each period, as the noise of the form of model.py. Four noises.
none: only the way through the filters (control). Folders: from<border>-<places>x<bands>; -r<likeness>: the noise of a period keeps this part of the noise of the period before (0 to 1).   4th argument: names, all if not there."""
import sys; from model import *; import soundfile as sf
root, out, ids = sys.argv[1:4]; ONLY = sys.argv[4].split(',') if len(sys.argv) > 4 else None; R = np.random.default_rng
def split(x, f0): X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1 / FS); w = np.clip((f - f0 * .92) / (f0 * .16), 0, 1); w = np.sin(np.pi / 2 * w) ** 2; return np.fft.irfft(X * (1 - w), len(x)), np.fft.irfft(X * w, len(x))
def cover(target, n, q, d, bands, HW=80):
    """noise n with the sizes of target: q places (samples), d distances between places"""
    FL = 512 if HW < 200 else 1024; S_ = spread(bands, FL // 2 + 1); Sn = (S_ / S_.sum(1, keepdims=True)).T; db = jnp.concatenate([d[:, :1], d[:, :-1]], 1); N = n.shape[1]; pw = lambda x: jnp.abs(jnp.fft.rfft(pieces(x, q, db, d, HW, FL)[0], axis=-1)) ** 2; t = pw(target); G = 0.; y = n
    s, o = pieces(n, q, db, d, HW, FL); F = jnp.fft.rfft(s, axis=-1)
    for _ in range(4): G = jnp.clip(G + .5 * jnp.log((t @ Sn + 1e-9) / (pw(y) @ Sn + 1e-9)), -9, 9); y = add(jnp.fft.irfft(F * jnp.exp(G @ S_), axis=-1), o, N)
    return y
cover = jax.jit(cover, static_argnums=(4, 5))
def noise(N, g, rho, seed):
    r = R(seed)
    if not rho: return r.standard_normal(N) * .05
    x = r.standard_normal(N); w = r.standard_normal(4000)
    for a, b in zip(g[:-1], g[1:]):
        w = rho * w + (1 - rho ** 2) ** .5 * r.standard_normal(4000); a, b = max(0, int(round(a))), min(N, int(round(b)))
        if b > a: x[a:b] = w[:b - a]
    return x * .05
if __name__ == '__main__':
    for i in ids.split(','):
        d = load(root, i, 'true'); t = d['t'] / 8192; N = len(t); g = d['g'] * FS; T = np.diff(g, append=g[-1] + 140)
        for name, border, K, B, rho in [('none', 2500, 0, 0, 0)] + [(f'from{f}-{K}x{B}' + (f'-r{r_}' if r_ else ''), f, K, B, r_) for f, K, B, r_ in ((2500, 4, 24, 0), (2500, 8, 24, 0), (1000, 4, 24, 0), (4500, 4, 24, 0), (2500, 4, 24, .3), (2500, 4, 24, .6), (2500, 4, 24, .9), (1000, 4, 24, .5), (1000, 4, 24, .8))]:
            if ONLY and name not in ONLY: continue
            lo, hi = split(t, border)
            for z in range(1, 5):
                if K: q = jnp.asarray((g[:, None] + T[:, None] * np.arange(K) / K).ravel()[None], jnp.float32); n = split(noise(N, g, rho, 1000 * z + 7), border)[1]; h = np.asarray(cover(jnp.asarray(hi[None], jnp.float32), jnp.asarray(n[None], jnp.float32), q, jnp.asarray(np.repeat(T / K, K)[None], jnp.float32), B, 80))[0]; h = split(h, border)[1]
                else: h = hi
                os.makedirs(f'{out}/{name}/{z}', exist_ok=True); sf.write(f'{out}/{name}/{z}/{i}.wav', lo + h, FS, subtype='FLOAT')
        print(i, flush=True)
        # PULSES=<folder of corner.mjs>: over the border, pulses of OUR folds and tube with the teacher's size in each period, mixed with the noise. -p<part of the power that is pulses, %>
        if os.environ.get('PULSES'):
            c = np.pad(np.fromfile(f"{os.environ['PULSES']}/true/{i}.cor", np.int16)[LATE:], (0, LATE)).astype(float); v = (d['x'][0] + 2 * c) / 8192; jj = lambda x: jnp.asarray(x[None], jnp.float32)
            for border, parts in ((2500, (30, 60, 100)), (1000, (30, 60, 90))):
                lo, hi = split(t, border); P = split(np.asarray(cover(jj(hi), jj(split(v, border)[1]), jj(g), jj(T), 32, HALFW))[0], border)[1]
                for z in range(1, 5):
                    q = jj((g[:, None] + T[:, None] * np.arange(4) / 4).ravel()); n = split(np.asarray(cover(jj(hi), jj(split(noise(N, g, 0, 1000 * z + 7), border)[1]), q, jj(np.repeat(T / 4, 4)), 24, 80))[0], border)[1]
                    for a in parts: o = f'{out}/from{border}-p{a}/{z}'; os.makedirs(o, exist_ok=True); sf.write(f'{o}/{i}.wav', lo + (a / 100) ** .5 * P + (1 - a / 100) ** .5 * n, FS, subtype='FLOAT')
        # PURE=<folder of corner.mjs>: only pulses, no noise, sizes in 32 or 80 bands; the phase from ours (own) or, in smooth bands, from the teacher (his<bands>)
        if os.environ.get('PURE'):
            c = np.pad(np.fromfile(f"{os.environ['PURE']}/true/{i}.cor", np.int16)[LATE:], (0, LATE)).astype(float); v = (d['x'][0] + 2 * c) / 8192; jj = lambda x: jnp.asarray(x[None], jnp.float32); Tb = np.r_[T[:1], T[:-1]]
            for border, bands, ph in ((1000, 32, 0), (1000, 80, 0), (1000, 32, 16), (1000, 32, 80), (300, 32, 0), (300, 80, 0), (300, 32, 16), (300, 80, 80)):
                lo, hi = split(t, border); w = v.copy()
                if ph:
                    S, o = pieces(jj(w), jj(g), jj(Tb), jj(T), HALFW, 1024); Y, _ = pieces(jj(t), jj(g), jj(Tb), jj(T), HALFW, 1024); S, Y = jnp.fft.rfft(S), jnp.fft.rfft(Y); B_ = spread(ph, 513); X = (Y * jnp.conj(S)) @ (B_ / B_.sum(1, keepdims=True)).T.astype(complex); X = X @ B_.astype(complex); w = np.asarray(add(jnp.fft.irfft(S * X / (jnp.abs(X) + 1e-12)), o, N))[0]
                P = split(np.asarray(cover(jj(hi), jj(split(w, border)[1]), jj(g), jj(T), bands, HALFW))[0], border)[1]; q = f'{out}/pure{border}-{bands}-{f"his{ph}" if ph else "own"}/1'; os.makedirs(q, exist_ok=True); sf.write(f'{q}/{i}.wav', lo + P, FS, subtype='FLOAT')
