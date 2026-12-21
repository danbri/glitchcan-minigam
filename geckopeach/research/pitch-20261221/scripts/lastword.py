"""Last-word misses, base run against a variant run, summed over judges x clean/tel, with a paired bootstrap SE over
sentences (the same alignment as position.py). Record: docs/geckopeach-pitch-20261221.md.
  REPO=<repo> python3 -I lastword.py <base run> <run> <voice> [judges]
"""
import sys, os, json
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
R = os.environ.get('REPO', os.path.abspath(os.path.join(os.path.dirname(__file__), '../../../..')))
sys.path.insert(0, os.path.join(R, 'geckopeach'))
from harness.text import normalise
A, B, v = sys.argv[1:4]
J = (sys.argv[4] if len(sys.argv) > 4 else 'whisper-small,parakeet-tdt,moonshine-base,hubert-large').split(',')

from position import matched
def words(x):
    y = normalise(x); return y.split() if isinstance(y, str) else y
def per(d):
    M = json.load(open(os.path.join(d, 'manifest.json'))); n = len(M['sentences']); miss = np.zeros(n)
    for j in J:
        H = json.load(open(os.path.join(d, f'hyp-{j}.json')))
        for c in ['clean', 'tel']:
            for i, (s, h) in enumerate(zip(M['sentences'], H[v][c])): miss[i] += not matched(words(s), words(h))[-1]
    return miss
a, b = per(A), per(B); d = b - a
rng = np.random.default_rng(0); idx = rng.integers(0, len(d), (2000, len(d)))
print(f'{v}: last word missed {int(a.sum())} -> {int(b.sum())} of {len(d) * len(J) * 2} ({d.sum():+.0f} +- {d[idx].sum(1).std():.1f})')
