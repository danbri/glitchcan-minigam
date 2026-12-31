"""EXPLORATION, not a form of the record: mpc1, but the correction may not turn the last syllable of a statement from falling to rising: if it goes up in mpc1 by more than in p and over 0, its four points become level (or the rise of p).   python3 cap.py <table> <folder of controls.py>      -> <folder>/cap.npy"""
import sys, numpy as np; from arms import *
T, names, X, use = table_of(sys.argv[1]); p, z = [np.load(f'{sys.argv[2]}/{n}.npy') for n in ('p', 'mpc1')]; y = z.copy(); n = 0
for a, b in zip(T.first[:-1], T.first[1:]):
    if not use[a]: continue
    mv, own = z[b - 1, 3] - z[b - 1, 0], max(0, p[b - 1, 3] - p[b - 1, 0])
    if mv > own: y[b - 1] = z[b - 1] - (mv - own) * (np.arange(4) / 3 - .5) - (mv - own) / 2; n += 1 # the start of the syllable stays, its end comes down
print(n, 'of', sum(use[a] for a in T.first[:-1]), 'statements'); np.save(sys.argv[2] + '/cap.npy', y)
