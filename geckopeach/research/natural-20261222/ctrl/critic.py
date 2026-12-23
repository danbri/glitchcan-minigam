"""A small critic (real or ours) on log-mel patches of the crops, three resolutions, with the phone of the frame as condition. It acts only through the controls of the engine."""
from net import *
CH = (1, 24, 48, 64, 64); RS = (0, 1, 2)
def init(rng):
    c = lambda i, o, a=3, b=3: jnp.asarray(rng.normal(size=(a, b, i, o)) * 1.4 / (i * a * b) ** .5, jnp.float32); P = []
    for _ in RS: P.append(dict(w=[c(CH[k], CH[k + 1]) for k in range(4)], b=[jnp.zeros(CH[k + 1]) for k in range(4)], o=c(CH[4], 1) * .3, cond=jnp.asarray(rng.normal(size=(NF, CH[2])) * .05, jnp.float32), fb=jnp.zeros((4, CH[1]))))
    return P
def run(P, ms, ph):
    """ms: log-mels (dB) at the 4 resolutions; ph (K, NF) phone features at 10 ms -> list of score maps, list of features"""
    S_, F_ = [], []
    for p, r in zip(P, RS):
        x = ms[r]; h = S.RES[r][2]; x = (x + 30.) / 15.; c = jnp.repeat(ph, 160 // h, 0) if h < 160 else ph; x = x[None, :, :, None]
        for k in range(4):
            st = (1 if k == 0 or (r == 0 and k > 1) else 2, 2); x = jax.lax.conv_general_dilated(x, p['w'][k], st, 'SAME', dimension_numbers=('NHWC', 'HWIO', 'NHWC')) + p['b'][k]
            if k == 1: n = x.shape[1]; q = jax.image.resize(c @ p['cond'], (n, CH[2]), 'nearest'); x = x + q[None, :, None]
            x = jax.nn.leaky_relu(x, .2); F_.append(x)
        S_.append(jax.lax.conv_general_dilated(x, p['o'], (1, 1), 'SAME', dimension_numbers=('NHWC', 'HWIO', 'NHWC')))
    return S_, F_
def d_loss(P, mx, my, ph):
    a, _ = run(P, mx, ph); b, _ = run(P, my, ph); return sum(jnp.mean((u - 1) ** 2) + jnp.mean(v ** 2) for u, v in zip(a, b)) / len(a)
def g_loss(P, mx, my, ph):
    _, fa = run(P, mx, ph); b, fb = run(P, my, ph); return sum(jnp.mean((v - 1) ** 2) for v in b) / len(b), sum(jnp.mean(jnp.abs(jax.lax.stop_gradient(u) - v)) / (jnp.mean(jnp.abs(jax.lax.stop_gradient(u))) + 1e-3) for u, v in zip(fa, fb)) / len(fa)
