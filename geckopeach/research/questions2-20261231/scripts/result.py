"""The table of the test inside recordings.   python3 result.py <score name> <ends.json>      mean difference (SE over the clips; readers as groups give nearly the same)"""
import json, os, sys, numpy as np
f, E = sys.argv[1], json.load(open(sys.argv[2])); J = {}
for k, m, n in (('uqd', 'u', 'UTMOS22'), ('sd', 'u', 'SCOREQ'), ('sd', 'q', 'DistillMOS')):
    if os.path.exists(f'{f}-{k}.json'):
        D = json.load(open(f'{f}-{k}.json')); J[n] = {a: {c: float(np.mean(v[m])) for c, v in d.items() if m in v} for a, d in D.items()}
def d(a, b, use): return [np.array([J[n][a][c] - J[n][b][c] for c in use]) for n in J]
s = lambda v: '%+.3f (%.3f)' % (v.mean(), v.std(ddof=1) / len(v) ** .5)
def table(title, use, P):
    use = [c for c in use if all(c in J[n][a] for n in J for p in P for a in p)]; print(f'\n**{title}, {len(use)} recordings**\n\n| | ' + ' | '.join(J) + ' | mean of these |\n|---|' + '---|' * (len(J) + 1))
    for a, b in P: v = d(a, b, use); print(f'| `{a}` less `{b}` | ' + ' | '.join(map(s, v)) + f' | {s(np.mean(v, 0))} |')
Y = [c for c in E if c[:2] == 'yn']; W = [c for c in E if c[:2] == 'wh']; up = lambda c: E[c]['up']['own4'] >= 2; low = lambda c: E[c]['high']['own4'] < 0 and not up(c)
table('Plain questions', Y, [('p', 'own4'), ('ask', 'own4'), ('ask', 'p'), ('pfall', 'p'), ('pfall', 'ask'), ('ownrise', 'own4'), ('ownfall', 'own4')])
for g in 'FM': table(dict(F='women', M='men')[g], [c for c in Y if E[c]['sex'] == g], [('p', 'own4'), ('ask', 'own4'), ('ask', 'p'), ('pfall', 'ask'), ('ownfall', 'ownrise')])
P = [('ownfall', 'ownrise'), ('ownrise', 'own4'), ('ownfall', 'own4'), ('pfall', 'ask'), ('ask', 'p')]; table('The reader goes up', [c for c in Y if up(c)], P); table('The reader ends under his middle and does not go up', [c for c in Y if low(c)], P)
for n in J: a, b = [np.array([J[n]['own4'][c] for c in Y if f(c)]) for f in (up, low)]; print(n, 'own4, readers that go up less those that fall (other recordings): %+.3f (%.3f)' % (a.mean() - b.mean(), (a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b)) ** .5))
Q = [('p', 'own4'), ('r', 'p'), ('r25', 'p'), ('last1', 'p')]; table('Question words', W, Q); [table(dict(F='women', M='men')[g], [c for c in W if E[c]['sex'] == g], Q) for g in 'FM']
