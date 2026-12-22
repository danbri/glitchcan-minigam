"""Word errors (% of the words) and UTMOS22 with the SE over sentences (bootstrap, 2000 draws, the same draws for all versions).  python3 wer.py <judges.jsonl> <items.json>"""
import json, os, sys
import numpy as np
sys.path.insert(0, os.path.abspath(os.path.dirname(os.path.abspath(__file__)) + '/../../..'))
from harness.text import edits, normalise
T = {r['id']: r['text'] for r in json.load(open(sys.argv[2]))}; I = list(T); V = {}
for l in open(sys.argv[1]): r = json.loads(l); V[r['j'], r['d'], r['i']] = r['v']
B = np.random.default_rng(1).integers(0, len(I), (2000, len(I))); N = np.array([len(normalise(T[i])) for i in I]); E = {}
def ed(a, b):
    return edits(normalise(a), normalise(b))
for j in ('parakeet-tdt', 'moonshine-base'):
    for d in ('A', 'A2', 'E'): E[j, d] = np.array([ed(T[i], V[j, d, i]) for i in I])
for d in ('A', 'A2', 'E'): E['mean of two', d] = (E['parakeet-tdt', d] + E['moonshine-base', d]) / 2
for j in ('parakeet-tdt', 'moonshine-base', 'mean of two'):
    f = lambda q: (100 * q.sum() / N.sum(), np.std(100 * q[B].sum(1) / N[B].sum(1)))
    print(j, *['%s %.1f +- %.1f' % (d, *f(E[j, d])) for d in ('A', 'A2', 'E')], 'E-A %+.1f +- %.1f' % f(E[j, 'E'] - E[j, 'A']), 'E-A2 %+.1f +- %.1f' % f(E[j, 'E'] - E[j, 'A2']))
U = {d: np.array([V['utmos22', d, i] for i in I]) for d in ('A', 'A2', 'E')}; f = lambda q: (q.mean(), q.std(ddof=1) / len(q) ** .5)
print('utmos22', *['%s %.3f +- %.3f' % (d, *f(U[d])) for d in U], 'E-A %+.3f +- %.3f' % f(U['E'] - U['A']), 'E-A2 %+.3f +- %.3f' % f(U['E'] - U['A2']), '| words', N.sum())
