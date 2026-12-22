"""Paired table of settings.  python3 report.py <voice> <set> <settings.json> [seeds] [base name] [out.json]
Mean over the seeds, per sentence; then the paired bootstrap over sentences (loss-20261221/scripts/stats.py). Loss: nats per character
x 1000; WER in points; UTMOS22. +- = 1 SE. clean and telephone separately, and 'fit loss' = CLEAN x clean + (1 - CLEAN) x telephone."""
import json, sys
import numpy as np
import common as c
from common import paired, text, ctc_text
JUDGES = {'parakeet': 'parakeet-tdt|%s|hyp', 'whisper': 'whisper-small|%s|hyp', 'moonshine': 'moonshine-base|%s|hyp', 'hubert': 'hubert-large|%s', 'w2v2': 'w2v2-base|%s'}

class Table:
    def __init__(s, voice, st, ST, seeds=(7,)):
        s.ST, s.S = ST, c.SETS[st]; s.R = c.lossrun.Runner('t', voice); s.C = s.R.cache; s.n = len(s.S)
        s.F = {n: [[s.R.fp(k, t, e) for t in s.S] for e in seeds] for n, k in ST.items()}
        s.RW = [text.normalise(t) for t in s.S]; s.W = np.array([len(r) for r in s.RW], float); s.CH = np.array([len(ctc_text(t)) for t in s.S], float)
    def has(s, m): return np.array([all(f[i] + '|' + m in s.C for F in s.F.values() for f in F) for i in range(s.n)])
    def get(s, n, m): return [[s.C.get(f + '|' + m) for f in F] for F in s.F[n]]
    def loss(s, n, m): return np.mean([[np.nan if x is None else x[0] for x in r] for r in s.get(n, m)], 0) * s.CH
    def err(s, n, m): return np.mean([[np.nan if x is None else text.edits(w, text.normalise(x[1] if isinstance(x, list) else x)) for w, x in zip(s.RW, r)] for r in s.get(n, m)], 0)
    def mos(s, n): return np.mean([[np.nan if x is None else x for x in r] for r in s.get(n, 'utmos22')], 0)
    def cells(s):
        """{column: (function(name) -> per-sentence values, weights, factor)}"""
        o = {}; full = lambda ms: all(s.has(m).any() for m in ms)
        for j in ('w2v2-base', 'hubert-large'):
            if not full([j + '|clean']): continue
            for cn in ('clean', 'tel'): o['loss %s %s' % (j[:6], cn)] = (lambda n, m=j + '|' + cn: s.loss(n, m), s.CH, 1000)
        js = [j for j in ('w2v2-base', 'hubert-large') if full([j + '|clean'])]
        if js: o['fit loss'] = (lambda n: sum(c.CLEAN * s.loss(n, j + '|clean') + (1 - c.CLEAN) * s.loss(n, j + '|tel') for j in js) / len(js), s.CH, 1000)
        have = [j for j, m in JUDGES.items() if full([m % 'clean'])]
        for nm, J in (('WER 4 judges', ['parakeet', 'whisper', 'moonshine', 'hubert']), ('WER 3 unseen judges', ['parakeet', 'whisper', 'moonshine']), ('WER w2v2 + hubert', ['w2v2', 'hubert'])):
            if all(j in have for j in J):
                for lab, cs in (('', ('clean', 'tel')), (' clean', ('clean',)), (' tel', ('tel',))): o[nm + lab] = (lambda n, J=J, cs=cs: sum(s.err(n, JUDGES[j] % q) for j in J for q in cs) / len(J) / len(cs), s.W, 100)
        if full(['utmos22']): o['UTMOS22'] = (s.mos, np.ones(s.n), 1)
        return o

def compare(T, a, b, f, w, k):
    """a minus b: (level b, level a, difference, SE, n)."""
    A, B = f(a), f(b); m = ~(np.isnan(A) | np.isnan(B)); d, se, z = paired(B[m], A[m], w[m])
    return [float(x) for x in (k * B[m].sum() / w[m].sum(), k * A[m].sum() / w[m].sum(), k * d, k * se, m.sum())]

if __name__ == '__main__':
    voice, st, f = sys.argv[1:4]; seeds = [int(x) for x in (sys.argv[4] if len(sys.argv) > 4 else '7').split(',')]
    ST = json.load(open(f)); T = Table(voice, st, ST, seeds); base = sys.argv[5] if len(sys.argv) > 5 else list(ST)[0]; C = T.cells(); out = {}
    print('%s, %s, seeds %s; differences from %s (level in its row)' % (voice, st, seeds, base)); print('| setting | ' + ' | '.join(C) + ' | n |'); print('|---' * (len(C) + 2) + '|')
    for n in ST:
        r = []; k = 0
        for q, (g, w, x) in C.items():
            v = compare(T, n, base, g, w, x); out.setdefault(n, {})[q] = v; k = max(k, v[4]); p = '%.3f' if q == 'UTMOS22' else '%.0f' if 'loss' in q else '%.1f'
            r.append(p % v[0] if n == base else ('%+' + p[1:] + ' +- ' + p + (' **' if abs(v[2]) > 2 * v[3] > 0 else '')) % (v[2], v[3]))
        print('| %s | ' % n + ' | '.join(r) + ' | %d |' % k)
    if len(sys.argv) > 6: json.dump(out, open(sys.argv[6], 'w'), indent=0)
