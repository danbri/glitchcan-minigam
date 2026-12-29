"""Fit onset.json (labels.py, THE LAG): true starts of the phones from the steps of Kokoro.   python3 onset.py <texts.json> <folder of their Kokoro sounds> <l50.json with al-kokoro.json in k50: the test>
Reference: the aligner of truth.py on Kokoro's sound. Straight line with a robust loss, small ridge. Starts after a silence of 50 ms or more do not count."""
import json, sys, numpy as np
from kok import Kokoro, phrases; import labels as LB; import truth as TR
T = json.load(open(sys.argv[1])); P = phrases(T); K = Kokoro(); al = {s: json.load(open(TR.S + s + '/al.json')) for s in ('bdl', 'rms')}; test = json.load(open(LB._f.replace('onset', 'texts50'))); tr = [i[4:] for i in al['bdl'] if i[4:] not in test and f'rms-{i[4:]}' in al['rms']]; tr = [tr[k] for k in np.random.default_rng(0).choice(len(tr), 250, replace=False)]; F = {}
for s in ('bdl', 'rms'): TR.collect(*TR.speaker(s, tr), F)
M = TR.gmm(F); X = TR.norm({i: TR.feats(f'{sys.argv[2]}/{i}.wav') for i in T}); XX = []; YY = []; G = []
def rows(i, u, d, p, o):
    Q = [z[0] for a in p for w in a['words'] for z in w['phones']]; W = [k for k, w in enumerate(w for a in p for w in a['words']) for _ in w['phones']]; B, x = LB.onset_rows(u, d, Q, W); y = o[1:, 0] - B; ok = np.isfinite(y) & (o[1:, 0] - o[:-1, 1] < .05); return x[ok], y[ok]
for n, i in enumerate(T):
    u = K.units(P[i]); d, f, e = K.front(u); Q = [z[0] for a in P[i] for w in a['words'] for z in w['phones']]; W = [k for k, w in enumerate(w for a in P[i] for w in a['words']) for _ in w['phones']]; o = TR.find(M, X[i], Q, W); x, y = rows(i, u, d, P[i], o); XX.append(x); YY.append(y); G += [n] * len(y)
X = np.concatenate(XX); Y = np.concatenate(YY); G = np.array(G)
def fit(X, Y):
    w = np.ones(len(Y))
    for _ in range(12): A = X.T @ (w[:, None] * X) + 3. * np.eye(X.shape[1]) * np.r_[np.full(13, .3), .001, np.ones(X.shape[1] - 14)]; c = np.linalg.solve(A, X.T @ (w * Y)); r = np.abs(Y - X @ c); w = 1 / np.maximum(r / .012, 1)
    return c
e = np.zeros(len(Y))
for f in range(8): m = G % 8 == f; e[m] = Y[m] - X[m] @ fit(X[~m], Y[~m])
print(len(Y), 'starts of', len(T), 'sentences; base alone: shift %.0f ms, rest %.1f; with the line (cross-validated): shift %.1f, median %.1f, 90 %% %.1f ms' % (1e3 * np.median(Y), 1e3 * np.median(np.abs(Y - np.median(Y))), 1e3 * np.median(e), 1e3 * np.median(np.abs(e)), 1e3 * np.percentile(np.abs(e), 90)))
json.dump(dict(about='start of a phone = start of the last symbol of the phone before + w . features (labels.py onset_rows), s; fitted by onset.py', names=LB.NAMES, w=[round(float(v), 5) for v in fit(X, Y)]), open(LB._f, 'w'))
