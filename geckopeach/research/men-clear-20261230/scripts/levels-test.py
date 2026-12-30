"""The test of the levels: our forms on the new texts against new readers.   python3 levels-test.py <goal.json of the test readers> <folder of our forms> <texts.json> <out.json> <forms ...>"""
import json, os, sys, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); sys.path.insert(0, H + '/../../real-readers-20261229/scripts/check')
sys.path.insert(0, H); from trial import measure, show; from goal import tab
g, d, t, out, *N = sys.argv[1:]; G = json.load(open(g)); T = json.load(open(t)); J = {}
P = lambda v, a, b: 10 * np.log10(sum(10 ** (x / 10) for x in v[a:b])); hiss = lambda t, k: float(np.median([P(v, 5, 7) - P(v, 8, 10) for v in t[k]]))
for n in N:
    r = measure(f'{d}/{n}', T); t = tab(r['sounds']); show(n, r, G, 'V: L R W M N NG G V S SH F T+ T- K+ K-'.split()); J[n] = {k: np.median(v, 0).round(1).tolist() + [round(float(np.quantile(v[:, 13], q)), 1) for q in (.05, .95)] for k, v in t.items()}; J[n]['SH-S'] = round(hiss(t, 'SH') - hiss(t, 'S'), 1); print('  SH less S', J[n]['SH-S'])
json.dump(J, open(out, 'w'), indent=0)
