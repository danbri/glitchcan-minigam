"""Is SH far enough from S? power of 2 to 4 kHz less power of 5.5 to 9.5 kHz in SH, CH, JH and S, middle value for each person, and the distance between SH and S.   python3 sh.py <folder of levels.py> <who.json> <forms ...>"""
import json, os, sys, numpy as np
lev, who, *N = sys.argv[1:]; W = json.load(open(who)); P = lambda v, a, b: 10 * np.log10(sum(10 ** (x / 10) for x in v[a:b]))
def of(S):
    G = {}
    for k, i, n, d, *v in S: G.setdefault(k, []).append(P(v, 5, 7) - P(v, 8, 10))
    g = {k: float(np.median(G[k])) for k in ('S', 'SH', 'CH', 'JH', 'Z') if len(G.get(k, [])) >= 2}; g['SH-S'] = g.get('SH', np.nan) - g.get('S', np.nan); g['CH-S'] = g.get('CH', np.nan) - g.get('S', np.nan); return g
for sex in 'FM':
    for pre in 'pl':
        R = [of(json.load(open(f'{lev}/{s}.json'))['sounds']) for s in W if W[s]['sex'] == sex and s[0] == pre]; print(sex, {'p': 'VCTK', 'l': 'LibriTTS'}[pre], {k: (len(v), *np.quantile(v, [0, .1, .5, .9]).round(1).tolist()) for k in ('S', 'SH', 'CH', 'JH', 'SH-S', 'CH-S') for v in [[r[k] for r in R if k in r and np.isfinite(r[k])]] if v})
for f in N:
    A = json.load(open(f'{lev}/our-{f}.json'))
    for q in A: print(f, {'q': '40 texts', 'r': 'texts of the readers'}[q], {k: round(v, 1) for k, v in of(A[q]['sounds']).items()})
