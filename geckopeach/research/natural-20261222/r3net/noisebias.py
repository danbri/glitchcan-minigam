"""Does the training loss hear the right quantity of noise? The "recording" is the engine itself (network w574 on training crops) with a KNOWN noise level; our sound has the same tracks, other noise samples, and a level that is wrong by d (ln).
The loss should be lowest at d = 0.   python3 noisebias.py <net.pkl>"""
import pickle, json
from net3 import *
from ctrl import split
c = const(); D = pickle.load(open(W + 'r3net/data-r.pkl', 'rb')); U = json.load(open(W + 'ctrl/usable.json')); tr, _, _ = split(D, U, 400); B, K = 4, 120; mk = [jnp.asarray(m) for m in masks(B, K)]; q = pickle.load(open(sys.argv[1], 'rb')); SH = jax.tree.map(jnp.asarray, q['SH']); Bt = BatchI(D, tr, B, K, np.random.default_rng(4)); V = [-9, -3, -2, -1, -.5, -.25, 0, .25, .5, 1]
@jax.jit
def f(z, key, d, cols, up):
    k = jax.random.split(key, 3); r = net(SH['net'], z['idx'], z['flt'], z['pr'])[:, MG:-MG].reshape(B * K, -1) + up * cols; (x,), _ = engine3(c, r, SH['g'], z['gci'], [k[0]]); s = r + d * cols; fo = OUT.index('fout'); s = s.at[:, fo].set(S.inv(1., 0, 2) * 0 + r[:, fo] + d * cols[fo] / 2.)
    (a, b), _ = engine3(c, s, SH['g'], z['gci'], k[1:]); fl = melfloor(x, B); mx, m1, m2 = (lms(v, fl) for v in (x, a, b)); return jnp.stack([specloss_(mx, m1, mk, z['ok'], K).mean() - 1, edist(mx, m1, m2, mk, z['ok']).mean(), irrloss(a, x, z['gci'], z['pm'])[0]])
bs = [Bt.next() for _ in range(8)]
for nm, cols, up in (('breath bands n0-n4', range(22, 27), 1.), ('hiss outside the lips (fout; raw, ln / 2.7 in the middle)', [OUT.index('fout')], 0.)):
    m = jnp.zeros(29).at[jnp.asarray(list(cols))].set(1.); R = np.array([[np.asarray(f(z, jax.random.PRNGKey(n), v, m, up)) for v in V] for n, z in enumerate(bs)]); R = R.mean(0); print(nm, '\n  d       ', ' '.join('%7.2f' % v for v in V)); [print('  %-8s' % t, ' '.join('%+7.3f' % v for v in (R[:, j] - R[V.index(0), j])), '  lowest at d = %.2f' % V[int(R[:, j].argmin())]) for j, t in enumerate(('present', 'energy', 'irregular'))]
