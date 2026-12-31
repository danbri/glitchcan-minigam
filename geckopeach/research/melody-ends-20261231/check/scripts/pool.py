"""The author's 60 clips and mine together, paired, SE over the readers (test H).   python3 pool.py <his score name> <his clips.json> <my score name> <my clips.json>"""
import json, sys, numpy as np
R = []
for n, c in zip(sys.argv[1::2], sys.argv[2::2]):
    U, S, C = [json.load(open(f)) for f in (n + '-uqd.json', n + '-sd.json', c)]
    for i in U['vote']: g = lambda p: np.array([np.mean(U[p][i]['u']), np.mean(S[p][i]['u']), np.mean(S[p][i]['q'])]); d = g('vote') - g('p'); R.append((C[i]['reader'], i[:2], C[i]['sex'], *d, d.mean()))
for t, k in (('all', lambda r: 1), ('single statements', lambda r: r[1] == 'st'), ('paragraphs', lambda r: r[1] == 'pa'), ('women', lambda r: r[2] == 'F'), ('men', lambda r: r[2] == 'M')):
    q = [r for r in R if k(r)]; W = {}; [W.setdefault(r[0], []).append(r[3:]) for r in q]; m = np.array([np.mean(v, 0) for v in W.values()]); print(f'{t}, {len(q)} clips, {len(W)} readers: ' + ' | '.join('%+.3f (%.3f)' % v for v in zip(np.array([r[3:] for r in q]).mean(0), m.std(0, ddof=1) / len(m) ** .5)))
