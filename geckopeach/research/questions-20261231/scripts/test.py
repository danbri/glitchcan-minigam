"""The test of ../README.md, section 4, points 1 to 5, from the sound.   python3 test.py <readers.json of recordings.py on test.clean> <sound.json of the questions> <of the statements>"""
import json, sys, numpy as np; from kinds import kind
R, S, Z = [json.load(open(f)) for f in sys.argv[1:4]]; K = {'plain': 'pq', 'short': 's', 'say': 'd', 'tag': 'g', 'polite': 'l', 'choice': 'c', 'wh': 'w'}; B = {}
for up, end, _, g, r, t in R.values():
    w = t.split(); e = [v[-1] if v[-1] in ',?!.;:' else '' for v in w]; B.setdefault((g, kind([v.rstrip(',?!.;:') for v in w], e)), []).append((up, end))
sh = lambda v: (np.mean(v), (np.mean(v) * (1 - np.mean(v)) / len(v)) ** .5)
for g, F in (('F', ('wdrift', 'wask')), ('M', ('mcalm', 'mask'))):
    print('\n' + dict(F='WOMEN', M='MEN')[g])
    for k in [*K, '.']:
        a = np.array(B.get((g, k), [])); both = np.array(B.get(('F', k), []) + B.get(('M', k), [])); L = [('readers', a), ('readers, women and men', both)] + [(f, np.array([S[f][i] for i in S[f] if i[0] in K[k]] if k != '.' else [*Z[f].values()])) for f in F]; print(k)
        for n, v in L:
            if not len(v): continue
            u = v[:, 0] >= 2; p, q = sh(u); d = p - sh(both[:, 0] >= 2)[0]; m = np.r_[u, both[:, 0] >= 2].mean(); se = (m * (1 - m) * (1 / len(v) + 1 / len(both))) ** .5
            print(f'   {n:24s}{len(v):4d} up {u.sum():3d} = {100 * p:3.0f} ({100 * q:.0f}) %', '' if 'readers' in n else 'less readers %+.0f, in SE %+.1f' % (100 * d, d / max(se, 1e-9)), '| up, all: 25, 50, 75 %', np.round(np.percentile(v[:, 0], [25, 50, 75]), 1), 'SD %.1f' % v[:, 0].std(), '| size of those that go up', np.round(np.percentile(v[u, 0], [25, 50, 75]), 1) if u.any() else '-', '| end over middle', np.round(np.percentile(v[:, 1], [25, 50, 75]), 1))
