"""Which tube and which known person fit her best before any training? The network hears her own sound of the dev sentences (Python engine, drive.py).
  python3 tube.py <hear.npz> <dev.pkl> <out.json> <person:sections ...>"""
import os, sys; os.environ['JAX_PLATFORMS'] = 'cpu'; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../text-20261229/scripts')
from drive import *
f, dev, out, *W = sys.argv[1:]; q = load(f); D = pickle.load(open(dev, 'rb'))['D']; J = {i: Judge(d) for i, d in D.items()}; P = {i: picture(d, Z) for i, d in D.items()}; pool = ThreadPoolExecutor(2); O = json.load(open(out)) if os.path.exists(out) else {}
for w in W:
    p, n = w.split(':'); s = Speaker(q, p, int(n))
    def one(i): y = s.say(D[i], P[i]); return J[i](y) if np.isfinite(y).all() else None
    A = list(pool.map(one, D)); bad = sum(a is None for a in A); O[w] = {**table(w, [a for a in A if a]), 'not_finite': bad}; json.dump(O, open(out, 'w'), indent=1); print(w, 'not finite', bad) if bad else None
