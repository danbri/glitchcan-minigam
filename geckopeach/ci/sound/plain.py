"""The network that is heard (ema.pkl) as plain float32 arrays, names net/a, s/a, g/eq ...   python3 plain.py <ema.pkl> <out.npz>"""
import json, pickle, sys, numpy as np
q = pickle.load(open(sys.argv[1], 'rb')); A = {f'{a}/{b}': np.asarray(v, np.float32) for a, u in q['SH'].items() for b, v in u.items()}; assert all(np.isfinite(v).all() for v in A.values())
np.savez_compressed(sys.argv[2], **A, about=json.dumps(dict(persons=q['spk'], step=q['step'], heldout=q['val'], args=q['args']))); print(sys.argv[2], sum(v.size for v in A.values()), 'values')
