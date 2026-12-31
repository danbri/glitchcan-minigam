"""Rule 1 of ../../lift.md: likeness to the ten ARCTIC readers for one set of texts (first letters), two noises together; share of 1000 random choices of the texts over 0.35; difference to the first person, paired. The way of check/scripts/like.py.
python3 like.py <folder of say.mjs> <texts.json> <out.json> <person,person,...> <name=letters> ...      a person can be <folder>:<person>"""
import json, os, sys, numpy as np; sys.path.insert(0, os.environ['R'] + '/natural-20261222/speakers'); from likeness import voice, vec, cen, X, W
TEN = 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split(); A = {s: voice(W + 'real/' + s) for s in TEN}; d, T, out, P = sys.argv[1], json.load(open(sys.argv[2])), sys.argv[3], sys.argv[4].split(','); J = json.load(open(out)) if os.path.exists(out) else {}
for a in sys.argv[5:]:
    name, k = a.split('='); S = [i for i in T if i[0] in k]; rng = np.random.default_rng(8); B = [rng.choice(len(S), len(S)) for _ in range(1000)]; Q = {}
    for p in P: f, n = p.split(':') if ':' in p else (d, p); V = [[vec(f'{f}/{n}/{z}/{i}.wav') for i in S] for z in (3, 4)]; Q[p] = {m: np.mean([[v[m] for v in q] for q in V], 0) for m in X}
    for m in X:
        R = np.array([cen(A[s][m]) for s in TEN]); g = lambda p, k: (R @ cen(Q[p][m][k])).max(); e = {p: np.array([g(p, b) for b in B]) for p in P}
        r = {p: dict(value=round(float(g(p, np.arange(len(S)))), 3), nearest=TEN[int((R @ cen(Q[p][m])).argmax())], over=round(float((e[p] > .35).mean()), 3), less=[round(float((e[P[0]] - e[p]).mean()), 3), round(float((e[P[0]] - e[p]).std()), 3)]) for p in P}; J[f'{name} | {m}'] = r
        print(f'{name} ({len(S)}) {m:10s}', ' | '.join('%s %.3f %s (%.0f %% over)' % (p, q['value'], q['nearest'], 100 * q['over']) for p, q in r.items()), '|', P[0], 'less', ', '.join('%s %+.3f (%.3f)' % (p, *r[p]['less']) for p in P[1:]), flush=True)
    json.dump(J, open(out, 'w'), indent=0)
