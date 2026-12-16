# UTMOS22 and DNSMOS of render dirs against a base dir: mean, paired difference +- bootstrap SE over sentences.
#   python3 -I mostab.py BASE DIR [DIR ...]   (SET=heldout: sentences 20-49 only; VOICES=man,woman)
import sys, os, json
import numpy as np
B, Ds = sys.argv[1], sys.argv[2:]
sel = list(range(20, 50)) if os.environ.get('SET') == 'heldout' else list(range(50))
voices = os.environ.get('VOICES', 'man,woman').split(',')
rng = np.random.default_rng(0); N = len(sel); idx = rng.integers(0, N, (2000, N))
def get(d, v, k):
    try:
        if k == 'utmos22': return np.array(json.load(open(os.path.join(d, 'mos.json')))[v])[sel]
        return np.array(json.load(open(os.path.join(d, 'dnsmos.json')))[v][k])[sel]
    except Exception: return None
out = {}
for v in voices:
    print(f'== {v}')
    for k in ['utmos22', 'sig', 'ovrl', 'p808', 'bak']:
        a = get(B, v, k)
        if a is None: continue
        row = f'  {k:8s} {os.path.basename(B):>6s} {a.mean():.3f}'
        for d in Ds:
            b = get(d, v, k)
            if b is None: row += f' | {os.path.basename(d):>5s}   -'; continue
            dd = b - a; se = dd[idx].mean(1).std()
            row += f' | {os.path.basename(d):>5s} {b.mean():.3f} ({dd.mean():+.3f} ± {se:.3f}){"*" if abs(dd.mean()) > 2 * se else " "}'
            out[f'{v}|{k}|{os.path.basename(d)}'] = [round(a.mean(), 3), round(b.mean(), 3), round(dd.mean(), 3), round(se, 3)]
        print(row)
if os.environ.get('JSON'): json.dump(out, open(os.environ['JSON'], 'w'), indent=0)
