"""The two data files that are gone, made again from data-rel2.pkl.   python3 mkdata.py   -> scratch seeds/data-rel1.pkl (first 3,000 steps with the valve, as k6), seeds/data-r.pkl (control, no release anywhere)
rel1: only releases with a rise of 12 dB or more, each closed by 40 dB, third feature = 1 (../r3net/releases.py at commit 683709705). r: the 23 old features."""
import os, sys, pickle, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net')
from releases import release
W = '/home/user/wt-diff-dl/'; D = pickle.load(open(W + 'r3net/data-rel2.pkl', 'rb')); A, B = {}, {}
for i, d in D.items():
    f = d['flt'][:, :23]; assert np.allclose(d['flt'][:, 23:], release(d['rel'], len(f)))
    r = [[a, t, v, 40.] for a, t, v, h in d['rel'] if h >= 12]; A[i] = {**d, 'rel': r, 'flt': np.concatenate([f, release(r, len(f))], 1)}; B[i] = {k: v for k, v in {**d, 'flt': f}.items() if k != 'rel'}
print(len(D), 'sentences; releases', sum(len(d['rel']) for d in D.values()), '->', sum(len(d['rel']) for d in A.values())); pickle.dump(A, open(W + 'seeds/data-rel1.pkl', 'wb')); pickle.dump(B, open(W + 'seeds/data-r.pkl', 'wb'))
