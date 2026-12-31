"""200 sentences of dev.clean for parity.mjs.   python3 parity.py <table prefix> <m.npy> <numbers.json> <out.json>"""
import json, sys, numpy as np; from arms import *
T, names, X, use = table_of(sys.argv[1]); J = json.load(open(sys.argv[3])); raw = T.today('p'); g = T.g[T.i]; O = []
for a in (.5, 1):
    y = raw.copy()
    for q in 'FM': k = g == q; o = T.o[k] > 0; f = T.width[q] / np.std(raw[k][o]); u = use & k; m = T.o[u] > 0; v = raw[u]; d = v + a * (X[u] @ np.array(J['p'][q])) / f; y[u] = v[m].mean() + v[m].std() / d[m].std() * (d - d[m].mean())
    for j in np.random.default_rng(1).choice([j for j in range(len(T.S)) if T.g[j] in 'FM'], 200, False):
        A, B = T.first[j], T.first[j + 1]; S = T.S[j]; O.append(dict(reading='woman' if T.g[j] == 'F' else 'man', amount=a, s=dict(words=[dict(end=e) for e in S['ends']], syllables=[dict(word=w, accent=int(c)) for w, c in zip(S['of'], T.accent[A:B])]), own=raw[A:B].tolist(), out=y[A:B].tolist()))
json.dump(O, open(sys.argv[4], 'w'))
