"""Corrections for whole expressions, after muscles.py: python3 scripts/sdf-head/poses.py <target folder> <head.json> <out.json> [rounds] [names]
The sum of the single muscles is not exact where many pull at once. Each correction is the change that is left at one expression; it fades with the distance from it."""
import copy, json, sys, numpy as np
from common import *
from muscles import *
EVEN = ('relaxed', 'x:Smile', 'x:Open smile', 'x:Raised brows', 'x:Tight shut eyes')
T = Target(sys.argv[1]); data = json.load(open(sys.argv[2])); rounds = int(sys.argv[4]) if len(sys.argv) > 4 else 2; names = sys.argv[5].split(',') if len(sys.argv) > 5 else ['relaxed', 'x:Smile', 'x:Open smile', 'x:Raised brows', 'x:Tight shut eyes']
bare = copy.deepcopy(data); [bare.pop(k, None) for k in ('moves', 'poses')]; H = Field(bare, True); x0 = H.x.copy(); lock = H.dead | fixed(H); mouth = {k: o for o, k in enumerate(H.name)}[(('mouth',), 0)]; data['poses'] = []; face = 'face (without ears, scalp, neck)'
for name in names:
    P = T.info['poses'][name]; start = posed(H, x0, data, P); H.build(start.copy()); a = report(H, T, name, 12000)[face]
    stay = np.full(len(start), .02); stay[mouth:mouth + 14] = 1; stay[lock] = 1e6; H.x = start.copy(); solve(H, rows(T, name, 6000, 1), rounds, start.copy(), stay, log=lambda *a, **k: None); d = H.x - start; d[lock] = 0; to, sign = mirror(H); even = lambda q: [sum(q) / 2] * 2; d = (d + d[to] * sign) / 2 if name in EVEN else d  # these expressions are the same on both sides
    c = dict(name=name, open=round(P['open'], 4), at={m: [round(v / data['full'][m], 4) for v in (even(q) if name in EVEN else q)] for m, q in P['q'].items() if data['full'].get(m) and max(q) > 1e-3}, moves=[[int(i), round(float(d[i]), 3)] for i in np.nonzero(np.abs(d) / H.unit > .05)[0]]); data['poses'].append(c)
    H.build(posed(H, x0, data, P)); b = report(H, T, name, 12000)[face]; print('%-18s mean %.2f -> %.2f  worst %.1f -> %.1f  numbers %d' % (name, a['mean'], b['mean'], a['worst'], b['worst'], len(c['moves'])), flush=True); json.dump(data, open(sys.argv[3], 'w'), separators=(',', ':'))
