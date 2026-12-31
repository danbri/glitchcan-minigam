"""Stops of the page (stops.mjs) against the teacher's sound with our lengths, and stops.js against the same lines in Python (stopfit.py).   python3 stops.py <stops.json> <pics-*.stops.json> <data file of the stops> <melodies.json of melodies.mjs>"""
import json, os, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../../scripts', H + '/../../../text-20261229/scripts', H + '/../../../natural-20261222/speakers']
import numpy as np; import stopfit as F; J, R, D = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])), json.load(open(sys.argv[3])); M = json.load(open(sys.argv[4])); E = {k: [] for k in ('rule', 'learned')}; Q = []; miss = {k: [0, 0] for k in E}; n = 0
for i, j, s, key, ok, L, op, dp in R:
    r = J[i]; g = M[i]['o']['phones'][j]; p = min(r['sounds'], key=lambda q: abs(q['t0'] - g['t0'])); assert abs(p['t0'] - g['t0']) < .002 and (p['p'] == s or s == 'D'), (p, g, s); n += 1
    for k in E:
        z = [q for q in r[k] if abs(q['from'] - p['t0']) < 1e-6]
        if ok and z: E[k].append((1e3 * (z[0]['open'] - z[0]['from'] - op), z[0]['depth'] - dp, i))
        miss[k][0] += ok and not z; miss[k][1] += bool(z) and not ok
    pic = np.array(r['picture'], float); w = F.numbers(D['table'], (i, j, s, key, ok, L, op, dp), F.seen(pic, p['t0'], p['t1'])); v = str(int(s in ('B', 'D', 'G', 'JH'))); o = np.clip(np.dot(w, D['lines']['open' + v]) / 100, .012, max(.012, L - .002)); d = np.clip(10 * np.dot(w, D['lines']['depth' + v]), 0, 40); z = [q for q in r['learned'] if abs(q['from'] - p['t0']) < 1e-6]
    if z: Q.append((1e3 * (z[0]['open'] - z[0]['from'] - o), z[0]['depth'] - d))
print(n, 'stops in the teacher')
for k, v in E.items(): v = [(a, b) for a, b, _ in v]; v = np.array(v); print(k, len(v), 'time ms: mean %+.1f, middle error %.1f, over 10 ms %.0f %%, over 20 ms %.0f %%; depth dB mean %+.1f, error %.1f' % (v[:, 0].mean(), np.median(np.abs(v[:, 0])), 100 * np.mean(np.abs(v[:, 0]) > 10), 100 * np.mean(np.abs(v[:, 0]) > 20), v[:, 1].mean(), np.abs(v[:, 1]).mean()), '; open in hers and not in ours %d, the other way %d' % tuple(miss[k]))
Q = np.array(Q); print('JavaScript against Python: %d stops, time ms: middle %.3f, largest %.3f; depth dB: middle %.3f, largest %.3f; %d equal in 0.05 ms' % (len(Q), np.median(np.abs(Q[:, 0])), np.abs(Q[:, 0]).max(), np.median(np.abs(Q[:, 1])), np.abs(Q[:, 1]).max(), (np.abs(Q[:, 0]) < .05).sum()))
