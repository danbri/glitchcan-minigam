"""Is one run equal to two legs with a restart?   python3 same.py <out of the run> <out of the second leg> <train.json to write>"""
import json, pickle, sys, numpy as np
import jax
a, b = (pickle.load(open(p + '/state/state.pkl', 'rb')) for p in sys.argv[1:3]); t, u = (json.load(open(p + '/train.json')) for p in sys.argv[1:3])
d = lambda k: max(float(np.abs(np.asarray(x, float) - np.asarray(y, float)).max()) for x, y in zip(jax.tree.leaves(a[k]), jax.tree.leaves(b[k])))
r = dict(steps_one_run=a['n'], steps_two_legs=b['n'], difference_weights=d('Q'), difference_optimiser=d('st'), difference_discriminators=d('P'), same_order=int(a['order'] == b['order'] and a['p'] == b['p'])); print('PROOF', json.dumps(r)); print('loss one run', [h['train'] for h in t['hist']], 'two legs', [h['train'] for h in u['hist']])
json.dump({**u, 'measures': r}, open(sys.argv[3], 'w')); assert a['n'] == b['n'] and r['same_order']
