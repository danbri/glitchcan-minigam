"""A of ../../check.md: the table of the test inside recordings again, from the score files; readers as groups (each reader draws with all his recordings, 4000 times).
python3 recount.py <score name> <table prefix> ...      up and sex of the reader are made again from the tables (tables.py)"""
import json, sys, numpy as np; from tables import Table; from columns import full
f = sys.argv[1]; U = json.load(open(f + '-uqd.json')); S = json.load(open(f + '-sd.json')); J = {'UTMOS22': (U, 'u'), 'SCOREQ': (S, 'u'), 'DistillMOS': (S, 'q')}; at = {}
for p in sys.argv[2:]:
    T = Table(p)
    for j, q in enumerate(T.S): at.setdefault(q['id'], []).append((T, j))
E = {}
for c in U['own4']:
    T, j = at[c[3:]][0]; y = full(T, T.first[j], T.first[j + 1]); s = 12 * 0 + y; E[c] = dict(sex=T.g[j], reader=T.S[j]['reader'], up=float(y[-1, -1] - y[-2:].min()), high=float(y[-1, -1] - np.median(y)))
rng = np.random.default_rng(3)
def se(v, r): # readers as groups
    k = np.unique(r); a = np.array([[v[r == i].sum(), (r == i).sum()] for i in k]); b = a[rng.integers(0, len(k), (4000, len(k)))].sum(1); return (b[:, 0] / b[:, 1]).std()
def row(name, a, b, use):
    use = [c for c in use if all(c in J[n][0][x] and J[n][1] in J[n][0][x][c] for n in J for x in (a, b))]; r = np.array([E[c]['reader'] for c in use]); V = [np.array([np.mean(J[n][0][a][c][J[n][1]]) - np.mean(J[n][0][b][c][J[n][1]]) for c in use]) for n in J]; V.append(np.mean(V, 0))
    print(f'| {name}: `{a}` less `{b}` ({len(use)}; {len(set(r))} readers) | ' + ' | '.join('%+.3f (%.3f; %.3f)' % (v.mean(), v.std(ddof=1) / len(v) ** .5, se(v, r)) for v in V) + ' |')
Y = [c for c in E if c[:2] == 'yn']; W = [c for c in E if c[:2] == 'wh']; up = [c for c in Y if E[c]['up'] >= 2]; low = [c for c in Y if E[c]['up'] < 2 and E[c]['high'] < 0]
print('| difference: mean (SE over recordings; over readers) | ' + ' | '.join(J) + ' | mean |\n|---|---|---|---|---|')
for a, b in (('p', 'own4'), ('ask', 'own4'), ('ask', 'p'), ('pfall', 'ask'), ('ownrise', 'own4'), ('ownfall', 'own4'), ('rise2', 'own4'), ('fall2', 'own4'), ('ownrise', 'rise2')):
    if a in U and b in U: row('plain', a, b, Y)
for n, g in (('reader goes up', up), ('reader falls', low)): [row(n, a, b, g) for a, b in (('ownfall', 'ownrise'), ('fall2', 'rise2'), ('fall2', 'own4'), ('rise2', 'own4'), ('ownfall', 'own4')) if a in U and b in U]
for g in 'FM': row(g, 'ownfall', 'ownrise', [c for c in up if E[c]['sex'] == g]); 'ask' in U and row(g, 'ask', 'p', [c for c in Y if E[c]['sex'] == g])
if W and 'r25' in U:
    for a, b in (('p', 'own4'), ('r', 'p'), ('r25', 'p'), ('last1', 'p')): row('question word', a, b, W)
