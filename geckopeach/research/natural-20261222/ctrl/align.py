"""Phone times again, from the recording: 3-state Gaussian-mixture HMMs of one speaker, trained from the PocketSphinx times (embedded Viterbi training), 5 ms frames.
  python3 align.py <dir with ref.json and wav> <out.json> [--notrain id,id]     out: {id: [[phone, [t0, t1, t2, t3], index in ref phones or -1], ...]}  (t1, t2: the state changes)
Also writes <out>.npz with the closure instants of the glottis (epochs.py) and the voiced flags. No value of a synthesiser is used."""
import sys, json, os, numpy as np, soundfile as sf
os.environ.setdefault('OMP_NUM_THREADS', '1')
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts')
import epochs as E
from scipy.fft import dct
d, out = sys.argv[1:3]; NT = set(sys.argv[4].split(',')) if len(sys.argv) > 4 else set(); FS = 16000; H = 80
mel = lambda f: 2595 * np.log10(1 + f / 700)
def bank(n, m, lo=80, hi=7800):
    f = 700 * (10 ** (np.linspace(mel(lo), mel(hi), m + 2) / 2595) - 1); k = np.arange(n // 2 + 1) * FS / n
    return np.maximum(0, np.minimum((k - f[:-2, None]) / (f[1:-1] - f[:-2])[:, None], (f[2:, None] - k) / (f[2:] - f[1:-1])[:, None]))
W = bank(512, 26)
def feats(x):
    n = len(x) // H + 1; xp = np.pad(x, (128, 512)); w = np.hanning(256); fr = np.stack([xp[i * H:i * H + 256] * w for i in range(n)]); s = np.abs(np.fft.rfft(fr, 512)) ** 2
    lm = np.log(s @ W.T + 1e-7); c = dct(lm, norm='ortho', axis=1)[:, :13]; dl = lambda a, k: (np.roll(np.pad(a, ((k, k), (0, 0)), 'edge'), -k, 0) - np.roll(np.pad(a, ((k, k), (0, 0)), 'edge'), k, 0))[k:-k]
    g = np.pad(x, (256, 512)); g = np.stack([g[i * H:i * H + 512] for i in range(n)]); g = g - g.mean(1, keepdims=True); C = np.fft.irfft(np.conj(np.fft.rfft(g[:, :320], 1024)) * np.fft.rfft(g, 1024), 1024)[:, 70:190:4]  # periodicity
    cs = np.cumsum(np.pad(g ** 2, ((0, 0), (1, 0))), 1); ee = np.stack([cs[:, k + 320] - cs[:, k] for k in range(70, 190, 4)], 1); ac = np.max(C / np.sqrt((cs[:, 320:321] + 1e-6) * (ee + 1e-6)), 1)
    return np.concatenate([c, dl(c, 2), dl(dl(c, 2), 2), ac[:, None] * 3], 1)
if __name__ == '__main__':
    R = [r for r in json.load(open(d + '/ref.json'))]; X = {}; G = {}; gf = out.replace('.json', '') + '.npz'; old = np.load(gf) if os.path.exists(gf) else None
    for r in R:
        x, fs = sf.read(f'{d}/{r["id"]}.wav'); x = x / np.abs(x).max() * .5; X[r['id']] = feats(x)
        if old is not None: continue
        g, vo, _, _ = E.epochs(x); G[r['id'] + '|g'] = g; G[r['id'] + '|v'] = vo
    if old is None: np.savez(gf, **G)
    print('features', len(X), flush=True)
    A = np.concatenate(list(X.values())); mu, sd = A.mean(0), A.std(0) + 1e-6
    for k in X: X[k] = (X[k] - mu) / sd
    seq = {}; st = {}
    for r in R:  # phones with an optional silence at each word edge; first segmentation from the reference
        s = [('_', -1)]; P = r['phones']
        for i, p in enumerate(P):
            if i and p['word'] != P[i - 1]['word'] or i and p['t0'] - P[i - 1]['t1'] > .02: s.append(('_', -1))
            s.append((p['p'], i))
        s.append(('_', -1)); seq[r['id']] = s; n = len(X[r['id']]); lab = np.zeros(n, int); t = np.arange(n) * H / FS; j = [k for k, q in enumerate(s) if q[1] >= 0]; lab[:] = 0
        for k in range(len(s)):
            if s[k][1] >= 0:
                p = P[s[k][1]]; m = (t >= p['t0']) & (t < p['t1']); lab[m] = 3 * k + np.minimum(2, ((t[m] - p['t0']) / (p['t1'] - p['t0']) * 3).astype(int))
            elif k:
                a = P[s[k - 1][1]]['t1']; b = P[s[k + 1][1]]['t0'] if k + 1 < len(s) else 9e9; lab[(t >= a) & (t < b)] = 3 * k + 1
        st[r['id']] = lab
    names = sorted({(p, q) for s in seq.values() for p, _ in s for q in range(3 if p != '_' else 1)}); ix = {k: i for i, k in enumerate(names)}; key = lambda p, q: ix[(p, q if p != '_' else 0)]
    tr = [r['id'] for r in R if r['id'] not in NT]
    def em(models, nm):
        F = {k: [] for k in range(len(names))}
        for i in tr:
            s = seq[i]; u = np.array([key(s[z // 3][0], z % 3) for z in range(3 * len(s))])[st[i]]
            for k in np.unique(u): F[k].append(X[i][u == k])
        rng = np.random.default_rng(0); M = []
        for k in range(len(names)):
            Y = np.concatenate(F[k]) if F[k] else np.zeros((1, 40)); m = min(nm, max(1, len(Y) // 60)); c = Y[rng.choice(len(Y), m, replace=False)] if m > 1 else Y.mean(0)[None]; v = np.ones((m, 40)) * (Y.var(0) + .02); w = np.ones(m) / m
            for _ in range(8 if m > 1 else 1):
                l = np.log(w) - .5 * (((Y[:, None] - c) ** 2 / v).sum(2) + np.log(v).sum(1)); p = np.exp(l - l.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); z = p.sum(0) + 1e-6
                c = p.T @ Y / z[:, None]; v = np.maximum(p.T @ Y ** 2 / z[:, None] - c ** 2, .03); w = z / z.sum()
            M.append((c, v, np.log(w)))
        return M
    def score(M, Y): return np.stack([(lambda l: np.logaddexp.reduce(l, 1))(w - .5 * (((Y[:, None] - c) ** 2 / v).sum(2) + np.log(v).sum(1))) for c, v, w in M], 1)
    def vit(M, i):
        s = seq[i]; B = score(M, X[i]); S = [(k, q) for k in range(len(s)) for q in range(3 if s[k][0] != '_' else 1)]; e = np.array([key(s[k][0], q) for k, q in S]); L = B[:, e]; n, m = L.shape; D = np.full(m, -1e18); D[0] = L[0, 0]
        first = np.array([q == 0 for k, q in S])
        if len(S) > 1 and s[0][0] == '_': D[1] = L[0, 1]
        bp = np.zeros((n, m), np.int8); skip = np.array([z >= 2 and S[z][1] == 0 and s[S[z][0]][0] != '_' and s[S[z - 1][0]][0] == '_' for z in range(m)])
        for f in range(1, n):
            c0 = D - .1; c1 = np.r_[-1e18, D[:-1]] - 2.; c2 = np.where(skip, np.r_[-1e18, -1e18, D[:-2]], -1e18) - 2.5; Q = np.stack([c0, c1, c2]); b = Q.argmax(0); D = Q[b, np.arange(m)] + L[f]; bp[f] = b
        z = m - 1 if D[m - 1] > D[m - 2] else m - 2; tot = D[z]; path = np.zeros(n, int)
        for f in range(n - 1, -1, -1): path[f] = z; z -= int(bp[f][z])
        lab = np.array([3 * S[z][0] + (S[z][1] if s[S[z][0]][0] != '_' else 1) for z in path]); return lab, tot / n
    for it, nm in enumerate((1, 1, 1, 2, 2, 4, 4, 4)):
        M = em(None, nm); q = []
        for r in R: st[r['id']], v = vit(M, r['id']); q.append(v)
        dv = []
        for r in R:
            for k, (p, i) in enumerate(seq[r['id']]):
                if i >= 0: f = np.where(st[r['id']] // 3 == k)[0]; dv.append(f[0] * .005 - r['phones'][i]['t0'])
        print(it, nm, 'log-likelihood for a frame %.3f' % np.mean(q), 'shift of the phone start against the reference, ms: median %.1f, |shift| p50 %.1f p90 %.1f' % (1e3 * np.median(dv), 1e3 * np.median(np.abs(dv)), 1e3 * np.percentile(np.abs(dv), 90)), flush=True)
    O = {}
    for r in R:
        o = []; lab = st[r['id']]
        for k, (p, i) in enumerate(seq[r['id']]):
            f = np.where(lab // 3 == k)[0]
            if not len(f): continue
            a, b = f[0] * .005 - .0025, f[-1] * .005 + .0025; q = [a] + [f[lab[f] % 3 >= j][0] * .005 - .0025 for j in (1, 2)] + [b] if p != '_' else [a, a, b, b]; o.append([p, [round(float(max(0, v)), 4) for v in q], i])
        O[r['id']] = o
    json.dump(O, open(out, 'w'))
