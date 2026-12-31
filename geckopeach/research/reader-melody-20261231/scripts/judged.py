"""Four judges of judge.sh, paired.   python3 judged.py <score name> <a-b,a-b,...>      mean difference (standard error over the clips); then for each kind of text (first two letters of the clip); then which judges count: own4 over wrong and over flat by 2 standard errors"""
import json, os, sys, numpy as np
K = (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS'), ('uqd', 'p808', 'DNSMOS P.808')); f, P = sys.argv[1], [p.split('-') for p in sys.argv[2].split(',')]; J = {k: json.load(open(f'{f}-{k}.json')) for k in ('uqd', 'sd') if os.path.exists(f'{f}-{k}.json')}; K = [k for k in K if k[0] in J]
def d(k, m, a, b, kind=''): x, y = J[k].get(a, {}), J[k].get(b, {}); return np.array([np.mean(x[i][m]) - np.mean(y[i][m]) for i in x if i in y and i.startswith(kind) and m in x[i] and m in y[i]])
s = lambda v: '%+.3f (%.3f)' % (v.mean(), v.std(ddof=1) / len(v) ** .5) if len(v) > 1 else '-'
print('| | clips | ' + ' | '.join(k[2] for k in K) + ' |\n|---|---|' + '---|' * len(K)); N = list(dict.fromkeys(b for p in P for b in p[::-1]))
for n in N: v = [[np.mean(o[m]) for o in J[k].get(n, {}).values()] for k, m, _ in K]; print(f'| `{n}` | {len(v[0])} | ' + ' | '.join('%.3f' % np.mean(q) if q else '-' for q in v) + ' |')
for a, b in P: print(f'| **`{a}` - `{b}`** | {len(d(*K[0][:2], a, b))} | ' + ' | '.join(s(d(k, m, a, b)) for k, m, _ in K) + ' |')
kinds = sorted({i[:2] for i in J['uqd'][N[0]] if i[:2].isalpha()})
if len(kinds) > 1 and not os.environ.get('SHORT'):
    for q in kinds:
        for a, b in P: print(f'| {q}: `{a}` - `{b}` | {len(d(*K[0][:2], a, b, q))} | ' + ' | '.join(s(d(k, m, a, b, q)) for k, m, _ in K) + ' |')
for k, m, n in K:
    if all(x in J[k] for x in ('own4', 'wrong', 'flat')): v = [d(k, m, 'own4', x) for x in ('wrong', 'flat')]; print(n, 'counts' if all(x.mean() > 2 * x.std(ddof=1) / len(x) ** .5 for x in v) else 'does not count')
