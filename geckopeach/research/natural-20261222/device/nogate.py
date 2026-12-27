"""m0 with one part of the old engine: python3 nogate.py <net.pkl> <out.pkl> [gate|noise a.pkl]    gate: the breath bands follow the air flow again, with the same mean size; noise: breath bands 6 dB weaker"""
import sys, pickle, numpy as np
q = pickle.load(open(sys.argv[1], 'rb')); g = q['SH']['g']; ga = np.asarray(g['ga'])
if sys.argv[3] == 'gate': flow = np.log([.35, .3, .3, .3, .35, .5, .75, .95, 1., .9, .65, .45]); g['ga'] = np.stack([flow + .5 * np.log((np.exp(2 * v)).mean() / np.exp(2 * flow).mean()) for v in ga]).astype(np.float32)
if sys.argv[3] == 'noise': g['ga'] = ga - np.log(2).astype(np.float32)
pickle.dump(q, open(sys.argv[2], 'wb'))
