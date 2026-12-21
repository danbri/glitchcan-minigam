"""Medians per next-word class of andmeas.py outputs. python3 -I andtable.py <a.json> <b.json> ... [--cls A,V,DH,C]
Record: docs/geckopeach-weaka-20261221.md."""
import sys, json, numpy as np
fs = [a for a in sys.argv[1:] if a.endswith('.json')]
cl = (sys.argv[sys.argv.index('--cls') + 1] if '--cls' in sys.argv else 'A,V,DH,C').split(',')
K = ['word_ms', 'v_ms', 'n_ms', 'd_ms', 'nv_ms', 'nas', 'dip', 'clos', 'burst', 'lowc', 'f1on', 'f2on', 'f2', 'f3on', 'f0rel', 'lev']
print('| next | src | n | ' + ' | '.join(K) + ' |'); print('|' + '---|' * (len(K) + 3))
for c in cl:
    for f in fs:
        R = [r for r in json.load(open(f)) if r['cls'] == c]
        if not R: continue
        cell = lambda k: (lambda q: f'{np.median(q):+.1f}' if k in ('nas', 'dip', 'burst', 'lowc', 'f0rel', 'lev') else f'{np.median(q):.0f}')([r[k] for r in R if r[k] is not None and r[k] == r[k]])
        print(f'| {c} | {f.split("/")[-1].replace(".json", "")} | {len(R)} | ' + ' | '.join(cell(k) for k in K) + ' |')
