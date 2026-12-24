"""Fit of the irregularity at the start of a voiced part: medians and 90 % points of the first four periods as in the recordings (pros/jit.pkl: 144 training sentences).   python3 onset.py <texts.json> <scratch>"""
import sys, json, pickle, subprocess, os, io, contextlib, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); texts, tmp = sys.argv[1:3]; sys.argv = sys.argv[:1]; sys.path.insert(0, H)
with contextlib.redirect_stdout(io.StringIO()): from first import det, B
def stat(L): E = np.abs([det(l)[[0, 1, 2, 3, 5]] for l in L if len(l) >= 14]) * 100; return np.r_[np.median(E, 0), np.percentile(E, 90, 0)]
real = stat([np.log(r[:, 1]) for _, r in pickle.load(open(B + 'jit.pkl', 'rb'))])
def sim(I):
    json.dump(I, open(tmp + '/on-in.json', 'w')); subprocess.run(['node', H + '/onset.mjs', texts, tmp + '/on-in.json', tmp + '/on-out.json'], check=True); o = []
    for S in json.load(open(tmp + '/on-out.json')):
        L = []
        for r in S: g = np.array(r['g']); v = np.array(r['v'], int); l = np.log(np.diff(g)); e = np.flatnonzero(np.diff(np.r_[0, v[:-1] & v[1:], 0])); L += [l[x:y] for x, y in zip(e[::2], e[1::2])]
        o.append(stat(L))
    return o
pr = lambda n, s: print('%-9s' % n, 'median', ' '.join('%.2f' % v for v in s[:5]), '  90 %', ' '.join('%.1f' % v for v in s[5:]), flush=True)
mk = lambda x: dict(on=[[-.015, round(float(np.exp(x[0])), 4)], [0, round(float(np.exp(x[1])), 4)], [0, round(float(np.exp(x[2])), 4)], [0, round(float(np.exp(x[3])), 4)]], onRun=round(float(abs(x[4])), 2), start=round(float(max(0, x[5])), 2), nStart=2)
cost = lambda s: float((np.log(s / real) ** 2).sum()); pr('real', real); pr('now', sim([{}])[0]); rng = np.random.default_rng(0); x = np.array([np.log(.04), np.log(.03), np.log(.015), np.log(.008), 1., 2.]); sg = np.array([.4, .4, .5, .5, .3, 1.5])
for it in range(8):
    X = x + sg * rng.normal(size=(20, 6)); X[0] = x; S = sim([mk(q) for q in X]); C = np.array([cost(s) for s in S]); o = np.argsort(C)[:5]; x = X[o].mean(0); sg = X[o].std(0) + .02
pr('new', S[o[0]]); print(json.dumps(mk(X[o[0]])), round(C.min(), 3))
