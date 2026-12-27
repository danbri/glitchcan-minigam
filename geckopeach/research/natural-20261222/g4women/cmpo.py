"""Two forms of choose.py, paired by sentence (women, out of the fold).   python3 cmpo.py dur|f0 <A> <B>"""
from four import *
W, A, B = sys.argv[1:4]; SETS = dict(two=['slt', 'clb'], four=list(SPK), slt=['slt'], clb=['clb'], bdl=['bdl'], rms=['rms']); Q = {k: Spk(k) for k in SPK}
def err(n):
    ks = SETS[n.split('+')[0]]; D = rows([Q[k] for k in ks], [Q[k].train for k in ks], None); q = cached(f'{n}-{W}', None); Y, w = (D['Y'], np.ones_like(D['Y'])) if W == 'dur' else (D['Yf'], D['Wf']); e = ((Y - q) ** 2 * w).sum(1); s = D['id'] if W == 'dur' else np.repeat(*zip(*[(i, len(Q[k].F[i]['syl'])) for k in ks for i in Q[k].train])) if False else (D['id'] if W == 'dur' else cat([[i] * len(Q[k].F[i]['syl']) for k in ks for i in Q[k].train])); u, j = np.unique(s, return_inverse=True); return dict(zip(u, np.bincount(j, e) / np.bincount(j, w.sum(1))))
a, b = err(A), err(B); k = .5 if W == 'dur' else 3
for g in (['slt'], ['clb'], ['slt', 'clb'], ['bdl'], ['rms']):
    I = [i for i in a if i in b and i[:3] in g]
    if not I: continue
    x = k * np.sqrt([a[i] for i in I]); y = k * np.sqrt([b[i] for i in I]); t = np.array([i[4:] for i in I]); u, j = np.unique(t, return_inverse=True); d = np.bincount(j, y - x) / np.bincount(j); print('/'.join(g), 'RMS in a sentence %s %.4f, %s %.4f, difference %+.4f +- %.4f (n %d texts)' % (A, x.mean(), B, y.mean(), d.mean(), d.std() / len(d) ** .5, len(u)))
