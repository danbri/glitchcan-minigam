"""The controls of fit.py -> one file for page.mjs.   python3 export.py <folder of the arms> <out.json> <arm> ..."""
import glob, json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import rich
f, out, *arms = sys.argv[1:]; r = lambda v, n: np.round(np.asarray(v, float), n).tolist(); O = {}
for a in arms:
    for p in sorted(glob.glob(f'{f}/{a}/*.npz')):
        z = np.load(p); o = dict(raw=r(z['raw'], 5), gci=r(z['gci'], 7))
        if 'am' in z.files: o |= dict(am=r(np.r_[np.zeros((int(z['first']), 16)), z['am']], 5), br=r(z['br'], 4))
        O.setdefault(a, {})[os.path.basename(p)[:-4]] = o
json.dump(dict(curves=r(rich.curves(100.8), 6), fir=r(rich.FIR, 9), arms=O), open(out, 'w')); print({a: len(v) for a, v in O.items()})
