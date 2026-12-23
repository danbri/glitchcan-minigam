"""swapeval.py <work dir>: scores the hybrids of swap.py. Unit: the gap between World(real) = rrrr (0) and World(ours) = oooo (1) of the same base, per measure. -> swap.json and tables.
knnK: bank without the base AND without the second human; faultK: the same speakers out of the fit; other half of the sentences; utmos if scored."""
import itertools, json, math, os, sys
import numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); W = sys.argv[1]
import evalear as V, glob
KN = {1: 0, 3: 1, 6: 2, 9: 3, 12: 4}; UT = json.load(open(W + '/score/utmos.json')); half = V.half
def load(s): z = np.load(f'{W}/feat/{s}.npz'); return {k: z[k] for k in z}
def scorer(m, out):
    if m == 'utmos': return lambda s, f: np.array([-UT.get(f'{s}/{i}', {}).get('utmos22', np.nan) for i in f['ids']])
    k, l = m.rstrip('0123456789'), int(m.lstrip('abcdefghijklmnopqrstuvwxyz')); SP = [s for s in V.SP if s not in out]; hs = lambda ids: np.array([half[i] for i in ids])
    if k == 'knn':
        j = KN[l]; bank = {}
        for h in (0, 1):
            b = []
            for s in SP:
                f = V.F['real-' + s]; c = np.r_[0, np.cumsum(f['nf'])]; b += [f['fr'][j][a:e:2].astype(np.float32) for a, e, i in zip(c, c[1:], f['ids']) if half[i] != h]
            bank[h] = np.concatenate(b)
        def go(s, f):
            c = np.r_[0, np.cumsum(f['nf'])]; o = []
            for a, e, i in zip(c, c[1:], f['ids']): x = f['fr'][j][a:e].astype(np.float32); b = bank[half[i]]; o.append(np.sqrt(np.maximum(((x ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * x @ b.T).min(1), 0)).mean())
            return np.array(o)
        return go
    M = {}
    for h in (0, 1):
        tr = lambda s: V.X(s, l)[hs(V.F[s]['ids']) != h]; M[h] = V.ridge([tr('real-' + s) for s in SP], [tr(s) for s in V.F if V.fam(s) == 'fault' and V.spk(s) not in out and V.flt(s) not in ('noise20', 'slow')])
    def go(s, f): X = np.concatenate([f['mu'][:, l], f['sd'][:, l]], 1).astype(np.float64); h = hs(f['ids']); return np.where(h == 0, M[0](X), M[1](X))
    return go
if __name__ == '__main__':
    R = {}; MS = ['knn3', 'knn6', 'knn9', 'fault4', 'fault7'] + (['utmos'] if any('swap-' in k for k in UT) else [])
    for m in MS:
        for t, out in (('bdl', ('bdl', 'rms')), ('slt', ('slt', 'clb'))):
            g = scorer(m, out); S = {os.path.basename(p)[5:-4]: load(os.path.basename(p)[:-4]) for p in glob.glob(f'{W}/feat/swap-{t}-*.npz')}; v = {k: g('swap-' + k, f) for k, f in S.items()}; R[m, t] = v
    row = lambda c: ' | '.join(c); fmt = lambda x: '%+.2f +- %.2f' % (np.nanmean(x), np.nanstd(x, ddof=1) / math.sqrt(np.isfinite(x).sum()))
    J = {}
    def gapped(m, t): v = R[m, t]; a = v[t + '-us-rrrr']; G = np.nanmean(v[t + '-us-oooo'] - a); return v, a, G
    print('## Shapley shares of the gap (four properties, order-free), base bdl / slt\n\n| measure | ' + row(['envelope', 'periodicity', 'f0 contour', 'timing', 'gap in the raw unit']) + ' |\n|' + '---|' * 6)
    for m in MS:
        cells = []
        for q in range(4):
            tx = []
            for t in ('bdl', 'slt'):
                v, a, G = gapped(m, t); sh = 0
                for r in range(4):
                    for o in itertools.combinations([x for x in range(4) if x != q], r):
                        w = math.factorial(r) * math.factorial(3 - r) / 24; c = lambda s: ''.join('o' if x in s else 'r' for x in range(4)); sh = sh + w * (v[f'{t}-us-{c(o + (q,))}'] - v[f'{t}-us-{c(o)}'])
                tx.append(fmt(sh / G)); J[f'{m}|{t}|shapley|{q}'] = [float(np.nanmean(sh / G)), float(np.nanstd(sh / G, ddof=1) / 12 ** .5)]
            cells.append(' / '.join(tx))
        print(f'| {m} | ' + row(cells) + ' | ' + ' / '.join('%.2f' % gapped(m, t)[2] for t in ('bdl', 'slt')) + ' |')
    print('\n## One part exchanged, all else kept (real time axis). d: our part put into the real one, minus the same part of a second human. u: real part put into ours: share of the gap that closes\n')
    N = ['env', 'per', 'f0', 'ltas', 'gain', 'fine', 'slow', '0-1k', '1-2.5k', '2.5-4k', '4-8k', 'voiced']; code = {'env': ('orr', 'roo'), 'per': ('ror', 'oro'), 'f0': ('rro', 'oor')}
    print('| part | ' + row([f'{m} {t}, d (ours, human) and u' for m in MS for t in ('bdl', 'slt')]) + ' |\n|' + '---|' * (1 + 2 * len(MS)))
    for n in N:
        cells = []
        for m in MS:
            for t in ('bdl', 'slt'):
                v, a, G = gapped(m, t); d, u = (code[n][0] + 'r', code[n][1] + 'r') if n in code else ('d-' + n, 'u-' + n); base = v[f'{t}-us-ooor']; x, y, z = v[f'{t}-us-{d}'] - a, v[f'{t}-hum-{d}'] - a, base - v[f'{t}-us-{u}']; H = np.nanmean(v[f'{t}-us-ooor'] - a)
                cells.append('%+.2f, %+.2f; %+.2f' % (np.nanmean(x) / G, np.nanmean(y) / G, np.nanmean(z) / H)); J[f'{m}|{t}|{n}'] = [float(np.nanmean(q)) for q in (x / G, y / G, z / H)] + [float(np.nanstd(q, ddof=1) / 12 ** .5) for q in (x / G, y / G, z / H)]
        print(f'| {n} | ' + row(cells) + ' |')
    print('\nour voice on the real time axis (ooor) and the second human there (hum ooor), in units of the gap: ', {f'{m} {t}': [round(float(np.nanmean(R[m, t][f'{t}-{k}-ooor'] - R[m, t][f'{t}-us-rrrr']) / gapped(m, t)[2]), 2) for k in ('us', 'hum')] for m in MS for t in ('bdl', 'slt')})
    json.dump(J, open(W + '/swap.json', 'w'))
