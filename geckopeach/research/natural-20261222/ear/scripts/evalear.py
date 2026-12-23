"""evalear.py <work dir> [layers]: all measures as machine distances, one table against the rules T1 to T7 (README, section 3) -> <work>/eval.json.
Fits (ridge to -1 real, +1 machine, on pooled mean and SD of a WavLM layer) are always scored on speakers, sentences (halves) and systems that they did not see:
  faultK  real against real speech with one fault (no TTS at all; for a fault row, that fault is not in the fit either)
  ttsK    real against other TTS (eSpeak, Kitten, Kokoro, ours; the family of the scored clip is left out)
  bothK   the two together
  knnK    no fit: mean distance of each frame to its nearest frame of the other real speakers, other sentences (PCA space, layer K)"""
import glob, json, os, sys
import numpy as np
W = sys.argv[1]; LAY = (1, 3, 6, 9, 12)
F = {}
for p in sorted(glob.glob(W + '/feat/*.npz')):
    if 'swap-' in p or 'fresh-' in p or 'probe-' in p: continue
    z = np.load(p); F[os.path.basename(p)[:-4]] = {k: z[k] for k in z}
SP = ['bdl', 'rms', 'aew', 'clb', 'slt', 'ljm', 'lnh']; IDS = sorted({i for s in SP for i in F['real-' + s]['ids']}); half = {i: k // 2 % 2 for k, i in enumerate(IDS)}
fam = lambda s: 'real' if s.startswith('real-') and '+' not in s else 'fault' if s.startswith('real-') else 'ours' if s[:3] in ('man', 'wom', 'lr-') else s.split('-')[0]
spk = lambda s: s.split('-')[1].split('+')[0] if s.startswith('real-') else None
flt = lambda s: s.split('+')[1] if '+' in s else None
def X(s, l, how='ms'): f = F[s]; return np.concatenate([f['mu'][:, l], f['sd'][:, l]], 1).astype(np.float64)
def ridge(R, M, lam=.3):
    """Balanced ridge regression, dual form. R, M: lists of arrays (real, machine groups; each group has the same weight in its class)."""
    R, M = [r for r in R if len(r)], [m for m in M if len(m)]; A = np.concatenate(R + M); w = np.concatenate([np.full(len(r), 1 / len(R) / len(r)) for r in R] + [np.full(len(m), 1 / len(M) / len(m)) for m in M]); y = np.r_[-np.ones(sum(map(len, R))), np.ones(sum(map(len, M)))]
    c = np.concatenate(R); mu, sd = c.mean(0), c.std(0) + 1e-4; Z = (A - mu) / sd; w = w / w.sum(); m = w @ Z; ym = w @ y; q = np.sqrt(w)[:, None]; B = (Z - m) * q; K = B @ B.T; a = np.linalg.solve(K + lam * np.trace(K) / len(K) * np.eye(len(K)), (y - ym) * q[:, 0]); v = B.T @ a
    return lambda x: ((x - mu) / sd - m) @ v + ym
def fitted(kind, l):
    C = {s: X(s, l) for s in F}; H = {s: np.array([half.get(i, -1) for i in F[s]['ids']]) for s in F}; O = {s: np.zeros(len(C[s])) for s in F}; memo = {}
    def model(h, k, t, fm):
        key = (h, k, t, fm)
        if key in memo: return memo[key]
        tr = lambda s: C[s][H[s] != h] if h >= 0 else C[s]
        R = [tr('real-' + s) for s in SP if s != k]; M = []
        if kind in ('fault', 'both'): M += [tr(s) for s in F if fam(s) == 'fault' and spk(s) != k and flt(s) not in (t, 'noise20', 'slow')]
        if kind in ('tts', 'both'):
            T = [s for s in F if fam(s) in ('espeak', 'kitten', 'kokoro', 'ours') and '+' not in s and fam(s) != fm and not s.startswith('lr-')]; M += [tr(s) for s in T] * (3 if kind == 'both' else 1)
        memo[key] = ridge(R, M); return memo[key]
    for s in F:
        for h in (0, 1) if s != 'real-libri' else (-1,):
            i = H[s] == h if h >= 0 else np.ones(len(C[s]), bool)
            if i.any(): O[s][i] = model(h, spk(s) if spk(s) != 'libri' else None, flt(s) if fam(s) == 'fault' else None, fam(s))(C[s][i])
    return O
def knn(j):
    B = {}
    for s in F:
        f = F[s]; c = np.r_[0, np.cumsum(f['nf'])]; B[s] = [f['fr'][j][a:b].astype(np.float32) for a, b in zip(c, c[1:])]
    O = {}; rng = np.random.default_rng(0)
    bank = {(k, h): np.concatenate([x[::2] for s in SP if s != k for x, i in zip(B['real-' + s], F['real-' + s]['ids']) if half[i] != h]) for k in SP + [None] for h in (0, 1)}
    for s in F:
        o = []
        for x, i in zip(B[s], F[s]['ids']):
            b = bank[spk(s) if spk(s) in SP else SP[rng.integers(7)], half.get(i, 0)]; d = (x ** 2).sum(1)[:, None] + (b ** 2).sum(1)[None] - 2 * x @ b.T; o.append(np.sqrt(np.maximum(d.min(1), 0)).mean())
        O[s] = np.array(o)
    return O
def judges():
    O = {}
    for p in glob.glob(W + '/score/*.json'):
        for q, v in json.load(open(p)).items():
            s, i = q.split('/')
            for k, x in v.items(): O.setdefault('-' + k, {}).setdefault(s, {})[i] = -x
    return {k: {s: np.array([v[s].get(i, np.nan) for i in F[s]['ids']]) for s in F if s in v} for k, v in O.items()}
def auc(a, b):
    a, b = a[np.isfinite(a)], b[np.isfinite(b)]; return float((a[:, None] > b[None]).mean() + .5 * (a[:, None] == b[None]).mean())
MEN = ['real-bdl', 'real-rms', 'real-aew']; WOM = ['real-clb', 'real-slt', 'real-ljm', 'real-lnh']
def report(O):
    m = lambda s: float(np.nanmean(O[s])); r = {'man': np.mean([m(s) for s in MEN]), 'woman': np.mean([m(s) for s in WOM])}; G = {v: m(v + '-now') - r[v] for v in r}; o = {'G': G}
    allr = {v: np.concatenate([O[s] for s in S]) for v, S in (('man', MEN), ('woman', WOM))}; sdr = {v: float(np.nanstd(allr[v])) for v in allr}; o['dprime'] = {v: G[v] / np.sqrt((sdr[v] ** 2 + np.nanstd(O[v + '-now']) ** 2) / 2) for v in G}
    o['T1'] = {v: auc(O[v + '-now'], allr[v]) for v in r}; rel = lambda s, v: (m(s) - r[v]) / G[v]; o['rel'] = {}
    for s in O:
        if '+' in s or s in MEN + WOM: continue
        v = 'woman' if s.startswith('woman') or s.endswith('-f') or 'af_' in s else 'man'; o['rel'][s] = (m(s) - np.mean(list(r.values()))) / np.mean(list(G.values())) if s == 'real-libri' else rel(s, v)
    o['relspk'] = {s: rel(s, 'man' if s in MEN else 'woman') for s in MEN + WOM}
    d = O['man-now'] - O['man-before']; d = d[np.isfinite(d)]; o['T3'] = [float(d.mean() / G['man']), float(d.std(ddof=1) / len(d) ** .5 / abs(G['man']))]
    o['T4'] = {}; o['T5'] = {}; ix = {s: {i: k for k, i in enumerate(F[s]['ids'])} for s in O}
    def paired(a, b): return np.array([O[a][k] - O[b][ix[b][i]] for i, k in ix[a].items() if np.isfinite(O[a][k] - O[b][ix[b][i]])])
    from collections import defaultdict
    for t in sorted({flt(s) for s in O if fam(s) == 'fault'}):
        for base in ('', '+world') if t in ('f0flat', 'f0smooth', 'pulse', 'buzz', 'envbroad', 'envslow', 'envsteps') else ('',):
            D = np.concatenate([paired(f'real-{k}+{t}', f'real-{k}{base}') / G['man' if k in ('bdl', 'rms') else 'woman'] for k in ('bdl', 'rms', 'clb', 'slt') if f'real-{k}+{t}' in O]); o['T4'][t + (' (re world)' if base else '')] = [float(D.mean()), float(D.mean() / (D.std(ddof=1) / len(D) ** .5))]
    for t in sorted({flt(s) for s in O if s.startswith('man-now+')}):
        o['T5'][t] = {v: float(paired(f'{v}-now+{t}', v + '-now').mean() / G[v]) for v in r if f'{v}-now+{t}' in O}
    o['faultG'] = G; return o
if __name__ == '__main__':
    A = judges(); L = [int(x) for x in sys.argv[2].split(',')] if len(sys.argv) > 2 else range(0, 13)
    for l in L:
        for k in ('fault', 'tts', 'both') if l % 4 == 0 else ('fault',): A[f'{k}{l}'] = fitted(k, l)
        print(l, flush=True)
    for j, l in enumerate(LAY): A[f'knn{l}'] = knn(j); print('knn', l, flush=True)
    R = {k: report(O) for k, O in A.items() if 'man-now' in O and 'woman-now' in O}; json.dump(R, open(W + '/eval.json', 'w'), default=float); np.savez_compressed(W + '/clips.npz', **{f'{k}|{s}': v for k, O in A.items() for s, v in O.items()})
