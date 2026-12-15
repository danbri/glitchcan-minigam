# Corpus WER per judge, voice and condition; with two directories the paired difference B - A and its
# bootstrap SE over sentences (2000 resamples).
#   python3 -I geckopeach/tools/errors/wer.py <repo> A [B]
import sys, os, json, numpy as np
repo = sys.argv[1]; dirs = sys.argv[2:]
sys.path.insert(0, os.path.join(repo, 'geckopeach'))
from harness.text import normalise, edits
def load(d):
    M = json.load(open(os.path.join(d, 'manifest.json'))); out = {}
    for j in ['whisper-small', 'parakeet-tdt']:
        p = os.path.join(d, f'hyp-{j}.json')
        if not os.path.exists(p): continue
        H = json.load(open(p))
        for v in H:
            for c in H[v]:
                e = np.array([edits(normalise(r), normalise(h)) for r, h in zip(M['sentences'], H[v][c])], float)
                n = np.array([len(normalise(r)) for r in M['sentences']], float)
                out[(j, v, c)] = (e, n)
    return out
A = load(dirs[0]); B = load(dirs[1]) if len(dirs) > 1 else None
rng = np.random.default_rng(0)
idx = rng.integers(0, 50, (2000, 50))
for k in sorted(A):
    e, n = A[k]; a = 100*e.sum()/n.sum()
    if B and k in B:
        e2, _ = B[k]; b = 100*e2.sum()/n.sum()
        bs = 100*(e2[idx].sum(1) - e[idx].sum(1))/n[idx].sum(1)
        print(f'{k[0]:14s} {k[1]:6s} {k[2]:6s} {a:5.1f} -> {b:5.1f}  ({b-a:+.1f} +- {bs.std():.1f})')
    else:
        print(f'{k[0]:14s} {k[1]:6s} {k[2]:6s} {a:5.1f}')
