"""Each text: up and end from the sound, up and end from the points.   python3 show.py <texts.json> <points.json> <sound.json> <person=form,person=form>"""
import json, sys, numpy as np
T, P, S = [json.load(open(f)) for f in sys.argv[1:4]]; W = [a.split('=') for a in sys.argv[4].split(',')]; print('up, end from the sound | up, end from the points:', W)
for i in T:
    o = []
    for p, s in W: y = np.array(P[p][i][-1]['y']); l = y[-2:].reshape(-1); o.append('%5.1f %5.1f | %5.1f %5.1f %s' % (*S[s][i], l[-1] - l.min(), l[-1] - np.median(y), '  up' if S[s][i][0] >= 2 else '  --'))
    print(i, '  ||  '.join(o), ' ', T[i])
for p, s in W:
    for g in sorted({i[0] for i in T}): v = np.array([S[s][i] for i in T if i[0] == g]); u = v[:, 0] >= 2; print(p, g, 'up %d of %d' % (u.sum(), len(v)), 'middle size of those %.1f' % (np.median(v[u, 0]) if u.any() else 0), 'SD of up %.1f' % v[:, 0].std(), 'end middle %.1f' % np.median(v[:, 1]))
