"""The table of hear.py: wrong words, %, paired differences (SE over the texts).   python3 heard.py <hear.json> <texts.json> [new,live ...]"""
import json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../clear-words-20261231/scripts'); from words import clean
J, T = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); one = {'mum': 'mom', 'okay': 'ok', '45': 'forty five'}
def w(s): return ''.join(one.get(v, v) for v in clean(s))
def dist(a, b):
    d = list(range(len(b) + 1))
    for i, x in enumerate(a):
        e = [i + 1]
        for j, y in enumerate(b): e.append(min(d[j] + (x != y), d[j + 1] + 1, e[j] + 1))
        d = e
    return d[-1]
norm = lambda s: [one.get(v, v) for v in clean(s or '')]
for new, live in [p.split(',') for p in sys.argv[3:]] or (('womanask2', 'womanask'), ('manask2', 'manask')):
    I = [i for i in T if i in J[new] and i in J[live]]; n = np.array([len(norm(T[i])) for i in I]); diff = np.array([J[new][i] != J[live][i] for i in I]); print(f'\n{new} less {live}: {len(I)} texts, {n.sum()} words')
    E = {p: {c: np.array([[min(dist(norm(T[i]), norm(h)), len(norm(T[i]))) if ''.join(norm(h)) != ''.join(norm(T[i])) else 0 for h in J[p][i][c]] for i in I], float) for c in J[p][I[0]]} for p in (new, live)}; C = list(E[new])
    for name, S in (('fixed loudness, all', [c for c in C if c[:5] == 'fixed']), *[(f'  {k}', [c for c in C if c[:5] == 'fixed' and k in c]) for k in ('car', 'rain', 'kitchen', 'three')], ('  0 dB', [c for c in C if c[:5] == 'fixed' and c.endswith('_0')]), ('  +6 dB', [c for c in C if c[:5] == 'fixed' and c.endswith('_6')]), ('same loudness first, 0 dB', [c for c in C if c[:4] == 'same']), ('clear', [c for c in C if c[:5] == 'clear'])):
        a, b = [np.mean([E[p][c].mean(1) for c in S], 0) for p in (new, live)]; d = a - b; se = 100 * len(I) ** .5 * d.std(ddof=1) / n.sum(); print(f'{name:28s} new {100 * a.sum() / n.sum():5.1f} live {100 * b.sum() / n.sum():5.1f} | {100 * d.sum() / n.sum():+.1f} ({se:.1f})')
