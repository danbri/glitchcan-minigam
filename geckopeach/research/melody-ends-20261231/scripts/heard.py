"""Can the change be heard? (rule 10)   python3 heard.py <points.json> ...      statements of two syllables or more; RMS difference of the pitch of new and today, and the largest syllable (RMS over its four points)"""
import json, sys, numpy as np
P = {}
for f in sys.argv[1:]:
    for p, v in json.load(open(f)).items(): P.setdefault(p, {}).update({f + i: s for i, s in v.items()})
for a, b in (('womanends', 'womanask2'), ('manends', 'manask2')):
    R = []
    for i in P[a]:
        for x, y in zip(P[a][i], P[b][i]):
            if x['end'] == '?' or len(x['y']) < 2: continue
            d = np.array(x['y']) - np.array(y['y']); R.append([len(d), len(x['words']), (d ** 2).mean() ** .5, ((d ** 2).mean(1) ** .5).max(), abs(d[-1].mean()), d.mean()])
    R = np.array(R)
    for t, k in (('all', R[:, 0] > 0), ('1 to 3 words', R[:, 1] < 4), ('to 8 syllables', (R[:, 1] > 3) & (R[:, 0] < 9)), ('9 to 15', (R[:, 0] > 8) & (R[:, 0] < 16)), ('16 and more', R[:, 0] > 15)):
        r = R[k]
        if len(r): print(f'{a} less {b}, {t}, {len(r)} statements: RMS middle {np.median(r[:, 2]):.2f} ({np.percentile(r[:, 2], 10):.2f} to {np.percentile(r[:, 2], 90):.2f}); largest syllable, middle {np.median(r[:, 3]):.1f}; both rules met {100 * np.mean((r[:, 2] >= 1.5) & (r[:, 3] >= 3)):.0f} %; RMS 1.5: {100 * np.mean(r[:, 2] >= 1.5):.0f} %, syllable 3: {100 * np.mean(r[:, 3] >= 3):.0f} %')
