"""Measures of the engine's envelope against the recordings (no judge):  python3 -I tracks.py <work> <base> <out.json> [--n N]
R = base, D = second man at the base's phone times, E = live engine, O = old engine (base bdl only); recorded times and f0. WORLD, 5 ms.
bands: 24 mel bands to 2.5 kHz or to 8 kHz; each signal minus its own mean over the sonorant frames of all sentences (speaker and channel).
lags: DTW lag at each boundary, ms (+ = later than the recording), by class pair.
nodes: RMS distance to R at the phone centres, dB; bias = the part that is the same for all tokens of a phone (shape table); ctx = the
  rest (context, stress, token); r_ctx = correlation of the context part with R's; sd_ctx = its size relative to R's.
move: correlation of the movement part M with R's M, and its size relative to R's; speed = mean RMS change in 5 ms at the boundaries, dB.
level: energy of the class against the vowels, dB. contrast: as research/swap-20261221/scripts/contrast.py, dB."""
import importlib.util, json, os, sys
import numpy as np
from collections import defaultdict
sp = importlib.util.spec_from_file_location('s2', os.path.join(os.path.dirname(os.path.abspath(__file__)), 'swap2.py')); q = importlib.util.module_from_spec(sp); sp.loader.exec_module(q); m = q.m
work, base, out = sys.argv[1:4]; N = int(sys.argv[5]) if len(sys.argv) > 5 else 999
old = os.path.exists(os.path.join(work, base, 'B-old')); need = ['B'] + (['-old', 'B-old'] if old else [])
SIG = {'R': 'R', 'D': 'D', 'E': 'B', **({'O': 'B-old'} if old else {})}
def bank(fmax, n=24):
    c = 2595 * np.log10(1 + m.FREQ / 700); e = np.linspace(2595 * np.log10(1 + 100 / 700), 2595 * np.log10(1 + fmax / 700), n + 2)
    w = np.maximum(0, 1 - np.abs(c[None, :] - e[1:-1, None]) / (e[1] - e[0])); return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
K = lambda p: next(k for k, v in m.CLASSES.items() if p in v)
lag = {s: defaultdict(list) for s in SIG}; nod = {s: [] for s in SIG}; meta = []; mv = {s: defaultdict(list) for s in SIG}; lev = {s: defaultdict(list) for s in SIG}; con = {s: defaultdict(list) for s in SIG}; spd = {s: defaultdict(list) for s in SIG}; son = {s: [] for s in SIG}
wide = np.hanning(81); wide /= wide.sum(); W1 = None
for z, it in enumerate(q.items(work, base, need)):
    if z >= N: break
    if W1 is None: W1, W2 = bank(2500), bank(8000)
    names = []
    for p in it.ph:  # phone name of each node, in the order of nodes()
        names.append(p)
    tn, who = it.nt, []
    for t, k in zip(it.nt, it.nk): who.append('pause' if k == 'pause' else next(p['p'] for p in it.ph if p['t0'] <= t < p['t1'] + 1e-6))
    # closure and release nodes of a stop get different names
    seen = {}
    for i, (t, k) in enumerate(zip(it.nt, it.nk)):
        if k == 'stop':
            f = min(it.n - 1, int(round(t / m.DT))); who[i] += '-rel' if it.M['release'][f] else '-clo'
    for i, w in enumerate(who): meta.append((it.id, w, it.nk[i]))
    Ed = [(p['t0'], K(a['p']) if a else '#', K(p['p'])) for a, p in zip([None] + it.ph[:-1], it.ph)]
    F = {}
    for s, c in SIG.items():
        ls = np.maximum(it.S[c].ls, it.floor) * 4.343; F[s] = (ls @ W1.T, ls @ W2.T)
        e = m.energy(it.S[c].ls)
        for k in list(m.CLASSES) + ['closure', 'release', 'pause']:
            if it.M[k].any(): lev[s][k].append(float(np.mean(np.maximum(e[it.M[k]], -60))))
        d = ls - np.apply_along_axis(lambda v: np.convolve(np.pad(v, 40, mode='edge'), wide, 'valid'), 1, ls)
        for k in ('vow', 'lrwy', 'nas'):
            for b in ((0, 500), (500, 1000), (1000, 2500)):
                fb = (m.FREQ >= b[0]) & (m.FREQ < b[1]); con[s][f'{k} {b[0]}'].append(np.sqrt((d[it.M[k]][:, fb] ** 2).mean(1)))
        son[s].append(F[s][0][it.M['son']]); V = np.stack([F[s][0][np.clip(int(round(t / m.DT)) + np.arange(-2, 3), 0, it.n - 1)].mean(0) for t in it.nt]); nod[s].append(V)
        M = F[s][0] - it.path(V)
        for k in m.CLASSES: mv[s][k].append(M[it.M[k]])
        dl = np.r_[0, np.sqrt((np.diff(F[s][0], axis=0) ** 2).mean(1))]
        if s != 'R': u = (it.dtw(it.S[c], it.S['R']) - np.arange(it.n)) * 5
        for t, a, b in Ed:
            f = min(it.n - 1, int(t / m.DT)); spd[s][a + '>' + b].append(float(dl[max(0, f - 4):f + 5].max()))
            if s != 'R': lag[s][a + '>' + b].append(float(u[f]))
    print(it.id, flush=True)
