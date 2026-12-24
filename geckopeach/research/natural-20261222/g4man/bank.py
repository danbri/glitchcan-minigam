"""The bank of real phones for a network with habits (src/net-voice.js habitsOf).   python3 bank.py <z.pkl of zdata.py> <out.json> [phones of each kind, 120] [--shuffle: the numbers go to other phones of the same kind = a control for the content]
Only training sentences. A row: the n numbers, ln (length / 80 ms), pitch, stress, last of the phrase, code of the neighbours."""
import sys, pickle, json, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0] + '/../ctrl')
from cdata import PHONES
q = pickle.load(open(sys.argv[1], 'rb'))['_']; N = int(sys.argv[3]) if len(sys.argv) > 3 and sys.argv[3].isdigit() else 120; rng = np.random.default_rng(0); X = q['X']; G = {}
for c, p in [('_', '_'), ('N', 'M N NG'), ('G', 'L R W Y'), ('F', 'F V TH DH S Z SH ZH HH'), ('S', 'P T K B D G CH JH DX')]:
    for s in p.split(): G[PHONES.index(s)] = '_NGFSV'.index(c)
key = list(zip(q['ids'], q['k'])); at = {k: j for j, k in enumerate(key)}; nb = lambda j, d: G.get(q['ph'][at[(key[j][0], key[j][1] + d)]], 5) if (key[j][0], key[j][1] + d) in at else 0
# the last 16 values of X: ln length, its square, pitch, slope, pitch squared, stress (3), ini, fin, func, last, el, en, lev, 1
c0 = X.shape[1] - 16; rows, fr = [], [0]
for p in range(len(PHONES)):
    j = np.flatnonzero(q['ph'] == p) if p else np.array([], int); j = np.sort(rng.permutation(j)[:N]); z = q['z'][rng.permutation(j)] if '--shuffle' in sys.argv else q['z'][j]
    rows += [[*map(float, z[i]), X[k, c0], X[k, c0 + 2], X[k, c0 + 6], X[k, c0 + 11], 6. * nb(k, -1) + nb(k, 1)] for i, k in enumerate(j)]; fr.append(len(rows))
json.dump({'n': q['z'].shape[1], 'from': fr, 'rows': [[round(float(v), 4) for v in r] for r in rows]}, open(sys.argv[2], 'w')); print(len(rows), 'phones', 'columns', np.round(np.array(rows)[:, -5:].mean(0), 2), np.round(np.array(rows)[:, -5:].max(0), 2))
