"""How well does a network T make the picture for the parts of parts.py?   python3 picerr.py <parts.json> <pitch shift> <name>=<net.npz> ...
For each key (lengths, melody, levels): error in speech (dB), share of the movement not explained, movement and spread of ours over those of the true picture, and the mean error of each kind of sound (dB, low 0-1, middle 1-3, high 3-8 kHz)."""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../text-20261229/scripts']
import numpy as np; from tnet import load, pictures, numbers, inputs, MU, SD
J = json.load(open(sys.argv[1])); J.pop('v07', 0); sh = float(sys.argv[2]); keys = [k for k in next(iter(J.values())) if len(k) == 3]
W = {}
def words(d):
    return d
for a in sys.argv[3:]:
    n, f = a.split('=', 1); P, ab = load(f)
    for k in keys:
        X, Y = {}, {}
        for i, o in J.items():
            q = o[k]; d = dict(W[i]) if i in W else None
            if d is None: import pickle; S = pickle.load(open(os.environ['SAY'], 'rb')); W.update({j: {z: v[z] for z in ('p', 'w', 'phrases', 'pause')} for j, v in S.items()}); d = dict(W[i])
            d.update(t0=[p['t0'] for p in q['phones']], t1=[p['t1'] for p in q['phones']], hz=q['hz'], en=q['en'], dur=q['duration']); x = inputs(d, q['duration'], sh); m = min(len(x[0]), len(q['picture'])); X[i] = (x[0][:m], x[1][:m]); Y[i] = np.array(q['picture'], np.float32)[:m]
        O = pictures(P, X, ab); r = numbers(X, Y, O); print(n, k, r, flush=True)
