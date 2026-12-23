"""ranking.py <work dir>: the chosen ear (mean of near6, near9, fault7, UTMOS22; 0 = real, 1 = ours now) and its parts for each system and each fault, mean +- SE, best first."""
import os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import combo as C
c = ['knn6', 'knn9', 'fault7', '-utmos22']; S = set.intersection(*(set(C.B[m]) for m in c)); O = {s: np.mean([C.B[m][s] for m in c], 0) for s in S}
print('| system | clips | ear | near6 | near9 | fault7 | UTMOS22 |\n|' + '---|' * 7); f = lambda x: '%.2f +- %.2f' % (np.nanmean(x), np.nanstd(x, ddof=1) / np.isfinite(x).sum() ** .5)
G = {}
for s in S: G.setdefault('real speech + ' + s.split('+')[1] if s.startswith('real-') and '+' in s else s, []).append(s)
for n, g in sorted(G.items(), key=lambda q: np.nanmean([np.nanmean(O[s]) for s in q[1]])): print(f"| {n} | {sum(np.isfinite(O[s]).sum() for s in g)} | " + ' | '.join(f(np.concatenate([D[s] for s in g])) for D in [O] + [C.B[m] for m in c]) + ' |')
