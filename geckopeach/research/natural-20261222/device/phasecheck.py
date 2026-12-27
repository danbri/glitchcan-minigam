"""phaseloss.py on whole sentences of V against harm.py.  python3 phasecheck.py <rec folder> <name> ..."""
import sys, os, glob; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../r3net', H_ + '/../ctrl']
from phaseloss import *; import pickle, soundfile as sf
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); R = sys.argv[1]; f = jax.jit(phaseloss); T = 56000; N = 500
for n in sys.argv[2:]:
    o = []
    for p in sorted(glob.glob(R + '/man/*.wav')):
        i = os.path.basename(p)[:-4]; d = D[i]; b = BatchI.__new__(BatchI); g, v = d['gci'], d['vo'] > 0; T0 = np.array([a[1][0] for a in d['al']]); P = [a[0] in VOICED for a in d['al']]; st = np.abs(np.diff(np.log(np.maximum(np.diff(g), 1e-4)))); q = np.zeros(len(g), np.float32)
        for k in range(2, len(g) - 4): q[k] = v[k - 2:k + 4].all() and P[max(0, np.searchsorted(T0, g[k], side='right') - 1)] and st[k - 2:k + 2].max() < .06
        pad = lambda s: jnp.asarray(np.pad(s, (0, T))[:T], jnp.float32); G = np.r_[g, g[-1] + .008 * np.arange(1, N - len(g) + 1)].astype(np.float32)[:N]; o.append([float(z) for z in f(pad(sf.read(f'{R}/{n}/{i}.wav')[0]), pad(sf.read(p)[0]), G, np.pad(q, (0, N))[:N])])
    o = np.array(o); print(n, 'step loss %.4f, place loss %.3f, size of the step of H2: ours %.1f, man %.1f deg' % tuple(o.mean(0)), flush=True)
