"""The range of real speakers for the direct measures, and the limits.  python3 limits.py <folder with <speaker>/M and <speaker>/T>      writes limits.json, prints each speaker against the others
Rule (README, section 3): each measure (some as ln) is a straight line of ln(median pitch) over the speakers; z = distance from the line in SD of prediction; the speaker under test is left out. M makes the limits, T tests them."""
import sys, os, json, numpy as np, direct as D
LOG = ('spread', 'slope', 'jitter', 'am', 'len', 'level'); K = 3.4; KP = 3.0   # KP: too little pitch movement
def tr(n, v): return np.log(np.maximum(v, 1e-3)) if n in LOG else v
def fit(f, y):
    A = np.stack([np.ones(len(f)), f], 1); b = np.linalg.lstsq(A, y, rcond=None)[0]; r = y - A @ b; return dict(a=float(b[0]), b=float(b[1]), sd=float(np.sqrt((r ** 2).sum() / (len(f) - 2) * (1 + 1 / len(f)))))
def zval(L, n, v, f): f = float(np.clip(f, 85, 230)); return float((tr(n, v) - L[n]['a'] - L[n]['b'] * np.log(f / 140)) / L[n]['sd'])
def bounds(n): return (-KP if n in ('spread', 'slope') else -99 if n == 'line' else -K, K)
def judge(L, v, f):
    """{name: (value, z, low limit, high limit, word)} for the measures v of a set with the median pitch f"""
    o = {}
    for n in D.NAMES:
        if n not in v: continue
        lo, hi = bounds(n)
        if not np.isfinite(v[n]) or not np.isfinite(f): o[n] = (v[n], np.nan, lo, hi, 'not sure: no phones' if n in ('len', 'level') else 'over: not measurable'); continue
        z = zval(L, n, v[n], f); o[n] = (v[n], z, lo, hi, 'low' if z < lo else 'high' if z > hi else 'ok')
    return o
def limit(L, n, z, f): x = L[n]['a'] + L[n]['b'] * np.log(np.clip(f, 85, 230) / 140) + z * L[n]['sd']; return float(np.exp(x) if n in LOG else x)
if __name__ == '__main__':
    W = sys.argv[1].rstrip('/'); S = {s: [list(D.folder(f'{W}/{s}/{k}').values()) for k in 'MT'] for s in sorted(os.listdir(W)) if os.path.isdir(f'{W}/{s}/M')}
    A = [x['id'] for x in json.load(open(D.H + '/../../natural-20261222/ear/sentences.json'))][:20]; S = {s: [[r for i, r in D.folder(f'{W}/{s}/M').items() if i in A], q[1]] for s, q in S.items()}
    pm = D.means([q[0] for q in S.values()]); N = list(S); F = np.log(np.array([D.pitch(S[s][0]) for s in N]) / 140); V = [D.measure(S[s][0], pm) for s in N]; L = {n: fit(F, np.array([tr(n, v[n]) for v in V])) for n in D.NAMES}
    json.dump(dict(rule=dict(K=K, KP=KP), n=len(N), speakers=N, measures=L, phones=pm), open(D.H + '/limits.json', 'w'), indent=0); print('limits at 115 and 190 Hz:'); [print('  %-7s' % n, '  '.join('%6.2f to %6.2f' % tuple(limit(L, n, z, f) if abs(z) < 50 else 0 for z in bounds(n)) for f in (115, 190))) for n in D.NAMES]
    print('\neach speaker on T, limits from the other 17 (z); * = 20 more sentences, used for nothing before\n%-10s' % '' + ' '.join('%6s' % n for n in D.NAMES)); O = {}
    U = {s: [r for i, r in D.folder(f'{W}/{s}/M').items() if i not in A] for s in N if any(i[0] == 'b' for i in D.folder(f'{W}/{s}/T'))}   # 20 more sentences of the speakers that have T20
    for k, s in [(k, s) for k, s in enumerate(N)] + [(N.index(s), s + '*') for s in U]:
        m = np.arange(len(N)) != k; X = U[s[:-1]] if s[-1] == '*' else S[s][1]; p = D.means([S[q][0] for q in N if q != s.strip('*')]); l = {n: fit(F[m], np.array([tr(n, v[n]) for v in V])[m]) for n in D.NAMES}; f = D.pitch(X); j = judge(l, D.measure(X, p), f); O[s] = {n: round(q[1], 2) for n, q in j.items()}; w = [n + ' ' + q[4] for n, q in j.items() if q[4] != 'ok']; F_ = any('not sure' not in q[4] and q[4] != 'ok' for q in j.values()); print('%-4s%5.0f ' % (s, f) + ' '.join('%+6.1f' % q[1] for q in j.values()), ('FAIL ' if F_ else 'pass ') + ', '.join(w), flush=True)
    json.dump(O, open(D.H + '/speakers.json', 'w'))
