"""Fits -> small files for the repository: tracks-<cond>.npz per space (decoded control tracks at 10 ms, areas at 5 ms, pulses; float16) and fits.json (loss, times, constants).
  python3 save.py <fit dir> <out dir>"""
import glob, json, os, pickle, sys
import numpy as np
D, O = sys.argv[1:3]; os.makedirs(O, exist_ok=True); J = {}
for t in sorted(os.listdir(D)):
    if not os.path.isdir(f'{D}/{t}'): continue
    Z = {}
    for p in sorted(glob.glob(f'{D}/{t}/*.pkl')):
        q = pickle.load(open(p, 'rb')); i = os.path.basename(p)[:-4]; n = int(q['dur'] * 100) + 2
        J[f'{t}|{i}'] = dict(cond=q['cond'], loss=q['hist'][-1][1], hist=q['hist'], iters=q['iters'], cpu=round(q.get('cpu', 0)), bad=q['bad'], G={k: round(v, 4) for k, v in q['G'].items()}, eq=[round(float(v), 3) for v in q['P']['g']['eq']])
        if t in ('a', 'b', 'c', 'd', 'a-long', 'b-long', 'a-ph1'):
            for k, v in q['X'].items():
                if not (k == 'd' and q['cond'] != 'a'): Z[f'{i}|{k}'] = v[:n].astype(np.float16)
            Z[f'{i}|area'] = q['A'][:2 * n].astype(np.float16)
            Z[f'{i}|gci'] = q['gci'].astype(np.float32); p_ = q['P']['p']
            Z[f'{i}|dt'] = (.0012 * np.tanh(p_['dt'])).astype(np.float32); Z[f'{i}|Rd'] = (.3 + 2.4 / (1 + np.exp(-p_['Rd']))).astype(np.float16); Z[f'{i}|logA'] = p_['logA'].astype(np.float16)
    if Z: np.savez_compressed(f'{O}/tracks-{t}.npz', **Z)
json.dump(J, open(O + '/fits.json', 'w'), indent=0)
print(len(J), 'fits')
