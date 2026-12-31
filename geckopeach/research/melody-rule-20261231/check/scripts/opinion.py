"""Opinion, paired, standard error over the readers; all changed clips, then each kind.   python3 opinion.py <score name[,older score name ...]> <clips.json or arctic or engine> <a-b,a-b>"""
import json, os, sys, numpy as np
N, clips, P = sys.argv[1].split(','), sys.argv[2], [p.split('-') for p in sys.argv[3].split(',')]; U, S = {}, {}
for n in N[::-1]:
    for d, k in ((U, 'uqd'), (S, 'sd')):
        if os.path.exists(f'{n}-{k}.json'): d.update({a: v for a, v in json.load(open(f'{n}-{k}.json')).items() if v})
C = json.load(open(clips)) if clips.endswith('.json') else None; who = lambda i: C[i]['reader'] if C else i.split('-')[0] if clips == 'arctic' else i; kind = lambda i: i[:2] if C else i[0] if clips == 'engine' else 'st'
def g(n, i): return [np.mean(U[n][i]['u'])] + ([np.mean(S[n][i]['u']), np.mean(S[n][i]['q'])] if n in S and i in S[n] else [np.nan] * 2)
for a, b in P:
    if a not in U or b not in U: continue
    I = [i for i in U[a] if i in U[b]]; ch = [i for i in I if kind(i) not in ('yn', 'wh')]
    for t, J in (('changed', ch), *((k, [i for i in I if kind(i) == k]) for k in sorted({kind(i) for i in I}))):
        if len(J) < 3 or (t == 'st' and len(J) == len(ch)): continue
        R = {}
        for i in J: v = np.subtract(g(a, i), g(b, i)); R.setdefault(who(i), []).append([*v, v.mean()])
        d = np.array([v for r in R.values() for v in r]); r = np.array([np.mean(v, 0) for v in R.values()]); print(f'{a} - {b}, {t}, {len(J)} clips, {len(r)} readers: ' + ' | '.join('%+.3f (%.3f)' % v for v in zip(d.mean(0), r.std(0, ddof=1) / len(r) ** .5)))