R_ = lambda x, n=2: round(float(x), n)
res = {'n': len({x[0] for x in meta}), 'lags': {}, 'nodes': {}, 'phones': {}, 'move': {}, 'level': {}, 'contrast': {}, 'speed': {}}
mu = {s: np.concatenate(son[s]).mean(0) for s in SIG}; V = {s: np.concatenate(nod[s]) - mu[s] for s in SIG}
nm = np.array([x[1] for x in meta]); kl = np.array([x[2] for x in meta]); rel = np.array([x[1].endswith('-rel') for x in meta])
PM = {s: np.zeros_like(V[s]) for s in SIG}
for p in set(nm):
    for s in SIG: PM[s][nm == p] = V[s][nm == p].mean(0)
r = lambda a, b: np.sqrt(((a - b) ** 2).mean())
for k in list(m.CLASSES) + ['stop-clo', 'stop-rel']:
    i = (kl == 'stop') & (rel == (k == 'stop-rel')) if k.startswith('stop-') else kl == k
    res['nodes'][k] = {'tokens': int(i.sum()), **{s: {'dist': R_(r(V[s][i], V['R'][i])), 'bias': R_(r(PM[s][i], PM['R'][i])), 'ctx': R_(r(V[s][i] - PM[s][i], V['R'][i] - PM['R'][i])),
        'r_ctx': R_(np.corrcoef((V[s][i] - PM[s][i]).ravel(), (V['R'][i] - PM['R'][i]).ravel())[0, 1]), 'sd_ctx': R_((V[s][i] - PM[s][i]).std() / (V['R'][i] - PM['R'][i]).std())} for s in SIG if s != 'R'}}
for p in sorted(set(nm)):
    i = nm == p
    if i.sum() >= 15: res['phones'][p] = {'tokens': int(i.sum()), **{s: [R_(r(V[s][i], V['R'][i])), R_(r(PM[s][i], PM['R'][i]))] for s in SIG if s != 'R'}, 'bias_E_bands': [R_(x, 1) for x in (PM['E'][i][0] - PM['R'][i][0])], 'bias_D_bands': [R_(x, 1) for x in (PM['D'][i][0] - PM['R'][i][0])]}
for k in m.CLASSES:
    X = {s: np.concatenate(mv[s][k]) for s in SIG}; res['move'][k] = {s: {'r': R_(np.corrcoef(X[s].ravel(), X['R'].ravel())[0, 1]), 'size': R_(X[s].std() / X['R'].std())} for s in SIG if s != 'R'}
for k in lag['E']:
    if len(lag['E'][k]) >= 15: res['lags'][k] = {'n': len(lag['E'][k]), **{s: [R_(np.mean(lag[s][k]), 1), R_(np.std(lag[s][k]), 1)] for s in SIG if s != 'R'}}
for s in SIG:
    if s != 'R': x = np.concatenate([np.array(v) for v in lag[s].values()]); res['lags'].setdefault('all', {})[s] = [R_(x.mean(), 1), R_(x.std(), 1), R_(np.abs(x).mean(), 1)]
for k in spd['R']:
    if len(spd['R'][k]) >= 15: res['speed'][k] = {s: R_(np.mean(spd[s][k])) for s in SIG}
for k in lev['R']: res['level'][k] = {s: R_(np.mean(lev[s][k]) - np.mean(lev[s]['vow']), 1) for s in SIG}
for k in con['R']: res['contrast'][k] = {s: R_(np.mean(np.concatenate(con[s][k]))) for s in SIG}
json.dump(res, open(out, 'w'), indent=1)
