"""Checks of rdev.py with the real speech model: (1) a recording against itself gives the floor of the distance and gradient 0, behind each kind of device; (2) the gradient to our wave = the finite difference; (3) no sound from outside the crop; (4) frames stay in place; (5) no filter is one of the test.   python3 gradtest.py"""
import sys, os; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../signal', H_ + '/../r3net', H_ + '/../ctrl']
from hubloss import *
import rdev, soundfile as sf
S0 = '/home/user/wt-diff-dl/signal/'; R = '/home/user/wt-diff-dl/device/rec/'; B, K0 = 2, 120; HB = Hub(S0 + 'hubert/pytorch_model.bin', S0 + 'stats.npz', [7], B, K0); g = lambda n: jnp.asarray(np.stack([sf.read(f'{R}{n}/{i}.wav')[0][8000:27200] for i in ('bdl-b0118', 'bdl-b0120')]), jnp.float32); x, y = g('man'), g('h1'); ok = jnp.ones((B, K0))
def loss(P, y, x, H): a, b = rdev.through(H, y, x); return HB.dist(HB.feats(P, a), jax.lax.stop_gradient(HB.feats(P, b)), ok)[0]
f = jax.jit(jax.value_and_grad(loss, 1)); rng = np.random.default_rng(5)
for j, k in enumerate([None, *rdev.KINDS, 'all']):
    H = jnp.asarray(np.stack([(np.ones(rdev.NF) if k is None else np.prod([q(rng) for q in rdev.KINDS], 0) if k == 'all' else k(rng)).astype(np.complex64) for _ in range(B)])); s, gs = f(HB.P, x, x, H); l, gr = f(HB.P, y, x, H); gr = np.asarray(gr); o = []
    for e, d in ((.0005, gr / np.linalg.norm(gr)), (.05, np.asarray(x - y) / np.linalg.norm(x - y))): u = jnp.asarray(d, jnp.float32) * e; o += [float((gr * d).sum()), float(f(HB.P, y + u, x, H)[0] - f(HB.P, y - u, x, H)[0]) / 2 / e]
    print('%-10s itself %.4f, size of its gradient %.1e | h1 %.4f, gradient size %.3f | along the gradient %.4f, finite difference %.4f | to the recording %.4f, %.4f' % (getattr(k, '__name__', k), s, np.linalg.norm(gs), l, np.linalg.norm(gr), *o), flush=True)
H = jnp.asarray(rdev.draws(rng, B, 0)); z = y.at[1].set(0.); a, _ = rdev.through(H, y, x); b, _ = rdev.through(H, z, x); print('crop 0 with and without sound in crop 1: largest difference', float(abs(a[0] - b[0]).max()))
c = []; L = []
for _ in range(200):
    q = rdev.draw(rng, 0); h = np.fft.irfft(q); e = h ** 2; pk = np.argmax(abs(h)); c.append((pk + 16384) % 32768 - 16384); L.append(20 * np.log10(abs(q[::256]) + 1e-9))
print('place of the largest peak of the answer, ms: 5 50 95 %', np.percentile(np.array(c) / 16, [5, 50, 95]).round(2), '| share of crops without a device', np.mean([np.all(rdev.draw(rng) == 1) for _ in range(2000)]).round(3), '| level at 125 250 500 1000 2000 4000 Hz, SD dB', np.std(np.array(L)[:, [1, 2, 4, 8, 16, 32]], 0).round(1), 'mean', np.mean(np.array(L)[:, [1, 2, 4, 8, 16, 32]], 0).round(1))
