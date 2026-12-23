"""Check: the phone times of the live voice come from the planner, those of the men from the aligner. Here the same aligner gives both.
  python3 -I realign.py <work> <table.json>   (<work>/al/<step>/ref.json from men-20261222/scripts/prep.py align)"""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings; warnings.filterwarnings('ignore')
import numpy as np
from cross import rd
from meas import measure
W, T = sys.argv[1:3]; T = {r['k']: r for r in json.load(open(T))}; O = {}
for c in ('live', 'eng'):
    for r in json.load(open(f'{W}/al/{c}/ref.json')): O.setdefault(c, []).append(measure(rd(f"{W}/st/{c}/{r['id']}.wav"), r['phones']))
    O[c] = {k: np.array([m[k] for m in O[c]], float) for k in O[c][0]}
out = []
for k, r in T.items():
    if k not in O['live']: continue
    M = np.array(list(r['M'].values())); sd = M.std(ddof=1); q = lambda v: (v - M.max()) / sd if v > M.max() else (v - M.min()) / sd if v < M.min() else 0.
    a, b = (np.nanmean(O[c][k]) for c in ('live', 'eng')); out.append((abs(q(a)), k, r['v']['live'], r['bey']['live'], a, q(a), r['v']['eng'], r['bey']['eng'], b, q(b), np.nanstd(O['live'][k]) / len(O['live'][k]) ** .5, M.min(), M.max()))
print('measure | men range | live, planner times (beyond) | live, aligner times (beyond, SE) | eng, real times | eng, aligner times')
for o in sorted(out, reverse=True)[:24]: print('%-12s %.4g..%.4g | %.3g (%+.1f) | %.3g (%+.1f, SE %.2g) | %.3g (%+.1f) | %.3g (%+.1f)' % (o[1], o[11], o[12], o[2], o[3], o[4], o[5], o[10], *o[6:10]))
json.dump([[float(z) if not isinstance(z, str) else z for z in o] for o in sorted(out, reverse=True)], open(os.path.dirname(os.path.abspath(sys.argv[2])) + '/realign.json', 'w'))
