"""Shared: load scores and ratings, statistics between systems."""
import json, os, numpy as np
from scipy.stats import rankdata
H = os.path.dirname(os.path.abspath(__file__)); NAT = {'2021': 'R'}; SC = json.load(open(H + '/../ear/ear-scale.json')); PART = ['near6', 'near9', 'fault7', 'utmos']
DIRTY = ['2008', '2009', '2010', '2011', '2013', '2016']; CLEAN = ['2020m', '2020s', 'ttsdsA']; CLOSED = ['2012', '2021', '2023', 'ttsdsB']
def load(g, nat=False):
    """system names, MOS, {measure: system mean}; near6 near9 fault7 utmos on the scale of ear x 100 (0 = real, higher = worse), all others raw"""
    L = json.load(open(f'{H}/lists/{g}.json')); J = json.load(open(f'{H}/scores/{g}.json')); V = json.load(open(f'{H}/scores/vary-{g}.json')) if os.path.exists(f'{H}/scores/vary-{g}.json') else {}
    D = {}
    for k, v in J.items():
        s = k.split('/')[1].split('__')[0]; v = {**v, 'utmos': 5 - v['utmos22'], **V.get(k, {})}
        for p in PART: v[p] = 100 * (v[p] - SC[p][0]) / (SC[p][1] - SC[p][0])
        v['ear'] = np.mean([v[p] for p in PART]); D.setdefault(s, []).append(v)
    S = [s for s in L['systems'] if s in D and (nat or g.startswith('ttsds') or s != NAT.get(g, 'A'))]; K = list(D[S[0]][0])
    return S, np.array([L['systems'][s] for s in S]), {k: np.array([np.mean([r[k] for r in D[s] if k in r]) for s in S]) for k in K}
def spear(a, b): a, b = rankdata(a), rankdata(b); return np.corrcoef(a, b)[0, 1] if a.std() and b.std() else np.nan
def pairs(q, m, gap=.25, top=9):
    """share of system pairs in the right order; q: higher = better"""
    d = m[:, None] - m[None]; ok = (d >= gap) & (np.maximum.outer(m, m) <= top); e = q[:, None] - q[None]; return ((e > 0)[ok].mean() + .5 * (e == 0)[ok].mean()) if ok.sum() else np.nan
def boot(f, n, B=2000, seed=1):
    r = np.random.default_rng(seed); return np.array([f([r.integers(0, k, k) for k in n]) for _ in range(B)])
def two(a, s, i):
    """take away the mean of the system and of the sentence"""
    a = np.array(a, float)
    for _ in range(30):
        for k in (s, i): a -= (np.bincount(k, a) / np.maximum(np.bincount(k), 1))[k]
    return a
def inside(g):
    """files of a group: system number, rest of the rating, {measure: rest}; units as in load()"""
    L = json.load(open(f'{H}/lists/{g}.json')); J = json.load(open(f'{H}/scores/{g}.json')); V = json.load(open(f'{H}/scores/vary-{g}.json')); R = []
    for _, s, i, m, _ in L['files']:
        k = f'{g}/{s}__{i}.wav'
        if k in J and k in V and s != NAT.get(g, 'A'):
            v = {**J[k], **V[k], 'utmos': 5 - J[k]['utmos22']}
            for p in PART: v[p] = 100 * (v[p] - SC[p][0]) / (SC[p][1] - SC[p][0])
            v['ear'] = np.mean([v[p] for p in PART]); R.append((s, i, m, v))
    s = np.unique([r[0] for r in R], return_inverse=True)[1]; i = np.unique([r[1] for r in R], return_inverse=True)[1]
    return s, two([r[2] for r in R], s, i), {k: two([r[3][k] for r in R], s, i) for k in R[0][3]}
