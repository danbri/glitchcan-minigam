"""Likeness with a range: 200 random choices of the texts (with repetition) of a voice; 5, 50 and 95 % for the highest of the ten ARCTIC readers, and to af_heart. Three speaker models as near.py of ../../woman-picture-20261229.
  python3 range.py <out.json> <folder with one folder of wav files for each voice> <af_heart's folder> <voices ...>"""
import json, os, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/speakers'); from likeness import voice, cen, X, W
TEN = 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split(); R = {s: voice(W + 'real/' + s) for s in TEN}; out, d, heart, *N = sys.argv[1:]; A = voice(heart); J = json.load(open(out)) if os.path.exists(out) else {}; rng = np.random.default_rng(0)
for n in N:
    V = voice(d + '/' + n); o = {}
    for k in X:
        a = V[k]; r = {s: cen(R[s][k]) for s in TEN}; S = []; Q = []
        for _ in range(200): c = cen(a[rng.integers(0, len(a), len(a))]); S.append([c @ r[s] for s in TEN]); Q.append(c @ cen(A[k]))
        S = np.array(S); m = [float(cen(a) @ r[s]) for s in TEN]; b = int(np.argmax(m)); o[k] = dict(nearest=TEN[b], value=round(m[b], 3), range=[round(float(v), 3) for v in np.percentile(S.max(1), [5, 95])], over=int((S.max(1) > .35).sum()), all={s: round(v, 3) for s, v in zip(TEN, m)}, af_heart=round(float(cen(a) @ cen(A[k])), 3), af_heart_range=[round(float(v), 3) for v in np.percentile(Q, [5, 95])])
    J[n] = o; print('%-10s' % n, ' | '.join('%s %.2f (%.2f to %.2f; %d of 200 over 0.35)' % (q['nearest'], q['value'], *q['range'], q['over']) for q in o.values()), '| af_heart', *['%.2f' % q['af_heart'] for q in o.values()], flush=True)
json.dump(J, open(out, 'w'), indent=1)
