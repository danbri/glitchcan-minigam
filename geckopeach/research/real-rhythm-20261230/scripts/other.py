"""Proof of section 2: readers whose borders come from our other person, against the mean of the readers with borders from our person of the same sex.
  python3 other.py jobs <jobs.json> <who.json> <folder with our forms> <out jobs.json>      then: SKIP=1 python3 borders.py <out jobs> <phrases> <borders.json>
  python3 other.py table <features.pkl> <who.json> <borders.json>"""
import json, pickle, sys, numpy as np
a = sys.argv[2:]; W = json.load(open(a[1])); ld = lambda d: np.log(np.maximum(d, .01)) - np.log(np.maximum(d, .01)).mean(); US = ('American', 'Canadian')
if sys.argv[1] == 'jobs':
    N, k = [], dict(F=[], M=[])
    for n, i, f, _, _ in json.load(open(a[0])):
        if n[0] != 'p' or W[n]['accent'] not in US: continue
        g = W[n]['sex']; k[g] += [n] * (n not in k[g])
        if k[g].index(n) < 7: N.append([n, i, f, dict(kok=(f"{a[2]}/{'presenthigh' if g == 'F' else 'airhigh'}/{i}", .011)), None])
    json.dump(N, open(a[3], 'w'))
else:
    R, X = pickle.load(open(a[0], 'rb')), json.load(open(a[2]))
    for g in 'FM':
        us = [n for n in R if n[0] == 'p' and W[n]['sex'] == g and W[n]['accent'] in US]; r = dict(same=[], other=[])
        for n in (n for n in X if W[n]['sex'] == g):
            s, o = [], []
            for i, v in X[n].items():
                if not v['kok'] or 'ours' not in R[n].get(i, {}): continue
                m = np.mean([ld(R[u][i]['ours']['dur']) for u in us if u != n and 'ours' in R[u].get(i, {})], 0); s.append(np.corrcoef(ld(R[n][i]['ours']['dur']), m)[0, 1]); o.append(np.corrcoef(ld([q[1] - q[0] for q in v['kok']]), m)[0, 1])
            r['same'].append(np.mean(s)); r['other'].append(np.mean(o))
        print(g, {k: 'lowest %.2f middle %.2f highest %.2f' % (min(v), np.median(v), max(v)) for k, v in r.items()})
