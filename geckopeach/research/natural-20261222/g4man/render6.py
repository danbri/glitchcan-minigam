"""V (or T20) at the recorded times and pitch, for a network with habits.  python3 render6.py <ema.pkl> <out folder> <val|t20> [z.pkl true|zero|mix]     true: the numbers of the recording itself (only to test how the network follows them); mix: those of other phones of the same kind"""
import os, sys, json, pickle; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net')
from net3 import *
from ctrl import split
from render3 import renderer
from habits import withhabits
import soundfile as sf
S0 = '/home/user/wt-diff-dl/signal/'; q = pickle.load(open(sys.argv[1], 'rb')); D = pickle.load(open(S0 + 'data-rel2.pkl', 'rb')); U = json.load(open(W + 'ctrl/usable.json')); _, va, te = split(D, U, 1); I = dict(val=va, t20=te)[sys.argv[3]]
if len(sys.argv) > 4:
    Z = pickle.load(open(sys.argv[4], 'rb')); m = sys.argv[5]; B = Z['_']; rng = np.random.default_rng(0); D = {i: D[i] for i in I}
    if m == 'zero': Z = {i: 0 * Z[i] for i in I}
    if m == 'mix': Z = {i: np.array([B['z'][rng.choice(np.flatnonzero(B['ph'] == PHONES.index(a[0])))] if a[0] != '_' else 0 * B['z'][0] for a in D[i]['al']], np.float32) for i in I}
    D = withhabits(D, Z)
os.makedirs(sys.argv[2], exist_ok=True); go = renderer(q)
for i in I: sf.write(f'{sys.argv[2]}/{i}.wav', np.clip(go(D[i])[0], -1, 1), 16000)
