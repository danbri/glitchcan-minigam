"""Difference of differences, paired over sentences: (d - c) - (b - a).  python3 interact.py <set> a b c d [voice]
Example: interact.py search2 base base12 G10 G10r12 = the change of the cost of rate 1.2. Both CTC judges, clean + telephone; seeds as in the rows."""
import glob, json, os, sys
import numpy as np
import sets
sys.path.insert(0, os.path.join(sets.GP, 'tools')); sys.path.insert(0, sets.GP)
from ctcloss import ctc_text
from harness import text
st, *N = sys.argv[1:6]; voice = sys.argv[6] if len(sys.argv) > 6 else 'man'
W = os.environ.get('R3_WORK', '/tmp/claude-0/s/771556418488/scratchpad/release3/w'); D = {}
for f in glob.glob(W + '/rows-*.jsonl'):
    for l in open(f):
        r = json.loads(l)
        if r['s'] == st and r['v'] == voice and r['n'] in N: D.setdefault((r['n'], r['i']), {}).update(r['m'])
M = [j + '|' + c for j in ('w2v2-base', 'hubert-large') for c in ('clean', 'tel')]
I = [i for i in range(len(sets.SETS[st])) if all(m in D.get((n, i), {}) for n in N for m in M)]; S = sets.SETS[st]
ch = np.array([len(ctc_text(S[i])) for i in I], float); wo = np.array([len(text.normalise(S[i])) for i in I], float)
def v(n, k): return np.array([np.mean([D[n, i][m][0] * len(ctc_text(S[i])) if k == 'loss' else text.edits(text.normalise(S[i]), text.normalise(D[n, i][m][1])) for m in M]) for i in I], float)
ix = np.random.default_rng(0).integers(0, len(I), (4000, len(I)))
for k, w, f in (('loss', ch, 1000), ('wer', wo, 100)):
    x = v(N[3], k) - v(N[2], k) - v(N[1], k) + v(N[0], k); b = x[ix].sum(1) / w[ix].sum(1)
    print(st, voice, '(%s - %s) - (%s - %s)' % (N[3], N[2], N[1], N[0]), k, '%+.2f +- %.2f' % (f * x.sum() / w.sum(), f * b.std(ddof=1)), 'n', len(I))
