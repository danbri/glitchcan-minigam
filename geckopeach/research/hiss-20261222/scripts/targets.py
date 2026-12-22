"""Real range of each sound and the live voices against it.  python3 -I targets.py <levels dir> <out real.json> [names of renders ...]"""
import json, sys
import numpy as np
from levels import ORDER, stat
G = {'men': 'bdl rms aew p311 p334 p345 p360'.split(), 'women': 'slt clb lnh ljm'.split()}
d, out = sys.argv[1:3]; L = lambda n: json.load(open(f'{d}/{n}.json')); o = {}
for g, ns in G.items():
    D = {n: L(n) for n in ns}; o[g] = {'speakers': ns}
    for s in ORDER:
        if s == 'zh': continue
        v = {n: stat(D[n][s])[0] for n in ns if len(D[n].get(s, [])) >= 5}; x = sorted(v.values())
        o[g][s] = {'mean': round(float(np.mean(x)), 2), 'sd': round(float(np.std(x, ddof=1)), 2), 'min': round(x[0], 2), 'max': round(x[-1], 2), 'by': {k: round(a, 1) for k, a in v.items()}}
json.dump(o, open(out, 'w'), indent=0)
for v in sys.argv[3:]:
    g = 'men' if v.startswith('man') else 'women'; D = L(v); print(f'\n{v} against {len(G[g])} {g}\n| sound | real mean | real range | {v} | place |\n|---|---|---|---|---|')
    for s in ORDER:
        if s not in o[g] or not D.get(s): continue
        r = o[g][s]; m, se, n = stat(D[s]); print(f"| {s} | {r['mean']:.1f} | {r['min']:.1f} to {r['max']:.1f} | {m:.1f} +- {se:.1f} ({n}) | {'LOUD %+.1f' % (m - r['max']) if m > r['max'] else 'weak %+.1f' % (m - r['min']) if m < r['min'] else 'inside'} |")
