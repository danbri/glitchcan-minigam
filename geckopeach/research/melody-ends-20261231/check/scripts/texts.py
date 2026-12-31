"""Everyday and strange texts (test G), pitch points.   python3 texts.py <points.json>"""
import json, sys, numpy as np
P = json.load(open(sys.argv[1])); KIND = dict(w='one word', a='short answers', l='lists', q='quotes', n='numbers', m='names', s='single', t='ten short statements', p='everyday paragraphs', b='book paragraphs')
def rise(y): l = np.asarray(y, float)[-2:].ravel(); return l[-1] - l.min()
for new, old in (('womanends', 'womanask2'), ('manends', 'manask2')):
    print('\n' + new)
    for k, name in KIND.items():
        R = []; D = []
        for i in P[new]:
            if i[0] != k: continue
            for x, y in zip(P[new][i], P[old][i]):
                if len(x['y']) < 2: continue
                a, b = np.array(x['y']), np.array(y['y']); R.append((rise(b), rise(a), ((a - b) ** 2).mean() ** .5, abs(a - b)[-1].max(), a[-1].mean() - a.mean(), ((a - b) ** 2).mean(1).max() ** .5)); D.append((i, ' '.join(x['words'][-3:]), round(rise(b), 1), round(rise(a), 1)))
        R = np.array(R)
        if len(R): print(f'{name:22s}{len(R):3d} statements; up by 2: today {(R[:, 0] >= 2).sum()}, new {(R[:, 1] >= 2).sum()}; over 1.5: {(R[:, 0] >= 1.5).sum()}, {(R[:, 1] >= 1.5).sum()}; RMS {np.median(R[:, 2]):.2f}; last syllable, a point 3 or more: {(R[:, 3] >= 3).sum()}; a syllable 3 or more (RMS) {(R[:, 5] >= 3).sum()}; ends over the mean {(R[:, 4] > 0).sum()}', [d for d in D if d[3] >= 2])
