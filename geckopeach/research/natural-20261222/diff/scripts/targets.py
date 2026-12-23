"""How much detail must a controller give? Replace the fitted articulator tracks (articulators, velum, lateral port) of a fit in space a by simpler tracks; the fitted sources stay.
  python3 targets.py <js.json> <fit dir> <ref.json> <out dir> <tag of the fit>
lp: Gaussian low-pass, sd 40 ms. ph: one target for each phone (median of its middle half), cosine from centre to centre. lab: the target is the mean of all fits of the SAME phone in the
OTHER sentences (a table without context; a phone that no other sentence has keeps its own). src: one target per phone for the sources too (noise levels, place and colour; pulse level and Rd)."""
import copy, json, os, pickle, sys
import numpy as np, soundfile as sf, jax, jax.numpy as jnp, model as M, synth as S
from scipy.ndimage import gaussian_filter1d as gf
js, fit, ref, out, tag = sys.argv[1:6]; c = M.Const(js); T = 680; K = T // 2 + 2
f = jax.jit(lambda P, g, k: S.synth(c, 'a', P, g, T, k)[0]); B = {**S.ART, **S.COM}; ART = list(S.ART) + ['velum', 'lat']; SRC = [k for k in S.COM if k not in ART]
R = {r['id']: r for r in json.load(open(ref))}; Q = {i: pickle.load(open(f'{fit}/{tag}/{i}.pkl', 'rb')) for i in R if os.path.exists(f'{fit}/{tag}/{i}.pkl')}
def seg(i):  # phones with a silence at both ends and in gaps: (label, t0, t1)
    o = []; t = 0.
    for p in R[i]['phones']:
        if p['t0'] > t + .03: o.append(('_', t, p['t0']))
        o.append((p['p'], p['t0'], p['t1'])); t = p['t1']
    e = Q[i]['dur']; return o + ([('_', t, e)] if e > t + .03 else [])
def tg(v, ss, t):  # median in the middle half of each phone
    a = []
    for _, x, y in ss:
        s = (t >= x + .25 * (y - x)) & (t <= y - .25 * (y - x)); a.append(np.median(v[s], 0) if s.any() else v[np.argmin(abs(t - (x + y) / 2))])
    return np.array(a)
def path(a, ss, t):
    m = np.array([(x + y) / 2 for _, x, y in ss]); j = np.clip(np.searchsorted(m, t) - 1, 0, len(m) - 2); u = np.clip((t - m[j]) / (m[j + 1] - m[j]), 0, 1); u = .5 - .5 * np.cos(np.pi * u)
    return a[j] * (1 - u) + a[j + 1] * u
tk = np.arange(K) * .01; SG = {i: seg(i) for i in Q}; TA = {i: {k: tg(np.asarray(Q[i]['X'][k]), SG[i], tk) for k in ART} for i in Q}
for i, q in Q.items():
    n = int(q['dur'] * 16000); g = jnp.asarray(q['gci'], jnp.float32); X = {k: np.asarray(v) for k, v in q['X'].items()}
    lab = {k: np.array([np.mean([TA[o][k][j] for o in Q if o != i for j, z in enumerate(SG[o]) if z[0] == s[0]] or [TA[i][k][m]]) for m, s in enumerate(SG[i])]) for k in ART}
    for name in ('lp', 'ph', 'lab', 'ph-src'):
        P = copy.deepcopy(q['P'])
        for k in ART: P['t'][k] = S.track(S.inv(gf(X[k], 4) if name == 'lp' else path(lab[k] if name == 'lab' else TA[i][k], SG[i], tk), *B[k][:2]), K)
        if name == 'ph-src':
            for k in SRC: P['t'][k] = S.track(S.inv(path(tg(X[k], SG[i], tk), SG[i], tk), *B[k][:2]), K)
            for k in ('Rd', 'logA'): P['p'][k] = path(tg(P['p'][k], SG[i], q['gci']), SG[i], q['gci']).astype(np.float32)
        y = np.asarray(f(jax.tree.map(jnp.asarray, P), g, jax.random.PRNGKey(99)))[:n]; d = f'{out}/{tag}-{name}'; os.makedirs(d, exist_ok=True); sf.write(f'{d}/{i}.wav', y / max(1, abs(y).max() * 1.02), 16000)
