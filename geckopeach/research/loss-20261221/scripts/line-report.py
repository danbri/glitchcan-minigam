"""Paired table of settings against the first one.  python3 line-report.py <settings.json> <set> [out.json]
Loss: nats per character (hubert-large, w2v2-base; mean of clean and tel); WER in points; UTMOS22. +- = paired bootstrap SE."""
import json, sys
import numpy as np
import line, lossrun
from ctcloss import ctc_text
from harness import text
from stats import paired
ST = json.load(open(sys.argv[1])); S = line.SETS[sys.argv[2]]
R = lossrun.Runner('t'); F = {n: [R.fp(k, t) for t in S] for n, k in ST.items()}; C = R.cache
keep = [q for q in range(len(S)) if all(F[n][q] + '|utmos22' in C for n in F)]  # a run in progress: the finished sentences
if len(keep) < len(S): print(len(keep), 'of', len(S), 'sentences'); S = [S[q] for q in keep]; F = {n: [f[q] for q in keep] for n, f in F.items()}
have = lambda m: all(f + '|' + m in C for n in F for f in F[n])
CH = np.array([len(ctc_text(t)) for t in S], float); RW = [text.normalise(t) for t in S]; W = np.array([len(r) for r in RW], float)
def loss(n, m): return np.array([C[f + '|' + m][0] for f in F[n]]) * CH
def err(n, m): return np.array([text.edits(r, text.normalise(x[1] if isinstance(x, list) else x)) for r, x in zip(RW, (C[f + '|' + m] for f in F[n]))], float)
G = {}
for j in ('w2v2-base', 'hubert-large'):
    ms = [m for m in (j + '|clean', j + '|tel') if have(m)]
    if ms: G['loss ' + j.split('-')[0]] = (loss, ms, CH); G['WER ' + j.split('-')[0]] = (err, ms, W)
AS = {j: [m for m in (j + '|clean|hyp', j + '|tel|hyp') if have(m)] for j in ('parakeet-tdt', 'moonshine-base', 'whisper-small')}
for j, ms in AS.items():
    if ms: G['WER ' + j.split('-')[0]] = (err, ms, W)
four = [m for ms in AS.values() for m in ms]
if four: G['WER the judges not in the loss'] = (err, four, W); G['WER four judges'] = (err, four + ['hubert-large|clean', 'hubert-large|tel'], W)
b = list(ST)[0]; out = {}
print('| setting | ' + ' | '.join(G) + ' | UTMOS22 | cells worse by 2 SE |'); print('|---' * (len(G) + 3) + '|')
for n in ST:
    row = []; o = out[n] = {}
    for g, (f, ms, w) in G.items():
        k = 1 if f is loss else 100; x = sum(f(n, m) for m in ms) / len(ms)
        if n == b: row.append(('%.3f' if k == 1 else '%.1f') % (k * x.sum() / w.sum())); o[g] = k * x.sum() / w.sum(); continue
        d, se, z = paired(sum(f(b, m) for m in ms) / len(ms), x, w); o[g] = [k * d, k * se, z]
        row.append(('%+.3f +- %.3f (%+.1f)' if k == 1 else '%+.1f +- %.1f (%+.1f)') % (k * d, k * se, z))
    u = np.array([C[f + '|utmos22'] for f in F[n]])
    if n == b: row += ['%.3f' % u.mean(), '']; o['UTMOS22'] = u.mean()
    else:
        d, se, z = paired([C[f + '|utmos22'] for f in F[b]], u, np.ones(len(S))); o['UTMOS22'] = [d, se, z]; row.append('%+.3f +- %.3f (%+.1f)' % (d, se, z))
        bad = []
        for m in four + [m for m in ('hubert-large|clean', 'hubert-large|tel') if have(m)]:
            d, se, z = paired(err(b, m), err(n, m), W); o['cell ' + m] = [100 * d, 100 * se, z]
            if z > 2: bad.append('%s %+.1f' % (m.replace('|hyp', ''), 100 * d))
        row.append(', '.join(bad) or 'none')
    print('| %s | ' % n + ' | '.join(row) + ' |')
if len(sys.argv) > 3: json.dump(out, open(sys.argv[3], 'w'), indent=1, default=float)
