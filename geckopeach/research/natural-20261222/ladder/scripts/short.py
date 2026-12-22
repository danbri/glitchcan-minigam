"""The short table of the README: the live voice with aligner times (realign.json), the steps from table.json.  python3 -I short.py <table.json> <realign.json>"""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from table import LAB
f = lambda x: '%.3g' % x; q = lambda b: 'in' if abs(b) < .05 else '%+.1f' % b
T = {r['k']: r for r in json.load(open(sys.argv[1]))}; n = 0
print('| | measure | men, range | live voice (SE) | live | mouth + source ours, his timing | only source ours | only mouth ours | only timing and pitch ours |'); print('|' + '---|' * 9)
for j, (d, k, _, _, v, b, _, _, _, _, se, lo, hi) in enumerate(json.load(open(sys.argv[2]))):
    if d < .75: n += 1; continue
    r = T[k]['bey']; p = '%+.1f' % b if k == 'pctV' else 'method' if k in ('shimmer', 'jitter', 'cpps', 'per_mid', 'per_lo', 'noise_coh') else q(r['pros'])
    print(f"| {j+1} | {LAB[k]} | {f(lo)} to {f(hi)} | {f(v)} ({se:.2g}) | {q(b)} | {q(r['eng'])} | {q(r['src'])} | {q(r['env'])} | {p} |")
print(f'\n{n} other measures are inside the range of the men or less than 0.75 SD outside.')
