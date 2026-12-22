"""Tracker error on sound with known formants:  python3 -I tune.py <first> <last> <dir>... [--grid]
<dir>: truth.json, planned.json, 48 kHz WAV (render.mjs --truth, or synth.py). Error = log(tracked / true) in the runs of vowels and /l r w y/ (planner's times), velum shut.
Prints per group: median error, median |error|, share over 15 %, in %. --grid: sets the costs on the mean of the directories (mean |error|, cut at 30 %)."""
import json, os, sys, time
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(k, '1')
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import track as T
SON = set('IY IH EY EH AE AH ER AA AO OW UH UW AW AY OY AX L R W Y'.split())
av = [a for a in sys.argv[1:] if a != '--grid']; a, b, DS = int(av[0]), int(av[1]), av[2:]; SET = []
for d in DS:
    tr = json.load(open(d + '/truth.json')); pl = json.load(open(d + '/planned.json')); D = []
    for i in list(tr)[a:b]:
        x, fs = sf.read(f'{d}/{i}.wav'); x = resample_poly(x, 1, 3) if fs == 48000 else x; runs = []
        for p in pl[i]:
            if p['p'] in SON:
                if runs and abs(runs[-1][1] - p['t0']) < .002: runs[-1][1] = p['t1']
                else: runs.append([p['t0'], p['t1']])
        t = np.array(tr[i]); ts = [np.arange(np.ceil(u / T.HOP), np.floor(v / T.HOP) + 1) * T.HOP for u, v in runs]
        for u in ts:
            if len(u) > 3: q = np.stack([np.interp(u, t[:, 0], t[:, k]) for k in (1, 2, 3, 4)], 1); D.append((x, u, q, np.array([next((p['p'] for p in pl[i] if p['t0'] <= w < p['t1']), '-') for w in u])))
    SET.append(D)
CA = {}
def pol(si, w, o):
    if (si, w, o) not in CA: CA[si, w, o] = [T.poles(x[max(0, int((u[0] - .1) * 16000)):int((u[-1] + .1) * 16000)], u - max(0, int((u[0] - .1) * 16000)) / 16000, w, o) for x, u, q, g in SET[si]]
    return CA[si, w, o]
def ev(par, show=False):
    R = []
    for si, D in enumerate(SET):
        E, G = [], []
        for P, (x, u, q, g) in zip(pol(si, par['win'], par['order']), D): ok = q[:, 3] < .005; E.append(np.log(T.path(P, par) / q[:, :3])[ok]); G.append(g[ok])
        E = np.concatenate(E); G = np.concatenate(G); E = np.where(np.isfinite(E), E, 1)
        if show:
            print(DS[si])
            for nm in ['vowels', 'AO', 'OW', 'IY', 'AE', 'L', 'R', 'W', 'Y']:
                k = ~np.isin(G, list('LRWY')) if nm == 'vowels' else G == nm
                if k.sum() > 20: print(f'  {nm:7}{k.sum():6}', '  '.join(f'F{j + 1} {100 * np.median(E[k, j]):+5.1f} {100 * np.median(np.abs(E[k, j])):5.1f} {100 * np.mean(np.abs(E[k, j]) > .15):5.1f}' for j in range(3)))
        k = np.isin(G, list('LRWY')); m = np.minimum(np.abs(E), .3); R.append((m[k].mean(0) + m[~k].mean(0)) * 50)
    return np.array(R)
P = dict(T.PAR)
if '--grid' in sys.argv:
    for rnd in range(2):
        for k, v in dict(order=(10, 11, 12, 13), win=(.015, .02, .025), bw=(.1, .3, 1), sb=(200, 500, 1500), skip=(.5, 1, 2, 4), ref=(.05, .15, .4, .8), jump=(20, 60, 150)).items():
            r = {u: ev({**P, k: u}) for u in v}; P[k] = min(r, key=lambda u: r[u].sum()); print(k, {u: [round(float(z), 2) for z in q.ravel()] for u, q in r.items()}, '->', P[k], flush=True)
            for c in list(CA):
                if c[1:] != (P['win'], P['order']): del CA[c]
    print(P)
print(np.round(ev(P, True), 2))
