"""Which layer puts known sounds in the correct order?  python3 order.py <dist.json>     rules L1 to L3 of README.md. Needs score.json (gate/score.py) in the folders of our sounds."""
import sys, json, os, itertools, numpy as np
J = json.load(open(sys.argv[1] if sys.argv[1].endswith('.json') else os.path.dirname(os.path.abspath(__file__)) + '/dist.json')); nm = {p.split('/')[-1]: p for p in J}; I = sorted(J[nm['rec']]); N = ['conv%d' % (k + 1) for k in range(7)] + ['in'] + ['L%d' % k for k in range(1, 13)]
LAD = [['rec', 'noise40', 'noise25', 'noise15'], ['world', 'freq40', 'freq20', 'freq10'], ['world', 'time40', 'time80', 'time160'], ['rec', 'ring2', 'ring5', 'ring10']]
OUR = [k for k in ('k8', 'k2', 'y574', 'w574', 'k4', 'k6', 'k9', 'k12', 'n400', 's192', 'x400', 'fit-src', 'fit-mouth') if k in nm]
E = {k: {i: np.r_[np.mean(v['v'][0]), v['v'][0]] * 100 for i, v in json.load(open(nm[k] + '/score.json')).items()} for k in OUR}
def val(k, i, m, j): d = J[nm[k]][i]; return d['spec'] if m == 'spec' else np.mean([d[m][q] for q in j]) if isinstance(j, tuple) else d[m][j]
se = lambda a: np.nanstd(a, ddof=1) / np.sqrt(np.sum(~np.isnan(a)))
def l1(m, j): return np.array([np.mean([val(a, i, m, j) < val(b, i, m, j) for L in LAD for a, b in zip(L[:-1], L[1:])]) for i in I])
def l2(m, j, w, sets=OUR):
    o = []
    for i in I: z = [(val(a, i, m, j) < val(b, i, m, j)) == (E[a][i][w] < E[b][i][w]) for a, b in itertools.combinations([k for k in sets if i in J[nm[k]] and i in E[k]], 2) if abs(E[a][i][w] - E[b][i][w]) > 10]; o.append(np.mean(z) if z else np.nan)
    return np.array(o)
def l3(m, j): return [np.array([val(k, i, m, j) - val('w574', i, m, j) for i in I if i in J[nm[k]]]) for k in ('fit-src', 'fit-mouth') if k in nm]
if __name__ == '__main__':
    S = {w: l2('spec', 0, w) for w in (0, 4)}; near = [k for k in OUR if k not in ('k9', 'k12', 'n400', 's192')]; Sn = l2('spec', 0, 0, near); print('files of our sounds:', {k: (len(J[nm[k]]), round(float(np.mean([v[0] for v in E[k].values()])))) for k in OUR}); print('%-14s known order  | same order as ear | minus spectral | as UTMOS22 | minus spectral | ear, only near sounds | fit-src, fit-mouth minus w574, %%' % 'measure')
    for m, j, n in [('spec', 0, 'spectral loss')] + [(m, j, f'{N[j]} {m}') for m in ('rms', 'cos') for j in range(20)] + [('rms', t, n) for t, n in (((9, 13), 'L2+L6'), ((3, 9, 13), 'conv4+L2+L6'), ((11, 15), 'L4+L8'), ((8, 10, 12, 14), 'L1+3+5+7'))]:
        a, b, u, c = l1(m, j), l2(m, j, 0), l2(m, j, 4), l2(m, j, 0, near); f = lambda v: '%.0f +- %.0f' % (100 * np.nanmean(v), 100 * se(v)); r = [('%+.0f (%d/%d)' % (100 * np.mean(v) / np.mean([val('w574', i, m, j) for i in I]), (v > 0).sum(), len(v))) for v in l3(m, j)]
        print('%-14s %9s    | %9s         | %9s     | %9s  | %9s     | %9s | %s' % (n, f(a), f(b), f(b - S[0]), f(u), f(u - S[4]), f(c), ', '.join(r)))
