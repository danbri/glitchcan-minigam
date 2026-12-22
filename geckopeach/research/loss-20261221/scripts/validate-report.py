"""Step 2 report: paired z of the CTC loss, of WER and of UTMOS22 per variant (variant minus base).  python3 validate-report.py <out.json>"""
import glob, json, os, sys
import numpy as np
import lossrun, sets
from stats import paired
from ctcloss import ctc_text
from harness import text
import validate
C = {}
for f in glob.glob(os.path.join(lossrun.WORK, 'cache-*.jsonl')):
    for l in open(f):
        r = json.loads(l); C[r['k']] = r['v']
FP = {}
for f in glob.glob(os.path.join(lossrun.WORK, 'val-fp-*.json')): FP.update(json.load(open(f)))
I = [i for i in sets.VAL if all('%s|%d' % (v, i) in FP for v in validate.VAR)]
T = [sets.S150[i] for i in I]
CH = np.array([len(ctc_text(t)) for t in T], float)
RW = [text.normalise(t) for t in T]; W = np.array([len(r) for r in RW], float)
def loss(v, m): return np.array([C[FP['%s|%d' % (v, i)] + '|' + m][0] for i in I]) * CH
def err(v, m):
    o = []
    for i, r in zip(I, RW):
        x = C[FP['%s|%d' % (v, i)] + '|' + m]
        o.append(text.edits(r, text.normalise(x[1] if isinstance(x, list) else x)))
    return np.array(o, float)
def have(m): return all(FP['%s|%d' % (v, i)] + '|' + m in C for v in validate.VAR for i in I)
CT = [m for m in ('w2v2-base|clean', 'w2v2-base|tel', 'hubert-large|clean', 'hubert-large|tel') if have(m)]
AS = [m for m in ('parakeet-tdt|clean|hyp', 'parakeet-tdt|tel|hyp', 'moonshine-base|clean|hyp', 'moonshine-base|tel|hyp', 'whisper-small|clean|hyp', 'whisper-small|tel|hyp') if have(m)]
grp = {'loss w2v2': (loss, CT[:2], CH), 'loss hubert': (loss, CT[2:], CH), 'loss both': (loss, CT, CH), 'WER w2v2': (err, CT[:2], W), 'WER hubert': (err, CT[2:], W), 'WER both CTC': (err, CT, W)}
if AS: grp['WER ' + '+'.join(sorted({a.split('-')[0] for a in AS}))] = (err, AS, W)
if AS: grp['WER hubert + others'] = (err, CT[2:] + AS, W)
res = {'n': len(I)}
hdr = list(grp) + ['UTMOS22']
print(len(I), 'sentences'); print('| variant | changed | ' + ' | '.join(hdr) + ' |'); print('|---' * (len(hdr) + 2) + '|')
print('| base level | | ' + ' | '.join('%.4f' % (sum(f('base', m).sum() for m in ms) / len(ms) / w.sum()) if f is loss else '%.1f %%' % (100 * sum(f('base', m).sum() for m in ms) / len(ms) / w.sum()) for f, ms, w in grp.values()) + ' | %.3f |' % np.mean([C[FP['base|%d' % i] + '|utmos22'] for i in I]))
for v in validate.VAR:
    if v == 'base': continue
    ch = sum(FP['%s|%d' % (v, i)] != FP['base|%d' % i] for i in I)
    row = []; res[v] = {'changed': ch}
    for g, (f, ms, w) in grp.items():
        d, se, z = paired(sum(f('base', m) for m in ms) / len(ms), sum(f(v, m) for m in ms) / len(ms), w)
        k = 1 if f is loss else 100
        res[v][g] = [d * k, se * k, z]; row.append(('%+.4f +- %.4f (%+.1f)' if k == 1 else '%+.2f +- %.2f (%+.1f)') % (d * k, se * k, z))
    a, b = (np.array([C[FP['%s|%d' % (x, i)] + '|utmos22'] for i in I]) for x in ('base', v))
    d, se, z = paired(a, b, np.ones(len(I))); res[v]['UTMOS22'] = [d, se, z]; row.append('%+.3f +- %.3f (%+.1f)' % (d, se, z))
    print('| %s | %d | ' % (v, ch) + ' | '.join(row) + ' |')
if len(sys.argv) > 1: json.dump(res, open(sys.argv[1], 'w'), indent=1)
