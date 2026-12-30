"""The constant error of the aligner on our own voices, for each input of the length network (ridge).   python3 bias.py <out.pkl> <heard.pkl,...> <folder of say.mjs with name/id.json>"""
import pickle, sys, json, os, tempfile, numpy as np; from compare import places
out, hs, d = sys.argv[1:]; X, Y, G, N = [], [], [], []
for h in hs.split(','):
    R = [r for r in pickle.load(open(h, 'rb')) if os.path.exists(f'{d}/{r["reader"]}/{r["id"]}.json')]; t = tempfile.mkdtemp(); O = places(R, t + '/x'); x = np.fromfile(t + '/x', np.float32).reshape(-1, O[0]['S'][0]['inputs']); k = 0
    for r in R:
        J = json.load(open(f'{d}/{r["reader"]}/{r["id"]}.json')); n = len(r['b']); assert n == len(J); m = np.log(np.maximum(.01, r['b'][:, 1] - r['b'][:, 0])); e = m - np.log([q['t1'] - q['t0'] for q in J]); X.append(x[k:k + n]); Y.append(e); G += [hash(r['id']) % 5] * n; N += [r['reader']] * n; k += n
X, Y, G, N = np.concatenate(X), np.concatenate(Y), np.array(G), np.array(N); ok = np.abs(Y) < 1.2
def ridge(X, Y, k=60.): m = X.mean(0); A = X - m; c = np.linalg.solve(A.T @ A + k * np.eye(X.shape[1]), A.T @ (Y - Y.mean())); return c, Y.mean() - m @ c
p = np.zeros(len(Y))
for g in range(5): c, k = ridge(X[(G != g) & ok], Y[(G != g) & ok]); p[G == g] = X[G == g] @ c + k
print('error of one length: SD', Y[ok].std().round(3), 'after the constant error is taken away (other sentences)', (Y - p)[ok].std().round(3), {n: ((Y)[ok & (N == n)].mean().round(3), (Y - p)[ok & (N == n)].std().round(3)) for n in np.unique(N)}); names = np.unique(N)
if len(names) == 2:
    a, b = names; c, k = ridge(X[(N == a) & ok], Y[(N == a) & ok]); q = N == b; print(f'learned on {a} only, tested on {b}: SD {(Y - X @ c - k)[q & ok].std():.3f}')
c, k = ridge(X[ok], Y[ok]); pickle.dump(dict(c=c, k=float(k)), open(out, 'wb'))
