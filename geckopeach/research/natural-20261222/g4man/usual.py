"""A network with habits that always speaks with their usual values (0): the inputs go away, so it has the form of the page.  python3 usual.py <net.pkl> <out.pkl>"""
import sys, pickle, numpy as np
q = pickle.load(open(sys.argv[1], 'rb')); w = q['SH']['net']; n = 3 * q['args']['nz']; a = np.asarray(w['a']); w['a'] = np.concatenate([a[:-22 - n], a[-22:]]); q['args']['nz'] = 0; pickle.dump(q, open(sys.argv[2], 'wb')); print(w['a'].shape)
