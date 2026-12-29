"""The goal of the choice: the middle reader of each kind of recording (VCTK mic2, VCTK mic1, HiFi-TTS), then the mean of the three, half A only. One microphone must not decide.
  python3 goal.py <readers mic2 + HiFi> <readers mic1> <halves.json> <out.json> [half, A]"""
import json, sys, numpy as np; from compare import table, SHOW
a, b, h, out, *half = sys.argv[1:]; half = (half + ['A'])[0]; H = json.load(open(h)); G = {}
for g in 'MF':
    kinds = [[json.load(open(f'{d}/{s}.json')) for s, v in H.items() if v['sex'] == g and v['half'] == half and s[0] == c] for d, c in ((a, 'p'), (b, 'p'), (a, 'h'))]; T = [[table(r) for r in R] for R in kinds]; G[g] = {}
    for k in SHOW:
        m = [np.median([t[k] for t in U] if 0 else [np.median(t[k], 0) for t in U if k in t], 0) for U in T if sum(k in t for t in U) >= 2]
        if m: G[g][k] = np.mean(m, 0).round(1).tolist()
    G[g]['long'] = np.mean([np.median([r['long'] for r in R], 0) for R in kinds], 0).round(1).tolist()
json.dump(G, open(out, 'w'))
