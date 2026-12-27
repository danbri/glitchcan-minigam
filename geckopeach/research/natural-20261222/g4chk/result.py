"""All comparisons of README.md.   python3 result.py <scratch> [--save scores-g.json]      reads g/<voice>-s<k>/score4.json, words2.json, dnsmos.json and x/<voice>+<change>/score4.json"""
import sys, os, json, glob, numpy as np
S = sys.argv[1]; K = ('near6', 'near9', 'fault7', 'utmos', 'EAR'); wm = lambda a: np.c_[a, a.mean(1)]; se = lambda d: d.std(0, ddof=1) / len(d) ** .5; G = sorted(json.load(open(os.path.dirname(os.path.abspath(__file__)) + '/texts-g.json')))
one = lambda d: (lambda J: np.array([J[i]['v'] for i in G]))(json.load(open(d + '/score4.json'))); net = lambda n, R=range(4): wm(np.mean([one(f'{S}/g/{n}-s{k}') for k in R], 0)); f = lambda m, s: '  '.join('%s %+.1f +- %.1f' % z for z in zip(K, m, s))
print('## texts G, four renders'); V = 'live h1 u0 u1 m3old m3new bdl w2old w2new k6new slt'.split()
for n in V: v = net(n); print('%-6s' % n, ' '.join('%s %.1f' % z for z in zip(K, v.mean(0))), '+- %.1f' % se(v)[4])
P = 'u0-live u0-h1 h1-live u1-live m3new-m3old m3new-bdl m3new-u0 bdl-u0 w2new-w2old w2new-slt k6new-w2old w2new-k6new'.split()
def wrd(n): J = [json.load(open(f'{S}/g/{n}-s{k}/words2.json')) for k in (0, 1)]; return np.array([np.mean([w[i] for j in J for w in j['wrong'].values()]) for i in G]), sum(J[0]['words'].values())
def dns(n): return np.mean([[json.load(open(f'{S}/g/{n}-s{k}/dnsmos.json'))[i] for i in G] for k in (0, 1)], 0)
for p in P:
    a, b = p.split('-'); d = net(a) - net(b); t = '%-14s %s | lower on %d, %.1f SE' % (p, f(d.mean(0), se(d)), (d[:, 4] < 0).sum(), d[:, 4].mean() / se(d)[4]); t += ' | without UTMOS22 %+.1f +- %.1f' % (d[:, :3].mean(), se(d[:, :3].mean(1)))
    try: (x, N), (y, _) = wrd(a), wrd(b); w = (x - y) * len(G) / N * 100; t += ' | words %.1f, %.1f %% of %d, %+.1f +- %.1f' % (x.sum() / N * 100, y.sum() / N * 100, N, w.mean(), se(w))
    except FileNotFoundError: pass
    try: q = dns(a) - dns(b); t += ' | DNSMOS overall %+.3f +- %.3f P.808 %+.3f +- %.3f' % (q[:, 1].mean(), se(q[:, 1]), q[:, 2].mean(), se(q[:, 2]))
    except FileNotFoundError: pass
    print(t)
A = [net(n, (0, 1)) for n in ('u0', 'u1')]; B = [net(n, (0, 1)) for n in ('g0', 'g1')]; d = np.array(A) - np.array(B); ms = lambda x: np.array(x).mean(1).var(0, ddof=1); s = (np.maximum(ms(d), ms(A) + ms(B)) / 2 + d.mean(0).var(0, ddof=1) / len(G)) ** .5; print('M3 u - g', f(d.mean((0, 1)), s), '| each', d.mean(1)[:, 4].round(1))
if glob.glob(S + '/x/u0+*/score4.json'):
    C = 'spA spB spC rmA rmB rmC boA boB boC mp3 noi ph'.split(); print('## twelve changes, render 0, new minus the voice of the page')
    for a, b in (('u0', 'live'), ('h1', 'live'), ('m3new', 'm3old'), ('w2new', 'w2old'), ('k6new', 'w2old')):
        D = {'clean': net(a, [0]) - net(b, [0])}; L = {}
        for c in C:
            try: x, y = wm(one(f'{S}/x/{a}+{c}')), wm(one(f'{S}/x/{b}+{c}'))
            except FileNotFoundError: continue
            D[c] = x - y; L[c] = y[:, 4].mean()
        m = {c: v[:, 4].mean() for c, v in D.items()}; e = {c: se(v)[4] for c, v in D.items()}; q = [c for c in D if c != 'clean']; print(f'# {a} - {b}: clean %+.1f; %d changes: lower in %d, by over 2 SE in %d, worse by over 2 SE in %d, mean gain %.0f %% of clean, under a half in %s' % (m['clean'], len(q), sum(m[c] < 0 for c in q), sum(m[c] < -2 * e[c] for c in q), sum(m[c] > 2 * e[c] for c in q), 100 * np.mean([m[c] for c in q]) / m['clean'], [c for c in q if m[c] > m['clean'] / 2]))
        for c in D: v = D[c]; print('   %-6s' % c, f(v.mean(0), se(v)), '| without UTMOS22 %+.1f +- %.1f' % (v[:, :3].mean(), se(v[:, :3].mean(1))), '| page voice %.0f' % L[c] if c in L else '')
if '--save' in sys.argv: json.dump({'/'.join(p.split('/')[-3:-1]): {i: v['v'] for i, v in json.load(open(p)).items()} for p in sorted(glob.glob(S + '/[gx]/*/score4.json'))}, open(sys.argv[sys.argv.index('--save') + 1], 'w'))
