"""The controls of fit.py -> one file for page.mjs.   python3 export.py <person.pkl> <folder of the arms> <out.json> <arm> ...
stops: when each stop opens, found in the teacher's sound (person.py), as the training copy uses them."""
import glob, json, os, pickle, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import rich
person, f, out, *arms = sys.argv[1:]; D = pickle.load(open(person, 'rb'))['D']; r = lambda v, n: np.round(np.asarray(v, float), n).tolist(); O = {}
for a in arms:
    for p in sorted(glob.glob(f'{f}/{a}/*.npz')):
        z = np.load(p); o = dict(raw=r(z['raw'], 5), gci=r(z['gci'], 7), stops=[{'from': round(float(q[0]), 5), 'open': round(float(q[1]), 5), 'voiced': int(q[2]), 'depth': round(float(q[3]), 2)} for q in D[os.path.basename(p)[:-4]]['rel']])
        if 'am' in z.files: o |= dict(am=r(np.r_[np.zeros((int(z['first']), 16)), z['am']], 5), br=r(z['br'], 4))
        O.setdefault(a, {})[os.path.basename(p)[:-4]] = o
json.dump(dict(curves=r(rich.curves(100.8), 6), fir=r(rich.FIR, 9), arms=O), open(out, 'w')); print({a: len(v) for a, v in O.items()})
