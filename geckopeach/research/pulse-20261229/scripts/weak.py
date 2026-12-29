"""What kind of irregularity is in the weak voice? All voiced frames of the tracker, by loudness against the loud part of the sentence.   python3 weak.py <name>=<glob> ...
irr of three bands (dB), beat of the irregular part, change of period (%) and strength (dB) from pulse to pulse, share of frames more like two periods before than one."""
import glob, sys
import numpy as np, soundfile as sf
from multiprocessing import Pool
from regular import one, sd
BIN = [(-4, 9), (-8, -4), (-12, -8), (-16, -12), (-22, -16)]
def weak(xs, pool=None):
    O = {b: dict(n=0, low=[], mid=[], high=[], bm=[], bh=[], two=[], per=[], amp=[], up=[]) for b in BIN}
    for F, S in (pool.map if pool else map)(one, xs):
        if not F: continue
        mx = np.percentile([r['e'] for r in F], 95); L = lambda e: 10 * np.log10(e / mx + 1e-9)
        for r in F:
            b = next((b for b in BIN if b[0] <= L(r['e']) < b[1]), None)
            if b is None or not r['v']: continue
            o = O[b]; o['n'] += 1; [o[k].append(r['irr'][k, 1]) for k in ('low', 'mid', 'high')]; o['bm'].append(r['beat', 'mid']); o['bh'].append(r['beat', 'high']); o['two'].append(r['r2'] > r['r'] + .1)
        for s in S:
            l = L(s[:, 5])
            for i in range(1, len(s) - 1):
                b = next((b for b in BIN if b[0] <= l[i] < b[1]), None)
                if b is not None and s[i - 1:i + 2, 2].min() > .5: [O[b][k].append((v[i] - .5 * (v[i - 1] + v[i + 1])) * (2 / 3) ** .5) for k, v in (('per', np.log(s[:, 1])), ('amp', s[:, 3]), ('up', s[:, 4]))]
    d = lambda q: 10 * np.log10(1 / np.clip(np.median(q), .02, .999) - 1) if len(q) > 9 else np.nan
    return {b: [o['n'], d(o['low']), d(o['mid']), d(o['high']), 2 * abs(np.mean(o['bm'])), 2 * abs(np.mean(o['bh'])), 100 * sd(o['per']), sd(o['amp']), sd(o['up']), np.mean(o['two']) * 100] if o['n'] > 9 else [o['n']] + [np.nan] * 9 for b, o in O.items()}
if __name__ == '__main__':
    with Pool(3) as p:
        for a in sys.argv[1:]:
            n, g = a.split('=', 1); W = weak([sf.read(f)[0] for f in sorted(glob.glob(g))], p); print('%-10s loudness    n    low    mid   high  beatm beath  per%%   amp    up  two%%' % n); [print('%16d %4d %5d' % (*b, v[0]) + ''.join('%7.1f' % x if j in (0, 1, 2, 8) else '%6.2f' % x for j, x in enumerate(v[1:]))) for b, v in W.items()]
