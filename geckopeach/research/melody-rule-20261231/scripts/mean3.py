"""Mean of UTMOS22, SCOREQ and DistillMOS, paired.   python3 mean3.py <score name> <a-b,...>      also for the statements, lists and paragraphs alone (in the questions the arms are p)"""
import json, sys, numpy as np
f, P = sys.argv[1], [p.split('-') for p in sys.argv[2].split(',')]; U, S = [json.load(open(f'{f}-{k}.json')) for k in ('uqd', 'sd')]
g = lambda n, i: (np.mean(U[n][i]['u']) + np.mean(S[n][i]['u']) + np.mean(S[n][i]['q'])) / 3
for a, b in P:
    for t, I in (('all', [i for i in U[a] if i in U[b]]), ('statements, lists, paragraphs', [i for i in U[a] if i in U[b] and i[:2] not in ('yn', 'wh')])): v = np.array([g(a, i) - g(b, i) for i in I]); print(f'{a} - {b}, {t}, {len(v)}: {v.mean():+.3f} ({v.std(ddof=1) / len(v) ** .5:.3f})')
