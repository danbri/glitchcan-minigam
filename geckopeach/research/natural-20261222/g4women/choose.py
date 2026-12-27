"""Which training set predicts the women best (6 folds by text)?  python3 choose.py dur|f0   -> table; keeps the predictions (oof-<form>-<what>.pkl)"""
from four import *
import time
Q = {k: Spk(k) for k in SPK}; W = sys.argv[1]; P = {}; HP = dict(TR.HP[W])
for name, S_, code, hp in (('slt', ['slt'], None, {}), ('clb', ['clb'], None, {}), ('two', ['slt', 'clb'], ['slt', 'clb'], {}), ('two+', ['slt', 'clb'], ['slt', 'clb'], dict(h=72)), ('four', list(SPK), list(SPK), {}), ('four+', list(SPK), list(SPK), dict(h=96)), ('bdl', ['bdl'], None, {}), ('rms', ['rms'], None, {})):
    t = time.time(); D = rows([Q[k] for k in S_], [Q[k].train for k in S_], code); X, Y, w, g, sp = (D['X'], D['Y'], np.ones_like(D['Y']), D['g'], D['sp']) if W == 'dur' else (D['Xf'], D['Yf'], D['Wf'], D['gf'], D['spf'])
    q = cached(f'{name}-{W}', lambda: oof(X, Y, w, g, {**HP, **hp})); u = .5 if W == 'dur' else 3; o = []
    for k in S_: m = sp == k; e = u * np.sqrt(((Y[m] - q[m]) ** 2 * w[m]).sum() / w[m].sum()); P[name, k] = q[m]; o.append('%s RMS %.4f R2 %s' % (k, e, r2(Y[m], w[m], q[m])))
    print('%-6s' % name, ' | '.join(o), '%.0f s' % (time.time() - t), flush=True)
