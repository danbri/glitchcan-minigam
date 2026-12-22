"""Interactions and human-control differences from the replacement-test scores (paired bootstrap over sentences).
  python3 -I interactions.py <scores.jsonl> ..."""
import json, sys
import numpy as np
D = {}
for f in sys.argv[1:]:
    for l in open(f):
        o = json.loads(l); D[(o['c'], o['id'], o['j'])] = o
ids = sorted({k[1] for k in D if k[0] == 'raw:rec'}); rng = np.random.default_rng(0); BS = rng.integers(0, len(ids), (4000, len(ids)))


def comb(terms, m):
    """Weighted sum of conditions: value, SE. m: utmos22, ctc or wer (mean of Parakeet and HuBERT, %)."""
    if m == 'wer':
        x = sum(w * np.array([50. * (D[(c, i, 'parakeet-tdt')]['e'] + D[(c, i, 'ctc')]['e']) for i in ids]) for c, w in terms)
        n = np.array([float(D[('raw:rec', i, 'ctc')]['n']) for i in ids])
    else: x = sum(w * np.array([D[(c, i, m)]['v'] for i in ids]) for c, w in terms); n = np.ones(len(ids))
    return x.sum() / n.sum(), (x[BS].sum(1) / n[BS].sum(1)).std()


T = {'shape real, energy real (- ERR)': [('fix:env', 1), ('ERR', -1)], 'shape real, energy engine': [('fix:shape', 1), ('ERR', -1)],
     'shape engine, energy real': [('fix:nrg', 1), ('ERR', -1)],
     'interaction shape x energy': [('fix:env', 1), ('ERR', 1), ('fix:shape', -1), ('fix:nrg', -1)],
     'fix:son': [('fix:son', 1), ('ERR', -1)], 'vow + lrwy + nas one at a time (sum)': [('fix:vow', 1), ('fix:lrwy', 1), ('fix:nas', 1), ('ERR', -3)],
     'interaction son': [('fix:son', 1), ('fix:vow', -1), ('fix:lrwy', -1), ('fix:nas', -1), ('ERR', 2)],
     'fix:b0-2.5k': [('fix:b0-2.5k', 1), ('ERR', -1)], 'interaction 0-1k x 1-2.5k': [('fix:b0-2.5k', 1), ('fix:b0-1k', -1), ('fix:b1-2.5k', -1), ('ERR', 1)],
     'edge30 - mid30 (fix)': [('fix:edge30', 1), ('fix:mid30', -1)], 'edge15 - mid30 (fix, equal time 35 %)': [('fix:edge15', 1), ('fix:mid30', -1)],
     'edge30 - mid15 (fix, equal time 65 %)': [('fix:edge30', 1), ('fix:mid15', -1)],
     'edge15 - mid30 (break)': [('brk:edge15', 1), ('brk:mid30', -1)], 'edge30 - mid15 (break)': [('brk:edge30', 1), ('brk:mid15', -1)],
     'engine env - human env (WORLD)': [('brk:env', 1), ('hum:all', -1)], 'engine env - human env (filter)': [('fbrk:env', 1), ('fhum:env', -1)],
     'EEE - ERR (rule prosody helps the engine)': [('EEE', 1), ('ERR', -1)], 'raw:Ap - raw:B': [('raw:Ap', 1), ('raw:B', -1)],
     'REE - mod:uniform (segment timing pattern + f0)': [('REE', 1), ('mod:uniform', -1)], 'fix:dtw': [('fix:dtw', 1), ('ERR', -1)], 'fix:gv': [('fix:gv', 1), ('ERR', -1)]}
for k in ('vow', 'lrwy', 'nas', 'stop', 'fric', 'edge30', 'mid30', 'edge15', 'mid15'): T[f'break {k}: engine - human donor'] = [('brk:' + k, 1), ('hum:' + k, -1)]
print('| contrast | WER, points | CTC loss | UTMOS22 |\n|---|---|---|---|')
for k, t in T.items():
    r = []
    for m, p in (('wer', 1), ('ctc', 3), ('utmos22', 2)):
        try: v, s = comb(t, m); r.append(f'{v:+.{p}f} ± {s:.{p}f}')
        except KeyError as e: r.append('-')
    print(f'| {k} | ' + ' | '.join(r) + ' |')
