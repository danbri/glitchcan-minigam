"""The rule of README.md: comboP against GC on Harvard 46-55; clean and telephone apart.  python3 decide.py <release3 scripts dir> <work dir>"""
import glob, json, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
sys.path.insert(0, os.path.abspath(os.path.join(H, '..', '..', '..')))
from geckopeach.harness import text
T = [x['text'] for x in json.load(open(os.path.join(H, 'sentences.json')))]; RW = [text.normalise(t) for t in T]; W = np.array([len(r) for r in RW], float)
R = {}
for f in glob.glob(os.path.join(sys.argv[2], 'rows-*.jsonl')):
    for l in open(f):
        r = json.loads(l)
        for m, v in r['m'].items(): R[r['n'], r['i'], m] = v
def err(n, m):
    o = []
    for i in range(len(T)):
        v = R[n, i, m]; h = v[1] if isinstance(v, list) else v; o.append(text.edits(RW[i], text.normalise(h)))
    return np.array(o, float)
J = {'parakeet': 'parakeet-tdt|%s|hyp', 'whisper': 'whisper-small|%s|hyp', 'moonshine': 'moonshine-base|%s|hyp', 'hubert': 'hubert-large|%s'}
rng = np.random.default_rng(0); K = rng.integers(0, len(T), (4000, len(T)))
def stat(d): return 100 * d.sum() / W.sum(), np.std([100 * d[k].sum() / W[k].sum() for k in K])
def mean(n, cs, js=J): return sum(err(n, J[j] % c) for j in js for c in cs) / (len(cs) * len(js))
for a, b in (('GC', 'base'), ('comboP', 'base'), ('comboP', 'GC')):
    for lab, cs in (('clean + tel', ['clean', 'tel']), ('clean', ['clean']), ('tel', ['tel'])):
        A, B = mean(a, cs), mean(b, cs); d, s = stat(A - B)
        print('%-7s - %-5s %-12s %.1f -> %.1f  d %+.2f +- %.2f  (%+.1f SE)' % (a, b, lab, 100 * B.sum() / W.sum(), 100 * A.sum() / W.sum(), d, s, d / s))
    d, s = stat(mean(a, ['clean', 'tel'], ['parakeet', 'whisper', 'moonshine']) - mean(b, ['clean', 'tel'], ['parakeet', 'whisper', 'moonshine']))
    print('%-7s - %-5s three judges outside the score d %+.2f +- %.2f' % (a, b, d, s))
    u = np.array([R[a, i, 'utmos22'] - R[b, i, 'utmos22'] for i in range(len(T))]); print('        UTMOS22 %+.3f +- %.3f' % (u.mean(), u.std(ddof=1) / len(u) ** .5))
