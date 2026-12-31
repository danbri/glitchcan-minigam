"""Do yes-or-no questions still go up? python3 ask.py <mel.json of melody.mjs> <k.pkl of say.py>    y..: questions, z..: the same as statements. Semitones: end = pitch at the end of the last vowel or nasal minus the middle of the sentence; rise = end minus the lowest pitch of the last 0.3 s of voice."""
import json, pickle, sys, numpy as np
J, K = json.load(open(sys.argv[1])), pickle.load(open(sys.argv[2], 'rb')); st = lambda h: 12 * np.log2(np.asarray(h) / 100)
def ends(s, v): i = np.flatnonzero(v); e = i[-1]; w = s[v]; last = s[max(0, e - 24):e + 1]; k = int(np.argmin(last)); return s[max(0, e - 1)] - np.median(w), s[max(0, e - 1)] - last[k]
R = {}
for i, d in J.items():
    v = np.array(d['o']['voiced'][:len(d['hz']['o'])]) > 0
    for k in 'oha': R[k, i] = ends(st(np.array(d['hz'][k])), v)
    f = np.array(K[i]['f0'], float).ravel(); on = f > .55 * np.median(f[f > 40]); R['m', i] = ends(np.where(on, st(np.maximum(f, 40)), 0), on)
for k, n in dict(o='ours (mansharp)', a='middle (manboth)', h='older Kokoro network', m='am_michael himself').items():
    for g, t in (('y', 'questions'), ('z', 'statements')): q = np.array([R[k, i] for i in J if i[0] == g]); print(f'{n:22} {t:10} end %+.1f (%.1f) rise %.1f (%.1f); goes up by 2 semitones or more in %d of %d' % (q[:, 0].mean(), q[:, 0].std(ddof=1) / len(q) ** .5, q[:, 1].mean(), q[:, 1].std(ddof=1) / len(q) ** .5, (q[:, 1] >= 2).sum(), len(q)))
