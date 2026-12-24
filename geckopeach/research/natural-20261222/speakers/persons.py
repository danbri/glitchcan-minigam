"""Voices of a network with scaled persons.  python3 persons.py <ema.pkl> <out.json> name=b50:.5,r51:.5 ...
A voice = a mix of persons; its tube and pitch are the means of the mix (tube: weighted mean of the sections; pitch: weighted geometric mean), so nothing is outside what the network learned (NET.md 9). name=...>50 moves the person to 50 sections along the learned direction of length: (b50 - bdl) + (r51 - r44) + (s39 - s33) + (clb - c35), for one section 1/21 of it; pitch follows by the same rule. name=...@52,98 sets sections and Hz by hand; ^1.08 at the end = pitch x 1.08. gmix: the filters above 7 kHz come from the real speakers only (tools/export-net.py), because a recording played slower has an empty top band (NET.md 15). The four speakers are always in the file."""
import sys, json, pickle, numpy as np
S = '/home/user/wt-diff-dl/r3spk/'; sh = json.load(open(S + 'spk-shift.json')); P = {s: (n, 125.3 * np.exp(.25 * sh[s])) for s, n in dict(bdl=45, rms=48, slt=36, clb=38).items()}
from mdata import SCALED
P |= {c: (n, P[s][1] * o / n) for c, (s, o, n) in SCALED.items()}; spk = pickle.load(open(sys.argv[1], 'rb'))['spk']; O = {}
for a in [f'{s}={s}:1' for s in P if s in ('bdl', 'rms', 'slt', 'clb')] + sys.argv[3:]:
    n, m = a.split('='); m, _, up = m.partition('^'); m, _, by = m.partition('@'); m, _, to = m.partition('>'); w = {k: float(v) for k, v in (q.split(':') for q in m.split(','))}; t = sum(w.values()); assert abs(t - 1) < 1e-6, a; of = m + (' >' + to if to else '') + (' ^' + up if up else '')
    if to:
        k = (float(to) - sum(v * P[q][0] for q, v in w.items())) / 21
        for q, g in (('b50', k), ('bdl', -k), ('r51', k), ('r44', -k), ('s39', k), ('s33', -k), ('clb', k), ('c35', -k)): w[q] = w.get(q, 0) + g
    sec, hz = round(sum(v * P[k][0] for k, v in w.items())), float(np.exp(sum(v * np.log(P[k][1]) for k, v in w.items())))
    if by: sec, hz = int(by.split(',')[0]), float(by.split(',')[1])
    hz *= float(up or 1); b = {}
    for k, v in w.items(): s = SCALED[k][0] if k in SCALED else k; b[s] = b.get(s, 0) + v
    b = {k: max(v, 0) for k, v in b.items()}; b = {k: v / sum(b.values()) for k, v in b.items()}  # no negative weight above 7 kHz
    O[n] = dict(mix=[w.get(s, 0.) for s in spk], gmix=[b.get(s, 0.) for s in spk], sections=sec, pitch=round(hz, 1), of=of)
json.dump(O, open(sys.argv[2], 'w')); [print(n, v['of'], v['sections'], v['pitch']) for n, v in O.items()]
