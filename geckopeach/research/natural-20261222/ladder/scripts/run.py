"""Measures for the men and for all steps: python3 -I run.py <work> <out.jsonl> <first> <last> men|steps [speakers]     (sentence numbers in the common list)
steps also writes the 16 kHz signals to <work>/st/<step>/<id>.wav for the judge."""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import warnings; warnings.filterwarnings('ignore')
from cross import *
import cross
from meas import measure
W, out, a, b, what = sys.argv[1:6]; a, b = int(a), int(b)
ids = json.load(open(W + '/ids.json'))[a:b]
f = open(out, 'a'); J = lambda p: json.load(open(p)); done = set()
if os.path.getsize(out): done = {(r['c'], r['i']) for r in map(json.loads, open(out))}
def put(c, i, x, ph):
    if (c, i) in done: return
    try: m = measure(x, ph)
    except Exception as e: print('fail', c, i, repr(e)[:100], flush=True); return
    f.write(json.dumps({'c': c, 'i': i, 'm': {k: (round(v, 5) if np.isfinite(v) else None) for k, v in m.items()}}) + '\n'); f.flush()
if what == 'men':
    for s in sys.argv[6].split(','):
        L = {r['id']: r for r in J(f'{W}/{s}/ref.json')}
        for i in ids:
            if i in L: put(s, i, rd(f'{W}/{s}/{i}.wav'), L[i]['phones'])
else:
    d = W + '/bdl'; L = {r['id']: r for r in J(d + '/lref.json')}; SG, TF = J(d + '/segs.json'), J(d + '/T-f0.json')
    for i in ids:
        r = L[i]; o = steps(d, r, SG[i], TF[i]); o.update(extra(d, r)) if os.path.exists(W + '/modgain.json') else 0
        live = [{**p, 't0': q['t0'], 't1': q['t1']} for p, q in zip(r['phones'], SG[i])]; z = live[0]['t0']; pr = [{**p, 't0': p['t0'] - z, 't1': p['t1'] - z} for p in live]
        for c, x in o.items():
            ph = live if c in ('live', 'raw-live') else pr if c in ('pros', 'raw-pros') else r['phones']
            os.makedirs(f'{W}/st/{c}', exist_ok=True); sf.write(f'{W}/st/{c}/{i}.wav', x / np.abs(x).max() * .7, FS)
            if c not in ('raw-eng', 'raw-live', 'raw-pros'): put(c, i, x, ph)
        print(i, flush=True)
print('DONE')
