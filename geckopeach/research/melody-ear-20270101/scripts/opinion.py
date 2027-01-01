"""Opinion programs, for the record only.   python3 opinion.py <op> (files of judge.sh: <op>-uqd.json, <op>-sd.json)      differences, SE over the 20 sentences"""
import json, sys, numpy as np
J = {k: json.load(open(f'{sys.argv[1]}-{k}.json')) for k in ('uqd', 'sd')}; SIX = dict(w='a0125 a0185 a0336'.split(), m='a0199 a0368 a0088'.split())
for p in 'wm':
    for a, b in ('MT', 'RT', 'RM'):
        o = []
        for k, m, n in (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS')): v = {i: np.mean(J[k][p + a][i][m]) - np.mean(J[k][p + b][i][m]) for i in J[k][p + b]}; w = np.array(list(v.values())); o.append('%s %+.3f (%.3f), three of the page %+.3f' % (n, w.mean(), w.std(ddof=1) / len(w) ** .5, np.mean([v[i] for i in SIX[p]])))
        print(p, a, 'less', b, ' | '.join(o))
