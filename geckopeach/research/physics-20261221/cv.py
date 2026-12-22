"""CV and VC formant movement on the time line of the segments: median F1 and |F2 - F2 mid| against time from the vowel's
start and end, by consonant class; and vowels that are still closed. python3 cv.py <dir>"""
import json, sys
import numpy as np
D = sys.argv[1]
def load(f):
    d = json.load(open(f)); return {(r['id'], r['i']): r for r in (d['rows'] if isinstance(d, dict) else d)}
C = {'bdl': load(f'{D}/bdl.json'), 'A': load(f'{D}/out-cd-A-1.json'), 'Bt': load(f'{D}/out-cd-Bt-1.json'), 'Bt1.3': load(f'{D}/out-cd-Bt-1.3.json'), 'mjBt': load(f'{D}/out-mj-Bt-1.json')}
K = {'stops/nasals lab': 'B P M', 'stops/nasals alv': 'D T N', 'stops/nasals vel': 'G K NG'}
def arr(r):
    t = np.array([[np.nan if v is None else v for v in x[:4]] for x in r['track']], float); return t
for name, s in K.items():
    s = s.split()
    for side in ('CV', 'VC'):
        keys = [k for k, r in C['bdl'].items() if r['dur'] >= .07 and all(k in c for c in C.values()) and (C['Bt'][k].get('prev' if side == 'CV' else 'next') in s) and C['bdl'][k]['p'] not in ('IY', 'UW')]
        print(f'{name} {side} n={len(keys)}: median F1 / F1 mid (and |F2/F2mid - 1| %), time from the boundary ' + ('after' if side == 'CV' else 'before') + ' (ms) 2 10 18 26 34 42 58')
        for c, rows in C.items():
            o1, o2 = [], []
            for k in keys:
                r = rows[k]; t = arr(r); m = r['mid']
                if None in m[:2]: continue
                x = t[:, 0] if side == 'CV' else r['dur'] - t[:, 0]
                q = [t[np.argmin(abs(x - g / 1000))] if g / 1000 < r['dur'] / 2 + .02 else [np.nan] * 4 for g in (2, 10, 18, 26, 34, 42, 58)]
                o1.append([v[1] / m[0] for v in q]); o2.append([100 * abs(v[2] / m[1] - 1) for v in q])
            print(f'  {c:6s}', ' '.join(f'{v:4.2f}' for v in np.nanmedian(o1, 0)), ' |', ' '.join(f'{v:4.0f}' for v in np.nanmedian(o2, 0)))
print('vowels with F1 at the middle under 280 Hz (not IY UW), by bdl duration <50 / 50-70 / 70-110 ms:')
for c, rows in C.items():
    print(f'  {c:6s}', ' '.join(f'{100*np.mean([(rows[k]["mid"][0] or 0) < 280 for k,r in C["bdl"].items() if k in rows and a <= r["dur"] < b and r["p"] not in ("IY","UW")]):.0f}%' for a, b in ((0, .05), (.05, .07), (.07, .11))))
