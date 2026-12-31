"""python3 parity.py <net.pkl> <table prefix> <out.json> <sentences>      the inputs and the melody without chance, for parity.mjs"""
import json, pickle, sys; from net import *; from train import Data
net = pickle.load(open(sys.argv[1], 'rb')); D = Data(sys.argv[2]); w = {k: jnp.asarray(v) for k, v in net['w'].items()}; o = []
for j in np.random.default_rng(3).choice(np.flatnonzero(D.size > 5), int(sys.argv[4]), replace=False): i = np.arange(D.first[j], D.first[j] + D.size[j])[None]; x, _, _, on = D.at(i); y = draw(w, x, on, jax.random.PRNGKey(0), 0., 0.)[0][0]; o.append(dict(rows=x[0].round(4).tolist(), y=np.asarray(y).round(5).tolist()))
json.dump(o, open(sys.argv[3], 'w'))
