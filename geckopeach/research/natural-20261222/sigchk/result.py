"""All comparisons of README.md section 1.   python3 result.py <s.json of gate/score.py --sets --save> [scratch]"""
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../signal'); J = json.load(open(sys.argv[1])); S = sys.argv[2] if len(sys.argv) > 2 else '/home/user/wt-diff-dl/sigchk'; K = ('near6', 'near9', 'fault7', 'utmos', 'EAR'); I = sorted(J['live-s0'])
def net(n): a = np.mean([[J[f'{n}-s{s}'][i][0] for i in I] for s in range(4)], 0) * 100; return np.c_[a, a.mean(1)]
def cmp(A, B, f=net):
    A, B = np.array([f(n) for n in A]), np.array([f(n) for n in B]); d = A - B; q, n = d.shape[:2]; st = d.mean(0).var(0, ddof=1) / n; ms = lambda x: x.mean(1).var(0, ddof=1) if len(x) > 1 else 0 * x.mean((0, 1)); return d.mean((0, 1)), (np.maximum(ms(d), ms(A) + ms(B)) / q + st) ** .5, d
N = 'live y574 h0 h1 a0 a1 k8 v1 v2 v3 d0 d1 c2 d3'.split()
for n in N: v = net(n); print('%-5s' % n, ' '.join('%s %5.1f' % z for z in zip(K, v.mean(0))), '+- %.1f' % (v[:, 4].std(ddof=1) / len(v) ** .5))
P = {'S1 h - a': (['h0', 'h1'], ['a0', 'a1']), 'S5 valve - strict control': (['k8', 'v1', 'v2', 'v3'], ['d0', 'd1', 'c2', 'd3']), 'h1 - live': (['h1'], ['live']), 'h1 - y574': (['h1'], ['y574']), 'h1 - k8': (['h1'], ['k8']), 'h1 - v3': (['h1'], ['v3']), 'h1 - h0': (['h1'], ['h0']), 'v3 - y574': (['v3'], ['y574']), 'v3 - k8': (['v3'], ['k8']), 'v3 - live': (['v3'], ['live']), 'live - k8': (['live'], ['k8'])}
if 'a0x-s3' in J: P['S7 a0x - a0'] = (['a0x'], ['a0']); P['S7 h0 - a0x'] = (['h0'], ['a0x'])
for t, (a, b) in P.items(): m, s, d = cmp(a, b); print('%-26s' % t, '  '.join('%s %+.1f +- %.1f' % z for z in zip(K, m, s)), '| each', ' '.join('%+.1f' % v for v in d.mean(1)[:, 4]), '| lower on %d of %d | %.1f SE' % ((d.mean(0)[:, 4] < 0).sum(), len(I), m[4] / s[4]))
D = lambda n: np.mean([[json.load(open(f'{S}/s/{n}-s{s}/dnsmos.json'))[i] for i in I] for s in range(2)], 0)
for t, (a, b) in P.items():
    if all(os.path.exists(f'{S}/s/{n}-s1/dnsmos.json') for n in a + b): m, s, d = cmp(a, b, D); print('DNSMOS %-26s' % t, '  '.join('%s %+.3f +- %.3f' % z for z in zip(('signal', 'overall', 'P.808'), m, s)), '| overall higher on', (d.mean(0)[:, 1] > 0).sum())
if os.path.exists('whis-s.json'):
    W = json.load(open('whis-s.json')); w = lambda n: np.mean([[[W[f'{n}-s{s}'][i]] for i in I] for s in range(2)], 0)
    for t, (a, b) in P.items():
        if all(f'{n}-s1' in W for n in a + b): m, s, d = cmp(a, b, w); print('Whisper distance %-26s %+.3f +- %.3f | lower on %d' % (t, m[0], s[0], (d.mean(0)[:, 0] < 0).sum()))
