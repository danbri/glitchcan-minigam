"""Are the lengths inside Kokoro those of its sound? An aligner (3-state Gaussian HMMs, features of ../ctrl/align.py, 5 ms) that learned only from recordings of bdl and rms finds the phones in Kokoro's sound.
  python3 truth.py <l50.json> <folder of Kokoro sounds, 24 kHz>       also: the error of the aligner on a speaker that it does not know (learn bdl, find rms, and the reverse; reference: that speaker's own aligner)
Writes al-kokoro.json (phone times found in the sound) into the folder."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import json, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); a0 = sys.argv; sys.argv = ['align.py', 'x', 'x']; sys.path.insert(0, H + '/../ctrl'); import align as A; sys.argv = a0
S = '/home/user/wt-diff-dl/r3spk/'; FR = .005; rng = np.random.default_rng(0)
def norm(X): Z = np.concatenate(list(X.values())); m, s = Z.mean(0), Z.std(0) + 1e-6; return {k: (v - m) / s for k, v in X.items()}
def feats(f): x, fs = sf.read(f); x = resample_poly(x, 2, 3) if fs == 24000 else resample_poly(x, 1, 3) if fs == 48000 else x; return A.feats(x / np.abs(x).max() * .5)
def speaker(s, ids):
    al = json.load(open(S + s + '/al.json')); return norm({i: feats(f'{S}{s}/wav/{s}-{i}.wav') for i in ids}), {i: al[f'{s}-{i}'] for i in ids}
def collect(X, al, F):
    for i in X:
        t = np.arange(len(X[i])) * FR
        for p, q, k in al[i]:
            if k < 0 or p == '_': m = (t >= q[0]) & (t < q[3]); F.setdefault(('_', 0), []).append(X[i][m]); continue
            for z in range(3): F.setdefault((p, z), []).append(X[i][(t >= q[z]) & (t < q[z + 1])])
def gmm(F, nm=6):
    M = {}
    for k, v in F.items():
        Y = np.concatenate(v); Y = Y[rng.choice(len(Y), min(len(Y), 4000), replace=False)] if len(Y) else np.zeros((1, 40)); m = min(nm, max(1, len(Y) // 60)); c = Y[rng.choice(len(Y), m, replace=False)] if m > 1 else Y.mean(0)[None]; s = np.ones((m, 40)) * (Y.var(0) + .02); w = np.ones(m) / m
        for _ in range(8): l = np.log(w) - .5 * (((Y[:, None] - c) ** 2 / s).sum(2) + np.log(s).sum(1)); p = np.exp(l - l.max(1, keepdims=True)); p /= p.sum(1, keepdims=True); z = p.sum(0) + 1e-6; c = p.T @ Y / z[:, None]; s = np.maximum(p.T @ Y ** 2 / z[:, None] - c ** 2, .05); w = z / z.sum()
        M[k] = (c, s, np.log(w))
    return M
def find(M, X, P, W):
    """-> t0, t1 of each phone (s)"""
    s = [('_', -1)]
    for k, p in enumerate(P):
        if k and W[k] != W[k - 1]: s.append(('_', -1))
        s.append((p, k))
    s.append(('_', -1)); Z = [(k, q) for k in range(len(s)) for q in range(3 if s[k][0] != '_' else 1)]; key = [(s[k][0], q) for k, q in Z]; B = {}
    for u in set(key): c, v, w = M[u]; l = w - .5 * (((X[:, None] - c) ** 2 / v).sum(2) + np.log(v).sum(1)); B[u] = np.logaddexp.reduce(l, 1)
    L = np.stack([B[u] for u in key], 1); n, m = L.shape; D = np.full(m, -1e18); D[0] = L[0, 0]; D[1] = L[0, 1]; bp = np.zeros((n, m), np.int8); skip = np.array([z >= 2 and Z[z][1] == 0 and s[Z[z][0]][0] != '_' and s[s and Z[z - 1][0]][0] == '_' for z in range(m)])
    for f in range(1, n): Q = np.stack([D - .1, np.r_[-1e18, D[:-1]] - 2., np.where(skip, np.r_[-1e18, -1e18, D[:-2]], -1e18) - 2.5]); b = Q.argmax(0); D = Q[b, np.arange(m)] + L[f]; bp[f] = b
    z = m - 1 if D[m - 1] > D[m - 2] else m - 2; path = np.zeros(n, int)
    for f in range(n - 1, -1, -1): path[f] = z; z -= int(bp[f][z])
    o = np.zeros((len(P), 2)); own = np.array([s[k][1] for k, _ in Z])[path]
    for k in range(len(P)): f = np.where(own == k)[0]; o[k] = (f[0] * FR - FR / 2, f[-1] * FR + FR / 2) if len(f) else np.nan
    return o
KIND = lambda p: 'vowel' if p in 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split() else 'stop' if p in 'P B T D K G CH JH DX'.split() else 'fricative' if p in 'F V TH DH S Z SH ZH HH'.split() else 'nasal' if p in ('M', 'N', 'NG') else 'glide'
def report(name, E, K, first):
    e = np.concatenate(E); k = np.concatenate(K); ok = np.isfinite(e); e, k = e[ok], k[ok]; s = np.median(e); d = np.abs(e - s) * 1e3; print(f'{name}: {len(e)} starts, shift {1e3 * s:+.1f} ms; distance after it: median {np.median(d):.1f}, mean {d.mean():.1f}, 90 % {np.percentile(d, 90):.1f} ms; over 25 ms {100 * (d > 25).mean():.0f} %, over 40 ms {100 * (d > 40).mean():.0f} %'); print('    median by kind:', ', '.join(f'{c} {np.median(d[k == c]):.0f}' for c in ('vowel', 'stop', 'fricative', 'nasal', 'glide'))); return float(s)
if __name__ == '__main__':
    L = json.load(open(sys.argv[1])); d = sys.argv[2]; test = list(L); al = {s: json.load(open(S + s + '/al.json')) for s in ('bdl', 'rms')}; tr = [i[4:] for i in al['bdl'] if i[4:] not in L and f'rms-{i[4:]}' in al['rms']]; tr = [tr[k] for k in rng.choice(len(tr), 250, replace=False)]; FE = {}; X = {}
    for s in ('bdl', 'rms'): X[s] = speaker(s, tr + test); FE[s] = {}; collect({i: X[s][0][i] for i in tr}, X[s][1], FE[s])
    for a, b in (('bdl', 'rms'), ('rms', 'bdl')):
        M = gmm(FE[a]); E = []; K = []
        for i in test: o = find(M, X[b][0][i], L[i]['p'], L[i]['w']); r = {q[2]: q[1] for q in X[b][1][i] if q[2] >= 0}; E.append(o[:, 0] - np.array([r[k][0] if k in r else np.nan for k in range(len(o))])); K.append(np.array([KIND(p) for p in L[i]['p']]))
        report(f'aligner of {a} on {b} (error of the method)', E, K, 0)
    M = gmm({k: FE['bdl'].get(k, []) + FE['rms'].get(k, []) for k in {**FE['bdl'], **FE['rms']}}); XK = norm({i: feats(f'{d}/{i}.wav') for i in test}); O = {i: find(M, XK[i], L[i]['p'], L[i]['w']) for i in test}; K = [np.array([KIND(p) for p in L[i]['p']]) for i in test]
    s = report('Kokoro: sound minus inside', [O[i][:, 0] - np.array(L[i]['t0']) for i in test], K, 0)
    ends = [O[i][:, 1] - np.array(L[i]['t1']) for i in test]; report('Kokoro: ends', ends, K, 0)
    a = np.concatenate([np.log(np.diff(O[i], axis=1)[:, 0].clip(.01)) for i in test]); b = np.concatenate([np.log((np.array(L[i]['t1']) - np.array(L[i]['t0'])).clip(.01)) for i in test]); ok = np.isfinite(a); print('lengths: correlation (ln) %.2f' % np.corrcoef(a[ok], b[ok])[0, 1])
    # pauses: seen in the sound where the aligner leaves 50 ms or more between two words
    q = [(L[i]['pause'][L[i]['w'][k]], float(O[i][k + 1, 0] - O[i][k, 1])) for i in test for k in range(len(O[i]) - 1) if L[i]['w'][k] != L[i]['w'][k + 1]]; q = np.array(q); print('pauses: inside %d, in the sound (50 ms or more) %d, both %d' % ((q[:, 0] > 0).sum(), (q[:, 1] >= .05).sum(), ((q[:, 0] > 0) & (q[:, 1] >= .05)).sum()))
    json.dump({i: np.round(O[i], 4).tolist() for i in test}, open(d + '/al-kokoro.json', 'w'))
