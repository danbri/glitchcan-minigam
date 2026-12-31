"""G of ../../check.md: likeness to the ten ARCTIC readers for parts of my texts, two noises together; and the difference new less live, paired over the texts (1000 draws).   python3 like.py <folder of say.mjs> <texts.json> <out.json> <person,person> ..."""
import json, os, sys, numpy as np; sys.path.insert(0, os.environ['R'] + '/natural-20261222/speakers'); from likeness import voice, cen, X, W
TEN = 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split(); A = {s: voice(W + 'real/' + s) for s in TEN}; d, T = sys.argv[1], json.load(open(sys.argv[2])); I = sorted(T); rng = np.random.default_rng(8); J = {}
short = [i for i in I if i[0] in 'oth' or i in ('x01', 'x02', 'x04', 'x05')]; rest = [i for i in I if i not in short]
SETS = {'all 100 texts': I, 'very short questions': short, 'the other texts': rest, 'statements, longer questions': [i for i in rest if i[0] in 'spwc'], 'paragraphs with a short question': [i for i in I if i[0] == 'q']}
at = {i: k for k, i in enumerate(I)}
for pair in sys.argv[4:]:
    V = {p: [voice(f'{d}/{p}/{n}') for n in (3, 4)] for p in pair.split(',')}
    for name, S in SETS.items():
        S = np.array([at[i] for i in S]); o = []
        for m in X:
            R = np.array([cen(A[s][m]) for s in TEN]); q = {p: np.mean([v[m] for v in V[p]], 0) for p in V}; f = lambda p, k: (R @ cen(q[p][k])).max(); B = [rng.choice(S, len(S)) for _ in range(1000)]; P = pair.split(','); r = {p: (float(f(p, S)), TEN[int((R @ cen(q[p][S])).argmax())], float(np.mean([f(p, b) > .35 for b in B]))) for p in P}; diff = np.array([f(P[0], b) - f(P[1], b) for b in B]); J[f'{pair} | {name} | {m}'] = dict(r, diff=[float(diff.mean()), float(diff.std())]); o.append(m + ' ' + ' '.join('%.3f %s (%.0f %%)' % (r[p][0], r[p][1], 100 * r[p][2]) for p in P) + ' diff %+.3f (%.3f)' % (diff.mean(), diff.std()))
        print(f'{pair} {name} ({len(S)}): ' + ' | '.join(o), flush=True)
json.dump(J, open(sys.argv[3], 'w'), indent=0)
