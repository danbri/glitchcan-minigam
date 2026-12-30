"""The losses, the speed and the moved closings of each fit, from the files of fit.py -> one small JSON.   python3 losses.py <folder of the arms> <out.json>"""
import glob, json, sys, numpy as np
K = ('spectrum', 'hubert', 'size', 'phase', 'noise'); O = {}
for p in sorted(glob.glob(sys.argv[1] + '/*/*.npz')):
    a, i = p[:-4].split('/')[-2:]; z = np.load(p); o = O.setdefault(a, {})[i] = dict(steps=int(z['log'][-2, 0]) if len(z['log']) > 2 else 0, start=dict(zip(K, z['log'][0, 1:].round(3).tolist())), end=dict(zip(K, z['log'][-1, 1:].round(3).tolist())), speed=float(z['speed'][0].round(3)), over_limit=float(z['speed'][1].round(2)), seconds=round(float(z['seconds'])))
    n = np.load(sys.argv[1] + f'/now/{i}.npz'); o['closings_ms'] = float((1e3 * np.abs(z['gci'] - n['gci']).mean()).round(3)); o['controls_moved'] = float(np.abs(z['raw'] - n['raw']).mean().round(3))
    if 'am' in z.files: A = z['am'][np.abs(z['am']).sum(1) > .01]; o['amount'] = float(np.sqrt((A ** 2).mean()).round(3)); o['amount_change'] = float(np.sqrt((np.diff(A, axis=0) ** 2).mean()).round(3))
json.dump(O, open(sys.argv[2], 'w'), indent=0)
for a, v in O.items(): print(a, len(v), 'end:', {k: round(float(np.mean([q['end'][k] for q in v.values()])), 3) for k in K}, 'speed %.3f over %.2f %% closings %.3f ms, controls moved %.3f' % tuple(np.mean([q[k] for q in v.values()]) for k in ('speed', 'over_limit', 'closings_ms', 'controls_moved')), 'amounts %s' % [round(float(np.mean([q[k] for q in v.values()])), 3) for k in ('amount', 'amount_change') if k in next(iter(v.values()))])
