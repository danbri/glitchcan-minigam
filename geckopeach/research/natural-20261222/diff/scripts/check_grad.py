"""Gradient of the C kernel (model.py) against autodiff of the same equations (model_xla.py), all inputs; and the time of one step."""
import sys, time
import numpy as np, jax, jax.numpy as jnp
import model as M, model_xla as X
p = sys.argv[1]
T = 30
rng = np.random.default_rng(0)
def loss(mod, c):
    def f(q):
        ext = dict(yglot=q['yg'][0] + 1j * q['yg'][1], yside=q['ys'][0] + 1j * q['ys'][1], ysinus=q['yn'][0] + 1j * q['yn'][1])
        H, Hn = mod.tract(c, jnp.exp(q['la']), q['v'], q['lat'], ext, q['lam'], q['w'])
        return jnp.sum(jnp.asarray(W1) * jnp.log(jnp.abs(H) + 1e-2)) + jnp.sum(jnp.asarray(W2) * jnp.log(jnp.abs(Hn) + 1e-3)) + jnp.sum(jnp.real(H) * jnp.asarray(W2)) * .1
    return f
W1, W2 = rng.normal(size=(T, M.NB)).astype(np.float32), rng.normal(size=(T, M.NB)).astype(np.float32)
sm = lambda s: np.cumsum(rng.normal(size=(2, T, M.NB)), -1).astype(np.float32) * s
q = dict(la=(rng.normal(size=(T, 43)) * .8 + .5).astype(np.float32), v=np.abs(rng.normal(size=T)).astype(np.float32) * .3 + .06, lat=np.abs(rng.normal(size=T)).astype(np.float32) * .3,
         lam=(1 + .05 * rng.normal(size=T)).astype(np.float32), w=np.abs(rng.normal(size=(T, 43 - M.NOISE0))).astype(np.float32), yg=np.abs(sm(.01)), ys=sm(.02), yn=np.abs(sm(.01)))
c1, c2 = M.Const(p), X.Const(p)
v1, g1 = jax.value_and_grad(loss(M, c1))(q)
v2, g2 = jax.value_and_grad(loss(X, c2))(q)
print('value', v1, v2)
for k in q:
    a, b = np.asarray(g1[k]).ravel(), np.asarray(g2[k]).ravel()
    print(k, 'relative error %.2e' % (np.linalg.norm(a - b) / np.linalg.norm(b)), 'norm %.3g' % np.linalg.norm(b))
