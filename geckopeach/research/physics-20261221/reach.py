"""Vowel reach: mid-vowel F1-F3 against the vowel's own target (engine: Hillenbrand steady state; bdl: bdl's own median of
the long stressed tokens), and formant speeds. python3 reach.py <dir with bdl.json and out-*.json>"""
import json, sys, glob, os
import numpy as np
D = sys.argv[1]; rng = np.random.default_rng(1)
H = json.load(open(os.path.join(os.path.dirname(__file__) or '.', 'hillenbrand-f4.json')))['groups']['m']
def load(f):
    d = json.load(open(f)); return {(r['id'], r['i']): r for r in (d['rows'] if isinstance(d, dict) else d)}
b = load(f'{D}/bdl.json')
C = {'bdl': b, **{os.path.basename(f)[4:-5]: load(f) for f in sorted(glob.glob(f'{D}/out-*.json'))}}
ids = sorted({k[0] for k in b})
def stat(rows, keys):
    X = [(r['p'], r['mid'][:3]) for k in keys for r in [rows[k]] if None not in r['mid'][:3]]
    out = []
    for j in range(3):
        t = np.log([H[p][j] for p, _ in X]); y = np.log([m[j] for _, m in X])
        out += [np.polyfit(t, y, 1)[0], 100 * np.sqrt(np.mean((y - t - np.median(y - t)) ** 2))]
    return np.array(out)
def speed(rows, keys, j):
    s = []
    for k in keys:
        t = np.array([[np.nan if v is None else v for v in x[:4]] for x in rows[k]['track']], float)
        if len(t) < 5: continue
        d = np.abs(np.diff(np.log(t[:, j + 1]))) / np.diff(t[:, 0]); s.append(np.nanpercentile(d, 80))
    return float(np.nanmedian(s))
print('slope of log F at mid-vowel on the log target over tokens (1 = full reach, 0 = all vowels alike), and residual SD (%)')
for name, sel in [('all', lambda r: True), ('dur < 70 ms', lambda r: r['dur'] < .07), ('70-110', lambda r: .07 <= r['dur'] < .11), ('>= 110', lambda r: r['dur'] >= .11)]:
    keys = [k for k, r in b.items() if sel(r) and all(k in c for c in C.values())]
    print(f'-- bdl duration {name}, n {len(keys)}')
    for c, rows in C.items():
        s = stat(rows, keys); bs = []
        for _ in range(200):
            pick = rng.choice(ids, len(ids)); kk = [k for i in pick for k in keys if k[0] == i]; bs.append(stat(rows, kk))
        e = np.std(bs, 0)
        print(f'{c:12s} F1 {s[0]:.2f}+-{e[0]:.2f} ({s[1]:.0f}%)  F2 {s[2]:.2f}+-{e[2]:.2f} ({s[3]:.0f}%)  F3 {s[4]:.2f}+-{e[4]:.2f} ({s[5]:.0f}%)   80th pct speed %/10ms F1 {speed(rows,keys,0):.1f} F2 {speed(rows,keys,1):.1f}')
