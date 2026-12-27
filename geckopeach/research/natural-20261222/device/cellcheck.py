"""Regular and irregular part inside the period (net3.cells), ours minus the man, dB, mean over the periods of V.  python3 cellcheck.py <rec folder> <name> ..."""
import sys, os, glob; H_ = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H_ + '/../r3net', H_ + '/../ctrl']
from net3 import *; import pickle, soundfile as sf
D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb')); R = sys.argv[1]; f = jax.jit(cells); T = 56000; N = 500; S = {}
def get(p, i):
    d = D[i]; g = d['gci']
    if i not in S:
        b = BatchI(dict([(i, d)]), [i], 1, 100, np.random.default_rng(0)); b.crop(i, 0); S[i] = (np.pad(d['pm'].astype(np.float32), (0, N))[:N], np.r_[g, g[-1] + .008 * np.arange(1, N - len(g) + 1)].astype(np.float32)[:N])
    q, G = S[i]; E = np.asarray(f(jnp.asarray(np.pad(sf.read(p)[0], (0, T))[:T], jnp.float32), G, q)); return E[:, q > 0].mean(1)
I = [os.path.basename(p)[:-4] for p in sorted(glob.glob(R + '/man/*.wav'))]; M = np.array([get(f'{R}/man/{i}.wav', i) for i in I]); print('columns: 0-.1, .1-.3, .3-.6, .6-.9, .9-1 of the period; regular | irregular')
def show(n, z): m = z.mean(0); [print('%-14s %4d-%4d' % (n, *CB[b]), ' '.join('%+5.1f' % v for v in m[0, b]), '|', ' '.join('%+5.1f' % v for v in m[1, b])) for b in range(5)]
show('man (re mean)', M - M[:, :1].mean(3, keepdims=True))
for n in sys.argv[2:]: show(n, np.array([get(f'{R}/{n}/{i}.wav', i) for i in I]) - M)
