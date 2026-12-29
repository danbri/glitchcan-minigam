"""How long does a discriminator step take here? No training: random weights, the gradient is thrown away.   python3 disctime.py > disctime.txt
Form as in arXiv 2409.02451 and 2405.21069: six 2D networks on log size spectrograms of the wave, windows 64, 128 ... 2048 samples (4 to 128 ms at 16 kHz), hop 1/4 window, least squares loss + feature matching.
Batch 4 x 1.2 s (as in ../g4man/train6.py). Written before the numbers: it decides only the time in the plan. If the two passes together take over 3 s, the pilot of 3,000 steps x 2 seeds x 2 arms does not fit in one night on 4 cores, and the plan must ask for a GPU for the pilot."""
import time, sys, numpy as np, jax, jax.numpy as jnp
WS = (64, 128, 256, 512, 1024, 2048); rng = np.random.default_rng(0); C = int(sys.argv[1]) if len(sys.argv) > 1 else 32
def init(w):
    P = []; c = (2, C, C, 2 * C, 2 * C, 1)
    for a, b in zip(c[:-1], c[1:]): P.append((jnp.asarray(rng.normal(size=(3, 3, a, b)) / (9 * a) ** .5, jnp.float32), jnp.zeros(b)))
    return P
def sg(x, w): h = w // 4; j = jnp.arange((x.shape[1] - w) // h + 1)[:, None] * h + jnp.arange(w); return jnp.log(jnp.abs(jnp.fft.rfft(x[:, j] * jnp.hanning(w))) + 1e-3)
def run(P, x, w):
    s = sg(x, w); f = jnp.broadcast_to(jnp.linspace(-1, 1, s.shape[2]), s.shape); h = jnp.stack([s, f], -1); F = []; n = int(np.log2(w)) - 5
    for k, (a, b) in enumerate(P):
        h = jax.lax.conv_general_dilated(h, a, (2 if k in (1, 3) else 1, 2 if k < n else 1), 'SAME', dimension_numbers=('NHWC', 'HWIO', 'NHWC')) + b
        if k < len(P) - 1: h = jax.nn.leaky_relu(h, .2); F.append(h)
    return h, F
def dl(P, x, y): return sum(jnp.mean((run(p, x, w)[0] - 1) ** 2) + jnp.mean(run(p, y, w)[0] ** 2) for p, w in zip(P, WS)) / 6
def gl(y, P, x):
    o = 0
    for p, w in zip(P, WS): a, fa = run(p, x, w); b, fb = run(p, y, w); o += jnp.mean((b - 1) ** 2) + sum(jnp.mean(jnp.abs(jax.lax.stop_gradient(u) - v)) for u, v in zip(fa, fb)) / len(fa)
    return o / 6
P = [init(w) for w in WS]; x, y = (jnp.asarray(rng.normal(size=(4, 19200)) * .1, jnp.float32) for _ in range(2)); D, G = jax.jit(jax.grad(dl)), jax.jit(jax.grad(gl))
print('values of the discriminator', sum(v.size for v in jax.tree.leaves(P)), 'channels', C); jax.block_until_ready((D(P, x, y), G(y, P, x)))
T = []
for _ in range(5): c0 = time.process_time(); t = time.time(); jax.block_until_ready(D(P, x, y)); u = time.time(); jax.block_until_ready(G(y, P, x)); T.append((u - t, time.time() - u, time.process_time() - c0))
print('median s for a step: discriminator %.2f, gradient to the wave %.2f; CPU time of both %.2f' % tuple(np.median(T, 0)), '| load', open('/proc/loadavg').read().split()[0], 'threads', __import__('os').environ.get('XLA_FLAGS', 'all'))
