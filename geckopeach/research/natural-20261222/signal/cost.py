"""Seconds for one gradient to the wave, for the top layer and the number of crops.  python3 cost.py <hubert.bin> <stats.npz>"""
import time
from hubloss import *
rng = np.random.default_rng(0)
for B in (1, 2, 4):
    for top in (6, 8, 10, 12, 14, 17):
        if B != 2 and top not in (6, 10, 14): continue
        h = Hub(sys.argv[1], sys.argv[2], [top], B, 120); x = jnp.asarray(rng.normal(size=(B, 19200)) * .05, jnp.float32); y = x + .01 * jnp.asarray(rng.normal(size=(B, 19200)), jnp.float32); ok = jnp.ones((B, 120)); f = jax.jit(lambda P, y, x: jax.value_and_grad(lambda y: h.dist(h.feats(P, y), jax.lax.stop_gradient(h.feats(P, x)), ok).sum())(y)); jax.block_until_ready(f(h.P, y, x)); t = time.time(); c = time.process_time()
        for _ in range(3): jax.block_until_ready(f(h.P, y, x))
        print(f'crops {B} top {top}: {(time.time() - t) / 3:.2f} s ({(time.process_time() - c) / 3:.2f} CPU s)', flush=True)
