"""Likeness of each person and form with each of the ten ARCTIC readers, three speaker models (../natural-20261222/speakers/likeness.py).   python3 likeness.py <folder with <form>/<id>.wav> <out.json> <form,form>      also: the same without the reader's recordings of the same sentence (a part of the likeness can come from equal words)"""
import json, os, sys, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/speakers'); from likeness import voice, cen, X, W
TEN = 'aew ahw bdl jmk rms clb eey ljm lnh slt'.split(); R = {s: voice(W + 'real/' + s) for s in TEN}; d, out, forms = sys.argv[1:]; J = json.load(open(out)) if os.path.exists(out) else {}; rng = np.random.default_rng(0)
for f in forms.split(','):
    V = voice(f'{d}/{f}'); o = {}
    for k in X: a = V[k]; r = {s: round(float(cen(a) @ cen(R[s][k])), 3) for s in TEN}; b = max(r, key=r.get); q = [max(float(cen(a[rng.integers(0, len(a), len(a))]) @ cen(R[s][k])) for s in TEN) for _ in range(200)]; o[k] = dict(nearest=b, value=r[b], range=np.percentile(q, [5, 95]).round(3).tolist(), all=r)
    J[f'{os.path.basename(d)} {f}'] = o; print(f, len(a), 'clips', ' | '.join('%s %s %.3f (%.3f to %.3f)' % (k, v['nearest'], v['value'], *v['range']) for k, v in o.items()), flush=True)
json.dump(J, open(out, 'w'), indent=0)
