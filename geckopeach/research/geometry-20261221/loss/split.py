"""Clean and telephone means of a confirmation over the judges that were run (paired bootstrap SE over sentences).  python3 split.py"""
import json, os, sys
import numpy as np
HERE = os.path.dirname(os.path.abspath(__file__)); GP = os.path.join(HERE, '..', '..', '..'); sys.path.insert(0, GP)
from harness.text import normalise, edits
rng = np.random.default_rng(0)
for s, f in (('fresh', 'sentences.json'), ('arctic', 'arctic.json')):
    T = [x['text'] if isinstance(x, dict) else x for x in json.load(open(os.path.join(GP, 'research/freshset-20261221', f)))]; N = len(T)
    n = np.array([len(normalise(t)) for t in T], float); idx = rng.integers(0, N, (2000, N)); d = {}
    for c in ('clean', 'tel'):
        x = np.zeros(N)
        for j in ('parakeet-tdt', 'moonshine-base', 'hubert-large'):
            h = [json.load(open(os.path.join(HERE, '..', 'confirm', s, v, 'hyp-%s.json' % j))) for v in ('base', 'm')]
            x += [np.mean([edits(normalise(T[i]), normalise(h[1]['%s|%d|%d' % (c, e, i)])) - edits(normalise(T[i]), normalise(h[0]['%s|%d|%d' % (c, e, i)])) for e in range(3)]) for i in range(N)]
        d[c] = x / 3
    d['tel - clean'] = d['tel'] - d['clean']
    for k, x in d.items(): print('%s %s: %+.2f +- %.2f' % (s, k, 100 * x.sum() / n.sum(), (100 * x[idx].sum(1) / n[idx].sum(1)).std()))
