"""Paired differences of folders that gate/score.py has scored (score.json).  python3 pairs.py <root> <a,b,...> <c,d,...>  : mean over the folders a, b ... minus mean over c, d ..., by sentence, ear x 100 and its parts, +- 1 SE; negative = the first group is better
A folder name can have the form v/x+r/x: the mean of two conditions."""
import json, sys, numpy as np
R = sys.argv[1] + '/'
def one(n): J = [json.load(open(R + p + '/score.json')) for p in n.split('+')]; return J
def grp(s): return [j for n in s.split(',') for j in one(n)]
A, B = grp(sys.argv[2]), grp(sys.argv[3]); I = sorted(set.intersection(*[set(j) for j in A + B])); f = lambda G: np.mean([[j[i]['v'][0] for i in I] for j in G], 0) * 100
a, b = f(A), f(B); D = np.c_[a - b, (a - b).mean(1)]; m, s = D.mean(0), D.std(0, ddof=1) / len(I) ** .5
print(f'{sys.argv[2]} - ({sys.argv[3]}): n {len(I)}; ear {a.mean():.1f} against {b.mean():.1f}; ' + ', '.join('%s %+.1f +- %.1f' % q for q in zip(('near6', 'near9', 'fault7', 'utmos', 'EAR'), m, s)) + f'; lower on {(D[:, 4] < 0).sum()}')
