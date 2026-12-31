"""G: the very short questions of the woman with a weaker lift (lowest place not under -1.5 in place of 0), likeness, paired.   python3 weak.py <texts> <weak folder> <folder of say.mjs>"""
import json, os, sys, glob, numpy as np; sys.path.insert(0, os.environ['R'] + '/natural-20261222/speakers'); from likeness import voice, vec, cen, X, W
TEN = 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split(); A = {s: voice(W + 'real/' + s) for s in TEN}; T = json.load(open(sys.argv[1])); rng = np.random.default_rng(8)
def get(d, p): V = [[vec(f'{d}/{p}/{n}/{i}.wav') for i in T] for n in (3, 4)]; return {m: np.mean([[v[m] for v in q] for q in V], 0) for m in X}
Q = dict(weak=get(sys.argv[2], 'womanask2'), new=get(sys.argv[3], 'womanask2'), live=get(sys.argv[3], 'womanask'), older=get(sys.argv[3], 'womandrift'))
for m in X: R = np.array([cen(A[s][m]) for s in TEN]); f = lambda p, k: (R @ cen(Q[p][m][k])).max(); a = np.arange(len(T)); B = [rng.choice(a, len(a)) for _ in range(500)]; print(m, {p: round(float(f(p, a)), 3) for p in Q}, 'weak less new %+.3f (%.3f)' % (np.mean([f('weak', b) - f('new', b) for b in B]), np.std([f('weak', b) - f('new', b) for b in B])))
