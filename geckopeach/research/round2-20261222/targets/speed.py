"""How far do the articulators of a voice follow the phone time?   python3 -I speed.py <dir of token tables> <dir of ref.json dirs> <out.json> <set>...
The slope of log T on log D alone cannot say it: a movement that is cut off at the two centres is shorter in short phones also when the speed is constant (sim.py: 0.6 to 0.7). So three numbers of
each voice are compared with a simulated articulator that has the SAME phone times:
  T = median time 20 to 80 %, eT = slope of log T on log D, eA = slope of log |size of the change| on log D (undershoot), one intercept for each pair type and formant, D of the other men as instrument when they exist.
Simulation: critically damped, w = w100 (D / 100 ms)^-a, one target for each phone type. a = 0: constant speed. a = 1: the speed follows the phone time. Best (w100, a) by least squares; the switch
time does not matter for the three numbers when it is constant (15 ms before the boundary). SE of a: bootstrap over sentences of the three measured numbers."""
import os
for _k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(_k, '1')
import json, sys, warnings
import numpy as np
warnings.filterwarnings('ignore'); sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure as M
TW, RW, out = sys.argv[1:4]; MEN = ['bdl', 'rms', 'aew', 'jmk']; T0 = {}
def tok(s):
    if s not in T0: T0[s] = M.pack(M.load(f'{TW}/{s}.json.gz'))
    return T0[s]


def three(t, Z=None):
    """T, eT, eA over the three formants. Z: instrument for D in the order of the changes."""
    gr = np.array([f'{a}{b}' if b in M.GL else f'{a}>{c}' for a, b, c in zip(t['a'], t['b'], t['xp'])]); D, T, A, G, Q = [], [], [], [], []
    for k in range(3):
        g = np.char.add(gr, str(k)); ty = {q: np.nanmedian(np.abs(t['h'][g == q, k, 0])) for q in set(g)}; y = np.array([ty[q] > M.TH[k] for q in g]) & np.isfinite(t['h'][:, k, 0]) & (np.abs(t['h'][:, k, 0]) > .04)  # pair types with a clear change, all their tokens
        D.append(t['D'][y]); T.append(t['h'][y, k, 2]); A.append(np.abs(t['h'][y, k, 0])); G.append(g[y]); Q.append((Z if Z is not None else t['D'])[y])
    D, T, A, G, Q = map(np.concatenate, (D, T, A, G, Q)); return np.array([np.nanmedian(T), M.expo(D, T, G, Q), M.expo(D, A * 100, G, Q)])


def inst(t, s):
    if s not in MEN + ['eng', 'eng135']: return None
    m = [{(a, b): c for a, b, c in zip(tok(u)['xs'], tok(u)['xi'], tok(u)['D'])} for u in MEN if u != s]; return np.array([np.exp(np.mean([np.log(q[k]) for q in m if k in q] or [np.nan])) for k in zip(t['xs'], t['xi'])])


