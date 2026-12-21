"""Paired table of the rows of run.py.  python3 table.py <set> <base> <name,name,...|all> [voice] [first n] [seeds]
Mean over the seeds that both sides have, per sentence; then paired bootstrap over sentences (stats.py). Loss in nats per
character x 1000; WER in points; UTMOS22 in points. Only sentences that both sides have."""
import glob, json, os, sys
import numpy as np
import sets
from stats import paired
WORK = os.environ.get('R3_WORK', '/tmp/claude-0/s/771556418488/scratchpad/release3/w')
sys.path.insert(0, os.path.join(sets.GP, 'tools')); sys.path.insert(0, sets.GP)
from ctcloss import ctc_text
from harness import text
st, base, names = sys.argv[1:4]; voice = sys.argv[4] if len(sys.argv) > 4 else 'man'
N = int(sys.argv[5]) if len(sys.argv) > 5 else 10**6
want = set(map(int, sys.argv[6].split(','))) if len(sys.argv) > 6 else None
D = {}
for f in sorted(glob.glob(os.path.join(WORK, 'rows-*.jsonl'))):
    for l in open(f):
        r = json.loads(l)
        if r['s'] == st and r['v'] == voice and r['i'] < N and (want is None or r['seed'] in want): D.setdefault(r['n'], {}).setdefault((r['i'], r['seed']), {}).update(r['m'])
S = sets.SETS[st]; CH = [len(ctc_text(s)) for s in S]; RW = [text.normalise(s) for s in S]
def val(v, m, i, kind):
    x = v[m]
    if m == 'utmos22': return x
    if kind == 'loss': return x[0] * CH[i]
    return text.edits(RW[i], text.normalise(x[1] if isinstance(x, list) else x))
def series(A, B, ms, kind):
    keys = [k for k in A if k in B and all(m in A[k] and m in B[k] for m in ms)]
    I = sorted({k[0] for k in keys})
    a, b, w = [], [], []
    for i in I:
        ks = [k for k in keys if k[0] == i]
        a.append(np.mean([val(A[k], m, i, kind) for k in ks for m in ms])); b.append(np.mean([val(B[k], m, i, kind) for k in ks for m in ms]))
        w.append(1 if kind == 'mos' else CH[i] if kind == 'loss' else len(RW[i]))
    return a, b, w, len(keys)
W = ['w2v2-base|clean', 'w2v2-base|tel']; H = ['hubert-large|clean', 'hubert-large|tel']
CELL = H + [j + '|' + c + '|hyp' for j in ('parakeet-tdt', 'moonshine-base', 'whisper-small') for c in ('clean', 'tel')]
cols = [('loss w2v2', W, 'loss', 1000), ('loss hubert', H, 'loss', 1000), ('loss both', W + H, 'loss', 1000), ('WER both', W + H, 'wer', 100), ('WER 4 judges', CELL, 'wer', 100), ('UTMOS22', ['utmos22'], 'mos', 1)]
if os.environ.get('CELLS'): cols += [(m.replace('|hyp', '').replace('|', ' '), [m], 'wer', 100) for m in CELL]
rows = []
nm = [n for n in D if n != base] if names == 'all' else names.split(',')
for n in nm:
    r = [n]; nk = 0
    for c, ms, k, f in cols:
        a, b, w, kk = series(D[base], D.get(n, {}), ms, k); nk = max(nk, kk)
        if not a: r.append(''); continue
        d, se, z = paired(a, b, w); p = '%.3f' if k == 'mos' else '%.1f' if k == 'loss' else '%.2f'
        r.append((('%+' + p[1:] + ' +- ' + p) + ' (%+.1f)') % (d * f, se * f, z))
    rows.append(r + [str(nk)])
print('base level: ' + '; '.join('%s %s' % (c, '%.3f' % (np.sum(a) / np.sum(w) * (f if k == 'wer' else 1))) for c, ms, k, f in cols for a, b, w, kk in [series(D[base], D[base], ms, k)] if a))
print('| %s minus %s | ' % (voice, base) + ' | '.join(c[0] for c in cols) + ' | clips |'); print('|---' * (len(cols) + 2) + '|')
for r in rows: print('| ' + ' | '.join(r) + ' |')
