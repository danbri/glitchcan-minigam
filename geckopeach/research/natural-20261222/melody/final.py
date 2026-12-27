"""Train the melody network and write it into the voice file.   python3 final.py <corpus.pkl> <man.pkl> <prosody-man.json in> <out.json>
Speakers with number % 5 == 0 are only for the test printed here. Output: q.melody = {net, med (pitch of the man's middle, /3), kinds: {kind: share of each kind of end}, gain}."""
from mel import *
import train as TR, json
C, M = load(*sys.argv[1:3]); K = 6; tr = [o for o in C if not o['held']]; te = [o for o in C if o['held']]
P = [(o, *p) for o in tr + M for p in parts(o) if p[0] != '.']; Z = np.array([tail(o, a, n, b) for o, _, a, n, b in P]); c = kmeans(Z, K); a = assign(c, Z)
share = {k: [round(float(v), 3) for v in (np.bincount(a[[j for j, q in enumerate(P) if q[1] == k]], minlength=K) + .5 * np.bincount(a, minlength=K) / len(a)) / (sum(q[1] == k for q in P) + .5)] for k in KINDS[1:]}
print('ends', np.round(c, 1).tolist()); print(share)
# do the items of one list have the same end more often than two items of different lists?
s = [];  d = []
for o in tr:
    q = [assign(c, tail(o, x, n, y)[None])[0] for k, x, n, y in parts(o) if k == 'list']
    s += [q[i] == q[i + 1] for i in range(len(q) - 1)]
p = np.array(share['list']); print('neighbours in a list with the same end: %.2f (n %d), by chance %.2f' % (np.mean(s), len(s), (p ** 2).sum()))
hp = dict(h=32, ep=60, wd=.05, p=.3, B=512); nets = TR.pack([TR.fit(*rows(tr + M, c), seed=200 + s, **hp) for s in range(2)])
r2 = lambda Y, W, q: np.round(1 - ((Y - q) ** 2 * W).sum(0) / ((Y - (Y * W).sum(0) / W.sum(0)) ** 2 * W).sum(0), 2)
# gain: the spread of the pitch inside a question must be that of speakers not seen, without the man's own deviations
q0 = json.load(open(sys.argv[3])); B = q0['bank']; s = np.array(B['s'][-4:]); R = (np.frombuffer(__import__('base64').b64decode(B['r']), np.int8).reshape(-1, len(B['s']))[:, -4:] * s); res = 0.  # the man's own deviations are not used in questions and commas
va = vb = 0; n = 0
for kd in KINDS[1:]:
    D = [o for o in te if o['kind'] == kd]
    if not D: continue
    X, Y, W = rows(D, c); f = TR.run(nets, X); print('  speakers not seen, %-5s %3d' % (kd, len(D)), 'R2', r2(Y, W, f)); i = 0
    for o in D: m = len(o['y']); y, g, w = Y[i:i + m], f[i:i + m], W[i:i + m]; i += m; va += (((y - y.mean()) ** 2) * w).sum(); vb += (((g - g.mean()) ** 2) * w).sum(); n += w.sum()
gain = float(np.sqrt(max(.01, va / n - res ** 2) / (vb / n))); print('spread inside a question: real %.2f, network %.2f semitones; man\'s deviations %.2f; gain %.2f' % (3 * (va / n) ** .5, 3 * (vb / n) ** .5, 3 * res, gain))
F = __import__('pickle').load(open('/home/user/wt-diff-dl/pros/targets.pkl', 'rb')); med = float(np.median(np.concatenate([F[o['id']]['y'][F[o['id']]['ok'] > 0] for o in M])))
q0['melody'] = dict(about='What a question or a comma does to the pitch. Measured on LibriTTS (CC BY 4.0), %d speakers together; no value of one person. ends: typical ends of a stretch (level before the nucleus, then nine points from the nucleus to the end, semitones); kinds: how often each one comes.' % len({o['spk'] for o in tr}), net=nets, med=round(med / 3, 4), gain=round(gain, 2), ends=[[round(float(v), 2) for v in q] for q in c], kinds=share)
for k in ('yn', 'say', 'tag'): q0['melody']['kinds'][k][:2] = [0, 0]  # no low fall where only the pitch tells that it is a question
q0['melody'].update(commas=1, spread=0); q0['choice']['gain'] = 1.3; q0['irr'].update(start=4.22, on=[[-.015, .0591], [0, .051], [0, .0152], [0, .0067]], onRun=1.39)  # onset.py
json.dump(q0, open(sys.argv[4], 'w'), separators=(',', ':')); print(os.path.getsize(sys.argv[4]), 'bytes', os.path.getsize(sys.argv[3]), 'before')
X, Y, W = rows([o for o in te if o['kind'] == 'yn'][:3], c); json.dump(dict(x=X[:12].tolist(), y=TR.run(nets, X[:12]).tolist()), open(sys.argv[4].replace('.json', '-melody-test.json'), 'w'))
np.save(os.path.dirname(os.path.abspath(sys.argv[2])) + '/centres.npy', c)
