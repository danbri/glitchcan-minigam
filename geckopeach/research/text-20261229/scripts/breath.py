"""How much of the "breath" of a recording is only an error of its pulse instants?   python3 breath.py <bdl.pkl of the speakers' data>
bdl's exact instants are moved by chance (median 0.12 / 0.25 / 0.5 ms); then the same measure as in drive.py. Section 5 of the README."""
import sys, pickle
from drive import *
import numpy as np
D = pickle.load(open(sys.argv[1], 'rb')); I = [i for i in D if i[4:] > 'b0148'][:20]; I = I if len(I) == 20 else list(D)[-20:]; r = np.random.default_rng(0)
for m in (0, .12, .25, .5):
    b = [Judge({**D[i], 'gci': np.sort(D[i]['gci'] + r.normal(size=len(D[i]['gci'])) * m / 674.5)}).b for i in I]; print('moved by %.2f ms (median): breath of the recording %.1f dB' % (m, np.mean(b)), flush=True)
