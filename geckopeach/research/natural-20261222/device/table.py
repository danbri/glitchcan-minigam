"""The rule of README.md section 3.   python3 table.py <vm.json> <nets a,b> <control nets a,b> [...pairs of lists]
Clean: mean of renders 0 to 3; devices: mean of renders 0 and 1. SE^2 = seed part / seeds + var over the texts / texts, as in ../signal/stats.py. ear x 100; DNSMOS P.808 x 100 (higher is better)."""
import sys, json, numpy as np
sys.path.insert(0, __file__.rsplit('/', 1)[0] + '/../signal' if '/' in __file__ else '../signal'); from stats import compare
J = json.load(open(sys.argv[1])); K = ('near6', 'near9', 'fault7', 'utmos', 'EAR'); DEV = ('', '+speaker', '+room', '+both')
def net(n, d, w='ear'):
    F = [J[f'{n}-s{s}{d}'][w] for s in range(4) if w in J.get(f'{n}-s{s}{d}', {})]; I = sorted(F[0]); a = np.mean([[f[i] for i in I] for f in F], 0) * 100; return np.c_[a, a.mean(1)] if w == 'ear' else a
if __name__ == '__main__':
    A = sys.argv[2:]
    for n in sorted({n for a in A for n in a.split(',')}): print('%-6s' % n, ' | '.join('%s %s' % (d[1:] or 'clean', ' '.join('%4.0f' % v for v in net(n, d).mean(0))) for d in DEV), '| P.808', ' '.join('%.0f' % net(n, d, 'dns')[:, 2].mean() for d in DEV))
    for a, b in zip(A[::2], A[1::2]):
        print(f'\n{a} minus {b}')
        for d in DEV: m, s, t, e = compare(*[[net(n, d) for n in q.split(',')] for q in (a, b)]); p, q = compare(*[[net(n, d, 'dns') for n in z.split(',')] for z in (a, b)])[:2]; print('%-8s' % (d[1:] or 'clean'), '  '.join('%s %+5.1f +- %.1f' % z for z in zip(K, m, s)), '| each', ' '.join('%+.1f' % v for v in e.mean(1)[:, 4]), '| lower on %d of %d' % ((e.mean(0)[:, 4] < 0).sum(), e.shape[1]), '| P.808 %+.1f +- %.1f' % (p[2], q[2]))
