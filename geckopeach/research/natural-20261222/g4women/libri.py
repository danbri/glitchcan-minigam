"""Phone lengths of LibriTTS (../melody/collect.py: 372 speakers, CC BY 4.0; only times are used, no sound) as rows for the length network.   python3 libri.py   -> <scratch>/libri.npz {X, y, spk, pid}
Same cut into sentences as ../melody/prep.py. A sentence whose words are those of a test text is left out. ln of the length, moved for each speaker to the common tempo; a speaker with under 200 phones is left out."""
from four import *
import glob, subprocess, re
R = [r for f in sorted(glob.glob('/home/user/wt-diff-dl/r3mel/cor/*.pkl')) for r in pickle.load(open(f, 'rb'))]; W = []; K = []
for r in R:
    w = r['words']; a = 0
    for k, q in enumerate(w):
        nx = w[k + 1]['phones'][0][2] if k + 1 < len(w) else None; q['pause'] = nx is not None and nx - q['phones'][-1][3] > .06
        if q['end'] in ('.', '?', '!') and q['end'] or k == len(w) - 1:
            s = w[a:k + 1]; a = k + 1
            if 2 <= len(s) <= 40: K.append(int(r['spk'])); W.append([dict(t=x['t'], end=x['end'] or ('.' if j == len(s) - 1 else ''), phones=x['phones'], pause=bool(x['pause'] and j < len(s) - 1)) for j, x in enumerate(s)])
json.dump(W, open(S + '/lw.json', 'w')); subprocess.run(['node', H + '/libri.mjs', S + '/lw.json', S + '/lx.f32', S + '/lo.json'], check=True); C = json.load(open(S + '/lo.json')); m = next(c['m'] for c in C if c); X = np.fromfile(S + '/lx.f32', np.float32).reshape(-1, m); at = 0; pl = lambda t: ' '.join(re.sub('[^a-z ]', '', t.lower()).split())
test = {pl(q['text'] if isinstance(q, dict) else q) for f in ('../join/texts-n', '../join/texts-d', '../melody/texts-m', '../melody/texts-m2') for q in (lambda j: j.values() if isinstance(j, dict) else j)(json.load(open(f'{H}/{f}.json')))} | {pl(r['text']) for r in json.load(open(S + '/slt/ref.json')) if json.load(open('/home/user/wt-diff-dl/r3spk/split.json')).get(r['id']) in ('V', 'T20')}
xs, ys, sp_, pid = [], [], [], []; bad = 0
for k, c in zip(K, C):
    if c is None: continue
    n = c['n']; t = np.array(c['t']); x = X[at:at + n]; at += n
    if c['text'] in test: bad += 1; continue
    for j in range(n - 1):
        if 0 < t[j + 1, 0] - t[j, 1] < .06: t[j, 1] = t[j + 1, 0] = (t[j, 1] + t[j + 1, 0]) / 2
    xs.append(x); ys.append(ln(t)[:, 0]); sp_.append(np.full(n, k)); pid += c['ph']
X, y, s, p = cat(xs), cat(ys), cat(sp_), np.array(pid); d = y - np.array([{q: y[p == q].mean() for q in set(p)}[z] for z in p]) if False else y - np.vectorize({q: y[p == q].mean() for q in set(p)}.get)(p); keep = np.ones(len(y), bool)
for k in np.unique(s):
    i = s == k
    if i.sum() < 200: keep[i] = 0
    y[i] -= d[i].mean()
np.savez(S + '/libri.npz', X=X[keep].astype(np.float16), y=y[keep], spk=s[keep], pid=p[keep]); print(keep.sum(), 'phones', len(set(s[keep])), 'speakers; test texts left out', bad); [os.remove(S + '/' + f) for f in ('lw.json', 'lx.f32', 'lo.json')]
