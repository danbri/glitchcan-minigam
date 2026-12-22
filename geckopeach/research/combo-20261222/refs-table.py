"""Old and new man voice, eSpeak NG and Kokoro on the 100 sentences of the confirm run (Harvard 46-55), four judges.  python3 refs-table.py
Rows: rows-h46.jsonl.gz (run-h46.py) and rows-refs.jsonl.gz (refs.py). +- = 1 SE, paired bootstrap over sentences."""
import collections, gzip, json, os, sys
import numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.dont_write_bytecode = True
sys.path.insert(0, os.path.abspath(os.path.join(H, '..', '..', '..')))
from geckopeach.harness import text
T = [x['text'] for x in json.load(open(os.path.join(H, 'sentences.json')))]; RW = [text.normalise(t) for t in T]; W = np.array([len(r) for r in RW], float)
R = collections.defaultdict(dict)
for f in ('rows-h46.jsonl.gz', 'rows-refs.jsonl.gz'):
    for l in gzip.open(os.path.join(H, f), 'rt'):
        r = json.loads(l); R[r['n'], r['i']].update(r['m'])
def err(n, m):
    o = []
    for i in range(len(T)):
        v = R[n, i][m]; o.append(text.edits(RW[i], text.normalise(v[1] if isinstance(v, list) else v)))
    return np.array(o, float)
N = ['base', 'comboP', 'espeak', 'kokoro']; J = {'parakeet': 'parakeet-tdt|%s|hyp', 'whisper': 'whisper-small|%s|hyp', 'moonshine': 'moonshine-base|%s|hyp', 'hubert': 'hubert-large|%s'}
K = np.random.default_rng(0).integers(0, len(T), (4000, len(T))); pc = lambda d: 100 * d.sum() / W.sum()
E = {(n, j, c): err(n, J[j] % c) for n in N for j in J for c in ('clean', 'tel')}
print('%-16s' % '' + ''.join('%9s' % n for n in N))
for j in J:
    for c in ('clean', 'tel'): print('%-10s%-6s' % (j, c) + ''.join('%9.1f' % pc(E[n, j, c]) for n in N))
for lab, cs in (('clean', ['clean']), ('tel', ['tel']), ('all', ['clean', 'tel'])):
    M = {n: sum(E[n, j, c] for j in J for c in cs) / len(J) / len(cs) for n in N}
    print('mean %-11s' % lab + ''.join('%9.1f' % pc(M[n]) for n in N))
    for a, b in (('base', 'espeak'), ('comboP', 'espeak'), ('comboP', 'kokoro')):
        d = M[a] - M[b]; print('   %s - %s %+.2f +- %.2f' % (a, b, pc(d), np.std([100 * d[k].sum() / W[k].sum() for k in K])))
print('UTMOS22', {n: round(float(np.mean([R[n, i]['utmos22'] for i in range(len(T))])), 3) for n in N}, 'sentences', len(T))
