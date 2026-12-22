"""Controls for the speed exponent and the times:  python3 -I sim.py <dir with ref.json> <outdir> <mode>
No sound: a second-order critically damped articulator goes to one target for each phone (the median centre of that phone type in <tokens>), and writes truth.json for measure.py --truth.
mode const: 40 rad/s always. follow: the speed is proportional to 1 / (time between the two centres), 40 rad/s at 110 ms. Targets switch 15 ms before the boundary (const) or the same share of the time (follow)."""
import json, os, sys, shutil
import numpy as np
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import measure as M
d, out, mode, tok = sys.argv[1:5]; os.makedirs(out, exist_ok=True); ref = json.load(open(d + '/ref.json')); t = M.pack(M.load(tok)); TG = {p: np.nanmedian(t['c'][t['p'] == p], 0) for p in set(t['p'])}; R = {}
rng = np.random.default_rng(3)
for r in ref:
    S = [p for p in r['phones'] if p['p'] in TG]; h = .001; T = np.arange(0, r['phones'][-1]['t1'] + .2, h); x = TG[S[0]['p']].copy() if S else np.zeros(3); v = np.zeros(3); o = []; q = 0; g = x.copy(); w = 40.
    sw = []
    for a, b in zip(S, S[1:]):
        D = (b['t0'] + b['t1'] - a['t0'] - a['t1']) / 2; k = 1 if mode == 'const' else .11 / max(D, .03); sw.append((b['t0'] - .015 / k, TG[b['p']] + rng.normal(0, .03, 3), 40. * k))
    for u in T:
        while q < len(sw) and sw[q][0] <= u: g, w = sw[q][1], sw[q][2]; q += 1
        v = v + h * (w * w * (g - x) - 2 * w * v); x = x + h * v
        o.append([round(float(u), 4), *np.round(np.exp(x), 1), 0])
    R[r['id']] = o[::2]
json.dump(R, open(out + '/truth.json', 'w')); shutil.copy(d + '/ref.json', out + '/ref.json')
