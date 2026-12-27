"""Voices between the speakers: how near is each one to the training speakers (rule S3 of NET.md)?   python3 mixes.py <ema.pkl> <mixes.json> <out.json> [n texts of V, 12]
mixes.json: {name: {mix: [bdl, rms, slt, clb], sections, pitch (Hz)}} (../speakers/persons.py writes it for networks with scaled persons). Each voice reads the first texts of V one time (page code, seed 0). The names bdl rms slt clb (our own copies of the speakers) are added.
(a) likeness to the recordings of each training speaker, (b) to our copy of him, both for three recognisers, against the limits. No `ear` here."""
import sys, json, os, subprocess, itertools, numpy as np
from likeness import voice, like, X, W
H = os.path.dirname(os.path.abspath(__file__)); ck, mx, out = sys.argv[1:4]; n = int(sys.argv[4]) if len(sys.argv) > 4 else 12; SPK = ['bdl', 'rms', 'slt', 'clb']; MX = json.load(open(mx)); V = {**{k: v for k, v in MX.items() if k in SPK}, **MX} if 'bdl' in MX else {**json.load(open(W + 'voices-train.json')), **MX}; tag = os.path.basename(out)[:-5]; D = W + f'mix/{tag}'; os.makedirs(D, exist_ok=True)
json.dump(V, open(D + '/voices.json', 'w')); subprocess.run(['python3', H + '/../../../tools/export-net.py', ck, D + '/net.bin', '--voices', D + '/voices.json'], check=True, stdout=subprocess.DEVNULL); T = json.load(open('/home/user/wt-diff-dl/port/val-text.json')); json.dump(dict(list(T.items())[:n]), open(D + '/t.json', 'w'))
for v in V: subprocess.run(['node', 'say.mjs', D + '/net.bin', D + '/t.json', f'{D}/{v}', 'seed=0', 'voice=' + v], check=True, cwd=H + '/../join', stdout=subprocess.DEVNULL)
SEX = dict(m='bdl rms aew ahw jmk'.split(), w='slt clb ljm lnh eey'.split()); R = {s: voice(W + 'real/' + s) for s in sum(SEX.values(), [])}; O = {v: voice(f'{D}/{v}') for v in V}; J = {}
L = {k: {x: (lambda q: (float(np.median(q)), max(q)))([like(R[a], R[b], k) for a, b in itertools.combinations(g, 2)]) for x, g in SEX.items()} for k in X}; print('limits (a) / (b):', {k: {x: '%.2f / %.2f' % v for x, v in q.items()} for k, q in L.items()})
print('%-10s %-26s %4s %5s |' % ('voice', 'mix', 'tube', 'Hz'), ' | '.join('%-39s' % (k + ': recordings, then our copies') for k in X), '| (a) (b)  largest over the limit')
for v in V:
    x = 'm' if V[v]['sections'] >= 42 else 'w'; a = {k: [like(O[v], R[s], k) for s in SPK] for k in X}; b = {k: [like(O[v], O[s], k) for s in SPK] for k in X}; ea = max(max(a[k]) - L[k][x][0] for k in X); eb = max(max(b[k]) - L[k][x][1] for k in X); J[v] = dict(**V[v], a=a, b=b, over_a=ea, over_b=eb)
    print('%-10s %-26s %4d %5.0f |' % (v, V[v].get('of') or ' '.join('%5.2f' % q for q in V[v]['mix']), V[v]['sections'], V[v]['pitch']), ' | '.join(' '.join('%4.2f' % q for q in a[k]) + '  ' + ' '.join('%4.2f' % q for q in b[k]) for k in X), '| %-4s %-4s %+.2f %+.2f' % ('ok' if ea <= 0 else 'OVER', 'ok' if eb <= 0 else 'OVER', ea, eb), flush=True)
json.dump(dict(limits=L, voices=J), open(out, 'w'))
