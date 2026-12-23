"""attack.py <work dir>: is the gradient useful, and how easily is the measure cheated?  Two clips of the live man, 60 Adam steps on the first N WavLM parts (attack.py <work> <N>).
free: any added wave at -30 dB or -40 dB of the clip. eq: only one smooth static filter (24 bands, +-12 dB). Also the time of one gradient."""
import os, sys, time, glob
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); W = sys.argv[1]
import numpy as np, jax, jax.numpy as jnp, soundfile as sf
import ear
from norm import norm
from harness import mos
P, R = ear.models(); U = mos.get('utmos22', 1); vg = jax.jit(jax.value_and_grad(lambda p, y, m, f: ear.parts(P, R, f(y, p), m)[:N].mean()), static_argnums=3); val = jax.jit(lambda y, m: ear.parts(P, R, y, m))
N = int(sys.argv[2])   # 3: all parts, 2: only near6 and near9
C = np.linspace(0, 1, 24)
def eq(y, g): Y = jnp.fft.rfft(y); f = jnp.arange(len(Y)) / len(Y); mel = jnp.log1p(f * 8000 / 700) / jnp.log1p(8000 / 700); return jnp.fft.irfft(Y * 10 ** (12 * jnp.tanh(jnp.interp(mel, C, g)) / 20), len(y))
def free(db): return lambda y, d: y + d * jnp.minimum(1, jnp.sqrt((y ** 2).mean()) * 10 ** (db / 20) / jnp.sqrt((d ** 2).mean() + 1e-12))
F = {'eq': (eq, .05), 'free -30 dB': (free(-30), 3e-4), 'free -40 dB': (free(-40), 1e-4)}
for p in sorted(glob.glob(W + '/raw/man-now/*.wav'))[:2]:
    x, fs = sf.read(p); y, m = ear.pad(norm(x, fs, 1)); print(os.path.basename(p), 'start', np.round(val(y, m), 2), 'utmos', round(U.score(y), 2), flush=True)
    for n, (f, lr) in F.items():
        q = jnp.zeros(24) if n == 'eq' else 1e-5 * jax.random.normal(jax.random.key(0), y.shape); a = b = 0; vg(q, y, m, f); t = time.process_time()
        for k in range(1, 61): v, g = vg(q, y, m, f); a = .9 * a + .1 * g; b = .99 * b + .01 * g * g; q = q - lr * (a / (1 - .9 ** k)) / (jnp.sqrt(b / (1 - .99 ** k)) + 1e-9)
        t = (time.process_time() - t) / 60 / (len(y) / 16000); z = np.asarray(f(y, q)); print('  ', n, 'after 60 steps', np.round(val(z, m), 2), 'utmos', round(U.score(z), 2), 'gradient: %.2f CPU s per s of speech' % t, flush=True)
        if n == 'eq': print('    filter, dB:', np.round(12 * np.tanh(np.asarray(q)), 1))
        sf.write(f'{W}/attack-{os.path.basename(p)[:-4]}-{n.replace(" ", "")}.-N{N}.wav', z, 16000)
