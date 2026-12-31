"""The fixed table of R2: dB to add to the noise of a correction so that the mean level of each hiss is that of the teacher.   python3 table.py <levels.json of levels.py> <out.json> <name in levels.json>=<name of the correction> ..."""
import json, sys, numpy as np
R = json.load(open(sys.argv[1])); T = R['teacher']; o = {}
G = {'S': ['S'], 'SH CH': ['SH', 'CH'], 'F TH': ['F', 'TH'], 'P': ['burst P'], 'T': ['burst T'], 'K': ['burst K'], 'V DH Z ZH': ['voiced hiss']}
for a in sys.argv[3:]:
    n, c = a.split('='); o[c] = {}
    for g, K in G.items(): w = [T[k][8] for k in K]; v = [round(float(np.clip(np.average([T[k][b] - R[n][k][b] for k in K], weights=w), -4, 4)), 1) for b in (1, 2, 3)]; o[c].update({p: v for p in g.split()})
    print(c, o[c])
json.dump(o, open(sys.argv[2], 'w'), indent=0)