def sim(ref, TG, w100, al, seed=3):
    rng = np.random.default_rng(seed); rows = []
    for r in ref:
        ph = r['phones']; S = [i for i, p in enumerate(ph) if p['p'] in TG]; x = None; mid = lambda i: (ph[i]['t0'] + ph[i]['t1']) / 2; runs = []
        for i in S:
            if runs and runs[-1][-1] == i - 1 and ph[i]['t0'] - ph[i - 1]['t1'] < .02: runs[-1].append(i)
            else: runs.append([i])
        for ru in runs:
            t = np.arange(ph[ru[0]]['t0'], ph[ru[-1]]['t1'], .002); L = np.zeros((len(t), 3)); g = TG[ph[ru[0]]['p']]; x, v, ts = g.copy(), np.zeros(3), t[0]; j0 = 0
            for n in range(len(ru)):  # closed form between the switches
                a = ru[n]; te = ph[a]['t1'] - .015 if n + 1 < len(ru) else 9e9; w = w100 * (max(.02, mid(a) - mid(ru[n - 1])) / .1) ** -al if n else w100; j1 = int(np.searchsorted(t, te)); u = np.r_[t[j0:j1], te if te < 9e8 else t[-1]] - ts
                c1 = x - g; c2 = v + w * c1; e = np.exp(-w * u)[:, None]; y = g + (c1 + c2 * u[:, None]) * e; vv = (c2 - w * (c1 + c2 * u[:, None])) * e; L[j0:j1] = y[:-1]; x, v, ts, j0 = y[-1], vv[-1], te, j1
                if n + 1 < len(ru): g = TG[ph[ru[n + 1]]['p']] + rng.normal(0, .03, 3)
            cen = {i: np.array([np.median(np.interp(ph[i]['t0'] + (ph[i]['t1'] - ph[i]['t0']) * np.linspace(.4, .6, 9), t, L[:, k])) for k in range(3)]) for i in ru}
            for i, k1 in zip(ru, ru[1:]):
                a, b = ph[i], ph[k1]
                if not (a['p'] in M.GL or b['p'] in M.GL): continue
                iw, nw, pv = a['j'] == 0, a['j'] == a['nj'] - 1, ph[i - 1]['p'] if i else 'sil'
                pos = 'toC' if a['p'] in M.VOW else 'init' if iw else 'x'; q = np.arange(mid(i), mid(k1), .002)
                if len(q) < 10: continue
                h = []
                for k in range(3):
                    dl = cen[k1][k] - cen[i][k]; z = [dl, None, None]; y = (np.interp(q, t, L[:, k]) - cen[i][k]) / (dl or 1e-9)
                    if abs(dl) > .04:
                        j = int(np.argmax(y >= .5))
                        if y[j] >= .5:
                            q0 = np.flatnonzero(y[:j + 1] < .2); q1 = np.flatnonzero(y[j:] >= .8)
                            if len(q1): z[2] = 1000 * (q[j + q1[0]] - (q[q0[-1]] if len(q0) else q[0]))
                    h.append(z)
                rows.append(dict(s=r['id'], i=i, a=a['p'], b=b['p'], pos=pos, D=mid(k1) - mid(i), h=h))
    f = lambda v: np.array(v, float); return dict(xs=np.array([r['s'] for r in rows]), xi=np.array([r['i'] for r in rows]), a=np.array([r['a'] for r in rows]), b=np.array([r['b'] for r in rows]), xp=np.array([r['pos'] for r in rows]), D=f([r['D'] for r in rows]), h=f([r['h'] for r in rows]))


WG, AG = (14, 20, 28, 40, 56, 80, 112), (-.5, 0, .5, 1, 1.5); SC = np.array([5., .1, .1]); R = {}
for s in sys.argv[4:]:
    t = tok(s); d = f'{RW}/{s}' if os.path.isdir(f'{RW}/{s}') else f'{RW}/v/{s}'; ref = json.load(open(d + '/ref.json')); TG = {p: np.nanmedian(t['c'][(t['p'] == p) & (t['d'] >= np.median(t['d'][t['p'] == p]))], 0) for p in set(t['p']) if (t['p'] == p).sum() > 3}; TG = {p: v for p, v in TG.items() if np.isfinite(v).all()}
    e = three(t, inst(t, s)); ids = np.array(sorted(set(t['xs']))); rng = np.random.default_rng(5); B = []
    for b in range(40): u = M.take(t, list(rng.choice(ids, len(ids)))); B.append(three(u, inst(u, s)))
    B = np.array(B); K = np.zeros((len(WG), len(AG), 3))
    for a, w in enumerate(WG):
        for b, al in enumerate(AG): q = sim(ref, TG, w, al); K[a, b] = three(q, inst(q, s))
    from scipy.interpolate import RegularGridInterpolator
    I = RegularGridInterpolator((np.log(WG), AG), K); gw, ga = np.meshgrid(np.linspace(np.log(WG[0]), np.log(WG[-1]), 60), np.linspace(AG[0], AG[-1], 81), indexing='ij'); F = I(np.stack([gw, ga], -1))
    def fit(m): c = np.nan_to_num((((F - m) / SC) ** 2).sum(-1), nan=1e9); j = np.unravel_index(c.argmin(), c.shape); return float(np.exp(gw[j])), float(ga[j]), float(c.min() ** .5)
    w, al, res = fit(e); bb = np.array([fit(m)[:2] for m in B])
    R[s] = dict(T=e[0], eT=e[1], eA=e[2], se=[float(x) for x in B.std(0)], w100=w, a=al, a_se=float(bb[:, 1].std()), w100_se=float(bb[:, 0].std()), misfit=res, const_at_w=[float(x) for x in I((np.log(w), 0.))], follow_at_w=[float(x) for x in I((np.log(w), 1.))]); print(s, {k: np.round(v, 2).tolist() for k, v in R[s].items()}, flush=True)
json.dump(R, open(out, 'w'), indent=1)
