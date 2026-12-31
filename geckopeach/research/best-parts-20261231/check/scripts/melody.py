"""Melodies for the controls of the man.   python3 melody.py <melodies.json of melody.mjs> <out.json> <parts.json of parts.py with oto, oxo, x = am_fenrir> <parts.json with oxo, x = am_puck>
o ours, h the older Kokoro network, a their middle; b middle of ours and am_fenrir, c middle of ours and am_puck, t middle of ours and am_michael's own answer for our lengths: these three first moved to the middle and the spread of h (all texts together);
f ours, with the middle and the spread of a; m am_michael's own answer alone, moved as before."""
import json, sys, numpy as np
M, out, P, K = json.load(open(sys.argv[1])), sys.argv[2], json.load(open(sys.argv[3])), json.load(open(sys.argv[4])); st = lambda h: 12 * np.log2(np.maximum(np.asarray(h, float), 40) / 100); hz = lambda s: (100 * 2 ** (np.asarray(s) / 12)).round(3).tolist()
def fill(h, n): h = np.asarray(h, float); on = h > 0; return np.interp(np.arange(n), np.flatnonzero(on), st(h[on]))
M = {i: d for i, d in M.items() if i in P and i in K}; V = {i: np.array(d['o']['voiced'][:len(d['hz']['o'])]) > 0 for i, d in M.items()}; g = lambda k: {i: st(d['hz'][k]) for i, d in M.items()}
size = lambda D: (np.concatenate([D[i][V[i]] for i in D]).mean(), np.mean([D[i][V[i]].std() for i in D]))
def to(D, E): (m, w), (a, b) = size(D), size(E); return {i: a + (D[i] - m) * b / w for i in D}
o, h, a = g('o'), g('h'), g('a'); n = {i: len(o[i]) for i in o}; X = dict(x=to({i: fill(P[i]['oxo']['hz'], n[i]) for i in o}, h), y=to({i: fill(K[i]['oxo']['hz'], n[i]) for i in o}, h), m=to({i: fill(P[i]['oto']['hz'], n[i]) for i in o}, h))
A = dict(b={i: (o[i] + X['x'][i]) / 2 for i in o}, c={i: (o[i] + X['y'][i]) / 2 for i in o}, t={i: (o[i] + X['m'][i]) / 2 for i in o}, f=to(o, a), **X)
for i in M: M[i]['hz'].update({k: hz(v[i]) for k, v in A.items()})
json.dump(M, open(out, 'w')); like = lambda D, E: np.mean([np.corrcoef(D[i][V[i]], E[i][V[i]])[0, 1] for i in D])
for k, D in dict(o=o, h=h, a=a, **A).items(): print(k, 'middle %.2f spread %.2f st' % size(D), 'likeness to ours %.2f, h %.2f, a %.2f, am_michael %.2f' % tuple(like(D, E) for E in (o, h, a, X['m'])))
