"""Check of the aligner: share of phones at its 30 ms minimum, median vowel length, and its time error against the planner on a render.
  python3 -I aligncheck.py <dir with the sets> set ..."""
import json, sys
import numpy as np
D = sys.argv[1]
for c in sys.argv[2:]:
    R = json.load(open(f'{D}/{c}/ref.json')); P = [p for r in R for p in r['phones']]; d = np.array([p['t1'] - p['t0'] for p in P]); o = f"{c:10s} sentences {len(R):3d} phones {len(P):5d} at 30 ms {100*np.mean(d < .035):4.1f} %  median {1000*np.median(d):.0f} ms  over 300 ms {100*np.mean(d > .3):.1f} %"
    if 'pt0' in P[0]:
        e = 1000 * np.array([p['t0'] - p['pt0'] for p in P if 'pt0' in p]); dd = 1000 * np.array([(p['t1'] - p['t0']) - (p['pt1'] - p['pt0']) for p in P if 'pt0' in p])
        o += f"  | start - planner: median {np.median(e):+.0f}, IQR {np.percentile(e, 25):+.0f} to {np.percentile(e, 75):+.0f}, over 40 ms {100*np.mean(abs(e) > 40):.0f} %"
        V = set('IY IH EY EH AE AH ER AA AO OW UW UH AX AY AW OY'.split()); q = [p for p in P if 'pt0' in p]
        for n, f in (('vowels', lambda p: p['p'] in V), ('stops', lambda p: p['p'] in 'PTKBDG'), ('nasals', lambda p: p['p'] in ('M', 'N', 'NG')), ('fricatives', lambda p: p['p'] in ('S', 'Z', 'SH', 'F', 'V', 'TH', 'DH', 'HH'))): o += f"  {n} length {np.median([v for v, p in zip(dd, q) if f(p)]):+.0f}"
    print(o)
