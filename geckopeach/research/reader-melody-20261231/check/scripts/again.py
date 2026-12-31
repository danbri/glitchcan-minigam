"""The opinion numbers of the record again, with the standard error over the readers.   python3 again.py <score name> <clips.json> <a-b,...>      (ARCTIC: the reader is the first part of the name; also over the sentences)"""
import json, os, sys, numpy as np
f, c, P = sys.argv[1:]; C = json.load(open(c)) if c != '-' else {}; J = {k: json.load(open(f'{f}-{k}.json')) for k in ('uqd', 'sd')}
def mean(d, key):
    G = {}; [G.setdefault(key(i), []).append(v) for i, v in d.items()]; n = np.array([len(v) for v in G.values()]); s = np.array([np.sum(v) for v in G.values()]); m = s.sum() / n.sum(); g = len(n); return m, np.sqrt(g / (g - 1) * ((s - m * n) ** 2).sum()) / n.sum(), g
for p in P.split(','):
    a, b = p.split('-'); o = []
    for k, m, n in (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS')):
        A, B = J[k].get(a, {}), J[k].get(b, {}); d = {i: np.mean(A[i][m]) - np.mean(B[i][m]) for i in A if i in B}
        if not d: continue
        r = lambda i: C[i]['reader'] if C else i.split('-')[0]; x, s, g = mean(d, r); y = np.array(list(d.values())); t = f'{n} {x:+.3f} ({s:.3f} over {g} readers; {y.std(ddof=1) / len(y) ** .5:.3f} over clips; {100 * (y > 0).mean():.0f} % higher)'
        if not C: t += ' (%.3f over sentences)' % mean(d, lambda i: i.split('-')[1])[1]
        o.append(t)
    print(f'{a} - {b}, {len(d)}:', ' | '.join(o))
