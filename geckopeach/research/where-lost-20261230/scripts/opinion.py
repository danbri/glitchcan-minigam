"""Only the two opinion models.   python3 opinion.py <out.json> <first set = reference>=<folder> <name>=<folder> ...   prints mean, difference to the first set (standard errors)"""
import json, os, sys, glob, numpy as np; os.environ['JAX_PLATFORMS'] = 'cpu'; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../../..']; from score import load; from nisqa import Nisqa
Q = Nisqa(os.environ['NISQA']); U = None
if not os.environ.get('NISQA_ONLY'): from geckopeach.harness import mos; U = mos.get('utmos22', 2)
out = sys.argv[1]; J = json.load(open(out)) if os.path.exists(out) else {}; ref = None
for a in sys.argv[2:]:
    n, f = a.split('=', 1); o = J.setdefault(n, {})
    for p in sorted(glob.glob(f + '/*.flac') + glob.glob(f + '/*.wav')):
        i = os.path.basename(p).rsplit('.', 1)[0]; v = o.setdefault(i, {}); x = load(p) if len(v) < 1 + (U is not None) else None
        if 'nisqa' not in v: v['nisqa'] = float(Q(x / np.sqrt((x ** 2).mean()) * .05))
        if U and 'utmos' not in v: v['utmos'] = float(U.score(x))
    ref = ref or n; t = []
    for k in ('nisqa', 'utmos'):
        ids = [i for i in o if k in o[i] and k in J[ref].get(i, {})]
        if ids: d = np.array([o[i][k] - J[ref][i][k] for i in ids]); t.append('%s %.3f %+.3f (%.1f)' % (k, np.mean([o[i][k] for i in ids]), d.mean(), d.mean() / (d.std() / len(d) ** .5 + 1e-9)))
    print('%-26s %3d  ' % (n, len(o)) + '   '.join(t), flush=True); json.dump(J, open(out, 'w'))
