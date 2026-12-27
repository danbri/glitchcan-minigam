"""Filters above 7 kHz from another network of the same family (README.md section 6: HuBERT hears only up to 8 kHz, and the S sounds over 8 kHz became too dull).
  python3 top8.py <net.pkl> <net with the good top band.pkl> <out.pkl>      under 6.2 kHz the filters of the first, over 7 kHz those of the second, between them a smooth change (as top() in tools/export-net.py)"""
import sys, pickle, numpy as np
a, b = (pickle.load(open(p, 'rb')) for p in sys.argv[1:3]); assert a['spk'] == b['spk']; g, r = a['SH']['g'], b['SH']['g']
F = np.linspace(0, 8000, 801); mel = lambda f: np.log10(1 + f / 700); x = mel(F) / mel(8000); w = np.clip((F - 6200) / 800, 0, 1); w = w * w * (3 - 2 * w)
def fit(c, q, first):
    B = np.stack([np.cos(np.pi * (j + first) * x) for j in range(24)], 1); y = (1 - w) * (B[:, :len(c)] @ c) + w * (B[:, :len(q)] @ q); o = np.linalg.lstsq(np.vstack([B, 1e-2 * np.eye(24)]), np.r_[y, np.zeros(24)], rcond=None)[0]; e.append(abs(B @ o - y).max()); d.append(y[-1] - (B[:, :len(c)] @ c)[-1]); return o
e, d = [], []; n = len(a['spk']); f = lambda v: np.asarray(v, float); E = [fit(np.r_[f(g['eq'])[i], f(g['eq2'])[i]], np.r_[f(r['eq'])[i], f(r['eq2'])[i]], 1) for i in range(n)]
new = dict(g, eq=np.array([v[:6] for v in E]), eq2=np.array([v[6:] for v in E]), **{k: np.array([fit(f(g[k])[i], f(r[k])[i], 0) for i in range(n)]) for k in ('ea', 'ef', 'el')}); print({k: (np.shape(g[k]), np.shape(new[k])) for k in ('eq', 'eq2', 'ea', 'ef', 'el')}, 'largest error of the fit (ln) %.2f' % max(e));
print('change at 8 kHz (ln), eq / breath ea / hiss ef / floor el:'); [print('  ', s, np.round([d[j * n + i] for j in range(4)], 2)) for i, s in enumerate(a['spk'])]
a['SH']['g'] = new; a['top'] = sys.argv[2].split('/')[-1]; pickle.dump(a, open(sys.argv[3], 'wb'))
