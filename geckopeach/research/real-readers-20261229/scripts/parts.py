"""Table of parts.mjs: level of each part of a voice in some sounds, 14 bands, dB against the vowels of the whole voice.  python3 parts.py <folder> [sounds ...]"""
import sys, os, numpy as np; from measure import ours, spec, B, db, W, V, EDGE, kinds
d = sys.argv[1]; K = sys.argv[2:] or ['V:', 'L', 'N', 'V', 'S', 'F', 'K+', 'HH']; ref = None
print(' ' * 18 + ''.join('%6.1f' % (e / 1000) for e in EDGE[:-1]))
A = {n: ours(f'{d}/{n}') for n in ['all'] + sorted(set(os.listdir(d)) - {'all'})}
S = {n: {i: spec(o['x']) for i, o in O.items()} for n, O in A.items()}
G = {}
for n, O in A.items():
    for i, o in O.items():
        for k, s in enumerate(o['P']):
            for z in kinds(o['P'], k): G.setdefault((z, n), []).append(S[n][i][int(s['t0'] * 500):int(s['t1'] * 500)])
r = db(np.concatenate(G['V:', 'all']).mean(0)[W].sum())
for k in K:
    for n in A: m = np.concatenate(G[k, n]).mean(0); print('%-4s %-13s' % (k, n) + ''.join('%6.1f' % (db(m[b].sum()) - r) for b in B))
