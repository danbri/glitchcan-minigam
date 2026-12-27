"""Corpus measurements (collect.py) -> one item for each sentence: features (corpus.mjs) and targets (four pitch values and the level for each syllable, lengths of the phones).
  python3 prep.py <folder of collect.py> <out.pkl>     Pitch: semitones round the median of the speaker. The speaker is only a number (for the split); no name is kept."""
import sys, glob, json, pickle, subprocess, os, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../pros'); from pdata import rime, anchors
R = [r for f in sorted(glob.glob(sys.argv[1] + '/*.pkl')) for r in pickle.load(open(f, 'rb'))]
SP = {s: k for k, s in enumerate(sorted({r['spk'] for r in R}, key=int))}; MED = {s: np.nanmedian(np.concatenate([r['st'] for r in R if r['spk'] == s])) for s in SP}
SD = {s: np.nanstd(np.concatenate([r['st'] for r in R if r['spk'] == s]) - MED[s]) for s in SP}
S = []; W = []
for r in R:
    w = r['words']; a = 0
    for k, q in enumerate(w):
        nx = w[k + 1]['phones'][0][2] if k + 1 < len(w) else None; q['pause'] = nx is not None and nx - q['phones'][-1][3] > .06
        if q['end'] in ('.', '?', '!') and q['end'] or k == len(w) - 1:
            s = w[a:k + 1]; a = k + 1
            if 2 <= len(s) <= 40: S.append((r, s, k == len(w) - 1)); W.append([dict(t=x['t'], end=x['end'] or ('.' if j == len(s) - 1 else ''), phones=x['phones'], pause=bool(x['pause'] and j < len(s) - 1)) for j, x in enumerate(s)])
tmp = sys.argv[2] + '.tmp'; json.dump(W, open(tmp + '1', 'w')); subprocess.run(['node', H + '/corpus.mjs', tmp + '1', tmp + '2'], check=True); C = json.load(open(tmp + '2')); O = []
for (r, s, fin), c, w in zip(S, C, W):
    if c is None: continue
    t = np.array([[p[2], p[3]] for x in s for p in x['phones']]); ph = [dict(p=p) for p in c['ph']]
    for k in range(len(t) - 1):
        if 0 < t[k + 1, 0] - t[k, 1] < .06: t[k, 1] = t[k + 1, 0] = (t[k, 1] + t[k + 1, 0]) / 2
    f = r['st'] - MED[r['spk']]; T = r['t0'] + .01 * np.arange(len(f)); v = np.isfinite(f)
    # octave errors: values more than 9 semitones from the running median of 0.4 s
    g = f.copy(); i = np.flatnonzero(v); m = np.array([np.median(f[i[(i > k - 20) & (i < k + 20)]]) for k in i]); g[i[np.abs(f[i] - m) > 9]] = np.nan; v = np.isfinite(g)
    if v.sum() < 15: continue
    y = np.zeros((len(c['syl']), 4)); ok = np.zeros_like(y); db = np.zeros(len(y))
    for k, q in enumerate(c['syl']):
        z = anchors(*rime(q, ph, t)); y[k] = np.interp(z, T[v], g[v]); ok[k] = [np.abs(T[v] - u).min() < .025 for u in z]; db[k] = np.interp(z[1:3], T, r['db']).mean()
    O.append(dict(spk=SP[r['spk']], ssd=SD[r['spk']], kinds=c['kinds'], kind=c['kinds'][-1], x=np.array(c['x'], np.float32), y=y, ok=ok, db=db - np.median(db), t=t, syl=c['syl'], ph=c['ph'], text=' '.join(x['t'] + x['end'] for x in w), last=fin, pause=[x['pause'] for x in w]))
pickle.dump(O, open(sys.argv[2], 'wb')); from collections import Counter
print(len(R), 'texts,', len(O), 'sentences,', len(SP), 'speakers', Counter(o['kind'] for o in O), 'share of pitch values with voice near %.2f' % np.mean(np.concatenate([o['ok'].ravel() for o in O])), 'SD of a speaker (semitones): %.2f' % np.mean(list(SD.values())))
