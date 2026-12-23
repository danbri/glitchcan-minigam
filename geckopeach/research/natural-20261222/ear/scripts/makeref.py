"""makeref.py <work dir>: the small reference file of ear.py (ear-ref.npz): PCA of layers 6 and 9, 9000 frames of the seven real speakers, the weights of the fault detector (layer 7, fitted
on all speakers), and the scale. No audio is in the file."""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]
import evalear as V
Q = np.load(W + '/pca.npz'); rng = np.random.default_rng(0); o = {}
for j, l in ((2, 6), (3, 9)):
    X = np.concatenate([V.F['real-' + s]['fr'][j] for s in V.SP]).astype(np.float32); X = X[rng.choice(len(X), 9000, False)]; s = np.abs(X).max(0) / 127; o.update({f'm{l}': Q[f'm{l}'].astype(np.float32), f'V{l}': Q[f'V{l}'].astype(np.float16), f's{l}': s.astype(np.float32), f'b{l}': np.round(X / s).astype(np.int8)})
f = V.ridge([V.X('real-' + s, 7) for s in V.SP], [V.X(s, 7) for s in V.F if V.fam(s) == 'fault' and V.flt(s) not in ('noise20', 'slow')])
b = f(np.zeros((1, 1536)))[0]; w = f(np.eye(1536)) - b; o['w'], o['b'] = w.astype(np.float32), np.float32(b)
np.savez_compressed(os.path.dirname(os.path.abspath(__file__)) + '/../ear-ref.npz', **o); print({k: v.shape for k, v in o.items()})
