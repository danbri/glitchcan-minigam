"""How fast do the fitted articulators move, against the planner? RMS speed, and the share of the movement power above 8 Hz and 15 Hz, for the decoded tracks (10 ms), in the units of the engine.
  python3 speeds.py <fit dir> <tracks-B.json> tag,tag"""
import glob, json, os, pickle, sys
import numpy as np, synth as S
D, B, tags = sys.argv[1:4]; ks = [k for k in S.ART if k not in ('tipPlace', 'bodyPlace')] + ['velum']
def st(v, n):
    v = np.asarray(v)[:n]; s = np.diff(v) / .01; w = np.hanning(n); p = np.abs(np.fft.rfft((v - v.mean()) * w)) ** 2; f = np.fft.rfftfreq(n, .01); return [np.sqrt((s ** 2).mean()), 100 * p[f > 8].sum() / p.sum(), 100 * p[f > 15].sum() / p.sum()]
PB = json.load(open(B)); ref = {}
print('%-12s' % 'tag', ' '.join('%-16s' % k for k in ks), '(rms speed, % of power above 8 Hz, above 15 Hz)')
for t in tags.split(','):
    r = {k: [] for k in ks}
    for p in sorted(glob.glob(f'{D}/{t}/*.pkl')) if t != 'planner' else sorted(glob.glob(f'{D}/a-long/*.pkl')):
        i = os.path.basename(p)[:-4]; q = pickle.load(open(p, 'rb')); n = int(q['dur'] * 100)
        for k in ks: r[k].append(st(np.array(PB[i]['x'])[:n, (list(S.ART) + ['velum']).index(k)] if t == 'planner' else q['X'][k], min(n, len(PB[i]['x'])) if t == 'planner' else n))
    print('%-12s' % t, ' '.join('%5.1f %4.1f %4.1f ' % tuple(np.mean(r[k], 0)) for k in ks))
