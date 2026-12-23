"""Voices of a network with scaled persons.  python3 persons.py <ema.pkl> <out.json> name=b50:.5,r51:.5 ...
A voice = a mix of persons; its tube and pitch are the means of the mix (tube: weighted mean of the sections; pitch: weighted geometric mean), so nothing is outside what the network learned (NET.md 9). name=...@52,98 sets sections and Hz by hand. The four speakers are always in the file."""
import sys, json, pickle, numpy as np
S = '/home/user/wt-diff-dl/r3spk/'; sh = json.load(open(S + 'spk-shift.json')); P = {s: (n, 125.3 * np.exp(.25 * sh[s])) for s, n in dict(bdl=45, rms=48, slt=36, clb=38).items()}
from mdata import SCALED
P |= {c: (n, P[s][1] * o / n) for c, (s, o, n) in SCALED.items()}; spk = pickle.load(open(sys.argv[1], 'rb'))['spk']; O = {}
for a in [f'{s}={s}:1' for s in P if s in ('bdl', 'rms', 'slt', 'clb')] + sys.argv[3:]:
    n, m = a.split('='); m, _, by = m.partition('@'); w = {k: float(v) for k, v in (q.split(':') for q in m.split(','))}; t = sum(w.values()); assert abs(t - 1) < 1e-6, a; sec, hz = round(sum(v * P[k][0] for k, v in w.items())), float(np.exp(sum(v * np.log(P[k][1]) for k, v in w.items())))
    if by: sec, hz = int(by.split(',')[0]), float(by.split(',')[1])
    O[n] = dict(mix=[w.get(s, 0.) for s in spk], sections=sec, pitch=round(hz, 1), of=m)
json.dump(O, open(sys.argv[2], 'w')); [print(n, v['of'], v['sections'], v['pitch']) for n, v in O.items()]
