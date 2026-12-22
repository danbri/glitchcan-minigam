"""Tracker error on engine sound with known formants:  python3 -I tune.py <dir with truth.json> <first> <last> [grid]
Error = log(tracked / true) in the runs of vowels and /l r w y/ (planner's times), velum shut, true F3 under 4 kHz. Prints per group: median error, median |error|, share over 15 %."""
import json, os, sys, itertools, time
for k in ('OMP_NUM_THREADS', 'OPENBLAS_NUM_THREADS'): os.environ.setdefault(k, '1')
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import track as T
SON = set('IY IH EY EH AE AH ER AA AO OW UH UW AW AY OY AX L R W Y'.split())
d, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
tr = json.load(open(d + '/truth.json')); pl = json.load(open(d + '/planned.json')); D = []
for i in list(tr)[a:b]:
    x, fs = sf.read(f'{d}/{i}.wav'); x = resample_poly(x, 1, 3); runs = []
    for p in pl[i]:
        if p['p'] in SON:
            if runs and abs(runs[-1][1] - p['t0']) < .002: runs[-1][1] = p['t1']
            else: runs.append([p['t0'], p['t1']])
    D.append((x, runs, np.array(tr[i]), pl[i]))
def ev(par, show=False):
    E, G = [], []
    for x, runs, t, ph in D:
        for (tt, F) in T.track(x, runs, par):
            if len(tt) < 4: continue
            q = np.stack([np.interp(tt, t[:, 0], t[:, k]) for k in (1, 2, 3, 4)], 1); ok = q[:, 3] < .005
            e = np.log(F / q[:, :3]); g = [next((p['p'] for p in ph if p['t0'] <= u < p['t1']), '-') for u in tt]
            E.append(e[ok]); G += list(np.array(g)[ok])
    E = np.concatenate(E); G = np.array(G); E = np.where(np.isfinite(E), E, 1)
    if show:
        for nm in ['all', 'vowels'] + sorted(SON):
            k = np.ones(len(G), bool) if nm == 'all' else ~np.isin(G, list('LRWY')) if nm == 'vowels' else G == nm
            if k.sum() > 20: print(f'{nm:7}{k.sum():6}', '  '.join(f'F{j + 1} {100 * np.median(E[k, j]):+5.1f} {100 * np.median(np.abs(E[k, j])):5.1f} {100 * np.mean(np.abs(E[k, j]) > .15):5.1f}' for j in range(3)))
    m = np.minimum(np.abs(E), .3); return m.mean(0) * 100
t0 = time.time(); print('present', np.round(ev(T.PAR, True), 2), round(time.time() - t0, 1), 's')
if len(sys.argv) > 4:
    P = dict(T.PAR)
    for rnd in range(2):
        for k, v in dict(win=(.015, .02, .025, .03), order=(9, 10, 11, 12), bw=(.2, .5, 1, 2), ref=(0, .05, .15, .4), jump=(20, 60, 150, 400), skip=(.3, 1, 2, 4)).items():
            r = {u: ev({**P, k: u}) for u in v}; P[k] = min(r, key=lambda u: r[u].sum()); print(k, {u: list(np.round(q, 2)) for u, q in r.items()}, '->', P[k], flush=True)
    print(P)
