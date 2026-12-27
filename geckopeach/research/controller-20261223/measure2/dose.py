"""Does each direct measure see its own fault, and only this one?  python3 dose.py <out.json> <speaker=folder of recordings,folder of damaged sets (damage.py)> ...
The same 10 sentences for all. z against the 18 speakers; * = outside the limits. Last: the change of z against the undamaged recordings of the same speaker, mean of the speakers."""
import sys, os, json, numpy as np, direct as D, limits as L, damage as X
J = json.load(open(D.H + '/limits.json'))['measures']; O = {}; Z = {}
for a in sys.argv[2:]:
    s, d = a.split('='); r, b = d.split(','); R = D.folder(r); I = sorted(i for i in R)[:10]; print('%-14s' % s + ' '.join('%7s' % n for n in D.NAMES))
    for w in ['rec'] + list(X.ALL):
        q = R if w == 'rec' else D.folder(f'{b}/{w}'); q = [q[i] for i in I if i in q]; j = L.judge(J, D.measure(q), D.pitch(q)); O[f'{s}/{w}'] = {n: [None if not np.isfinite(v[0]) else round(v[0], 3), None if not np.isfinite(v[1]) else round(v[1], 2), v[4]] for n, v in j.items()}; Z.setdefault(w, []).append([v[1] for v in j.values()]); print('  %-12s' % w + ' '.join('%6.1f%s' % (v[1], ' ' if v[4] == 'ok' else '*') for v in j.values()), flush=True)
json.dump(O, open(sys.argv[1], 'w')); z = {w: np.array(v) for w, v in Z.items()}; print('change of z, mean of the speakers (x/n: speakers outside the limits because of the damage)')
for w in z:
    if w != 'rec': print('  %-12s' % w + ' '.join('%6.1f ' % q for q in np.nanmean(z[w] - z['rec'], 0)))
