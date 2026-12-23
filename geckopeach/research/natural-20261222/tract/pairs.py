"""Paired differences of ear.py scores against one version, x 100.  python3 pairs.py <ear json> <base folder name> [second base]"""
import json, sys, os, numpy as np
d = json.load(open(sys.argv[1])); T = {}
for f, v in d.items(): T.setdefault(os.path.basename(os.path.dirname(f)), {})[os.path.basename(f)] = [100 * v[k] for k in ('ear', 'near6', 'near9', 'fault7', 'utmos')]
for b in sys.argv[2:]:
    print('against', b); B = T[b]; p = b.split('.')[0] if '.' in b else None
    for t, v in sorted(T.items(), key=lambda q: np.mean([x[0] for x in q[1].values()])):
        if p and not t.startswith(p + '.'): continue
        I = [i for i in v if i in B]; A = np.array([v[i] for i in I]); D = A - np.array([B[i] for i in I]); s = D.std(0, ddof=1) / len(I) ** .5
        print('%-16s n=%d ear %6.1f | diff %6.1f +- %4.1f | near6 %5.1f near9 %5.1f fault7 %6.1f+-%4.1f utmos %6.1f+-%4.1f' % (t, len(I), A[:, 0].mean(), D[:, 0].mean(), s[0], D[:, 1].mean(), D[:, 2].mean(), D[:, 3].mean(), s[3], D[:, 4].mean(), s[4]))
