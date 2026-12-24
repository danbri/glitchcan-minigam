"""What changed in a network with an accident: median raw values of the noise outputs on V (recorded times), voiced sounds and all.  python3 outs.py <net.pkl> ...   (light: only the network, no sound)"""
import os, sys, pickle, json, numpy as np
os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../r3net')
from net3 import *
from ctrl import split
D = pickle.load(open(W + 'r3net/data-rel2.pkl', 'rb')); _, va, _ = split(D, json.load(open(W + 'ctrl/usable.json')), 1); N = ('asp', 'hf', 'fr', 'fout'); C = [OUT.index(k) for k in N] + list(range(22, 27)); f = jax.jit(lambda n, a, b, c: net(n, a, b, c)[0])
print('%-24s' % 'median: voiced (all)', *['%14s' % k for k in (*N, 'n0', 'n1', 'n2', 'n3', 'n4')])
for p in sys.argv[1:]:
    q = pickle.load(open(p, 'rb')); s = jax.tree.map(jnp.asarray, q['SH']['net']); nf = 26 if 'vb' in q['SH']['g'] else 23; R, M_ = [], []
    for i in va:
        d = D[i]; j = np.minimum(np.arange(400), len(d['idx']) - 1); r = np.asarray(f(s, d['idx'][j][None], d['flt'][j][None, :, :nf], d['pr'][j][None]))[:len(d['idx']), C]; ph = np.full(len(r), False)
        for a, t, _ in d['al']: ph[int(t[0] * 100):int(t[3] * 100)] = a in VOICED
        R.append(r); M_.append(ph[:len(r)])
    R, M_ = np.concatenate(R), np.concatenate(M_); print('%-24s' % '/'.join(p.split('/')[-2:]).replace('/ema.pkl', ''), *['%6.1f (%5.1f)' % z for z in zip(np.median(R[M_], 0), np.median(R, 0))]); print('    ea', np.round(q['SH']['g']['ea'], 1))
