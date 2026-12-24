"""Rules K1 to K3: the neural reader against two men and our text model on the same sentences.   nice python3 compare.py <out folder>     (first: kok.py, labels.py, ctrl/align.py on <out>/am_michael)
Lengths: HMM aligner for the sounds; ours = the planned times. rest = ln length minus the mean of its phone (of this reader) minus the mean of the sentence. Pitch: mean of the four values of a syllable, sentence mean removed."""
import sys, os, json, pickle, subprocess, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); N_ = H + '/../natural-20261222'; sys.path[:0] = [N_ + '/g4women', N_ + '/pros', N_ + '/vary']; out = sys.argv[1]; from kok import order, G
import parselmouth, soundfile as sf
from pdata import times, rime, anchors
from scipy.stats import spearmanr
def pitch(x, fs=16000): p = parselmouth.Sound(x, fs).to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=300); f = p.selected_array['frequency']; return p.xs(), np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 100), np.nan)
FR = json.load(open(G + 'bdl/front.json')); FB = {k: json.load(open(f'{G}{k}/feats.json')) for k in ('bdl', 'rms')}; M = {k: pickle.load(open(f'{G}{k}/m.pkl', 'rb')) for k in ('bdl', 'rms')}; A = json.load(open(f'{out}/am_michael/al.json')); I = [i for i in order() if i in A]
def kok(i):
    al = [a for a in A[i] if not (a[0] == '_' and a[1][3] - a[1][0] < .02)]; wi = [k for k, w in enumerate(FR['bdl-' + i]['w']) for _ in w['phones']]; b = [0] * len(FR['bdl-' + i]['w'])
    for u, v, w in zip(al, al[1:], al[2:]):
        if v[0] == '_': b[wi[u[2]]] = int(w[1][0] - u[1][3] >= .05)
    x, fs = sf.read(f'{out}/am_michael/{i}.wav'); t = times(A[i], b, wi); tt, g = pitch(x); v = np.isfinite(g); m = np.array([np.nanmedian(g[max(0, k - 40):k + 40]) if v[max(0, k - 40):k + 40].any() else np.nan for k in range(len(g))]); g[np.abs(g - m) > 9] = np.nan; v = np.isfinite(g); f = FB['bdl']['bdl-' + i]; Z = [anchors(*rime(s, f['ph'], t)) for s in f['syl']]
    return dict(t=t, br=b, y=np.array([np.interp(z, tt[v], g[v]) for z in Z]), ok=np.array([[np.abs(tt[v] - u).min() < .02 for u in z] for z in Z], float))
D = {'bdl': {i: dict(M['bdl']['bdl-' + i], br=(M['bdl']['bdl-' + i]['pause'] > 0) * 1) for i in I}, 'rms': {i: dict(M['rms']['rms-' + i], br=(M['rms']['rms-' + i]['pause'] > 0) * 1) for i in I}, 'Kokoro': {i: kok(i) for i in I}}
for n, f in (('ours', 'gen-s0'), ('ours, usual', 'gen-usual')): T = json.load(open(f'{G}../meaning/today/{f}.json')); D[n] = {i: dict(t=np.array(T['bdl-' + i]['t']), y=np.array(T['bdl-' + i]['y'], float), ok=D['bdl'][i]['ok'], br=np.array(T['bdl-' + i]['b'])) for i in I}
pickle.dump((I, D), open(out + '/D.pkl', 'wb')); P = {i: [p['p'] for p in FB['bdl']['bdl-' + i]['ph']] for i in I}; SY = {i: FB['bdl']['bdl-' + i]['syl'] for i in I}
def rests(n, J):
    L = {i: np.log(np.maximum(.01, D[n][i]['t'][:, 1] - D[n][i]['t'][:, 0])) for i in J}; q = {}; [q.setdefault(p, []).append(v) for i in J for p, v in zip(P[i], L[i])]; q = {p: np.mean(v) for p, v in q.items()}; o = {i: L[i] - [q[p] for p in P[i]] for i in J}; return {i: v - v.mean() for i, v in o.items()}
def syl(n, i): d = D[n][i]; y = np.where(d['ok'] > .5, d['y'], np.nan); c = np.isfinite(y).sum(1); return np.where(c > 0, np.nansum(np.nan_to_num(y), 1) / np.maximum(c, 1), np.nan)
def table(J):
    R = {n: rests(n, J) for n in D}; S = {n: {i: syl(n, i) for i in J} for n in D}; print(f'\n{len(J)} sentences\nreader          syllables/s  pauses  SD of length rest  SD of syllable pitch, semitones')
    for n in D: sp = [len(SY[i]) / (D[n][i]['t'][-1, 1] - D[n][i]['t'][0, 0]) for i in J]; q = np.array([np.nanstd(S[n][i]) for i in J]); r = np.array([R[n][i].std() for i in J]); f = lambda v: '%.2f +- %.2f' % (np.mean(v), np.std(v) / len(v) ** .5); print('%-14s  %s  %5.2f   %s   %s' % (n, f(sp), np.mean([sum(D[n][i]['br'][:-1]) for i in J]), f(r), f(q)))
    print('pair                    lengths: correlation of the rests   pitch: correlation over syllables'); C = {}
    ns = list(D)
    for a in range(len(ns)):
        for b in range(a + 1, len(ns)):
            u, v = ns[a], ns[b]; c = []
            for i in J: p, q = S[u][i], S[v][i]; g = np.isfinite(p) & np.isfinite(q); c.append((np.corrcoef(R[u][i], R[v][i])[0, 1], np.corrcoef(p[g], q[g])[0, 1] if g.sum() > 3 else np.nan))
            C[u, v] = c = np.array(c); s = np.nanstd(c, 0) / len(c) ** .5; m = np.nanmean(c, 0); print('%-10s %-12s %.3f +- %.3f            %.3f +- %.3f' % (u, v, m[0], s[0], m[1], s[1]))
    men = lambda n: (C[('bdl', n)] + C[('rms', n)]) / 2; d = men('Kokoro') - men('ours'); u = men('Kokoro') - men('ours, usual'); print('Kokoro minus ours, agreement with the two men, paired: lengths %+.3f +- %.3f, pitch %+.3f +- %.3f; minus ours (usual): lengths %+.3f +- %.3f, pitch %+.3f +- %.3f' % sum(((np.nanmean(x[:, k]), np.nanstd(x[:, k]) / len(x) ** .5) for x in (d, u) for k in (0, 1)), ()))
table(I[:20]); table(I)
# K3: a linear fit from our present inputs, ten folds of sentences, the same number of sentences for each reader
B = {}
for n in ('bdl', 'rms', 'Kokoro'): p = f'{out}/br-{n}.json'; json.dump({'bdl-' + i: [int(v) for v in D[n][i]['br']] for i in I}, open(p, 'w')); subprocess.run(['node', N_ + '/pros/feats.mjs', G + 'bdl/front.json', p, f'{out}/feats-{n}.json'], check=True, cwd=out); B[n] = json.load(open(f'{out}/feats-{n}.json'))
def ridge(X, Y, W, g):
    best = None
    for lam in (10, 30, 100, 300, 1000):
        q = np.zeros_like(Y)
        for k in range(10):
            m = g % 10 != k; mu = X[m].mean(0); sd = X[m].std(0) + 1e-3; Z = np.clip((X - mu) / sd, -5, 5)
            for c in range(Y.shape[1]): w = W[m, c]; my = (w * Y[m, c]).sum() / w.sum(); q[~m, c] = my + Z[~m] @ np.linalg.solve((Z[m] * w[:, None]).T @ Z[m] + lam * np.eye(X.shape[1]), (Z[m] * w[:, None]).T @ (Y[m, c] - my))
        r = 1 - (W * (Y - q) ** 2).sum() / (W * (Y - (W * Y).sum(0) / W.sum(0)) ** 2).sum(); best = max(best or (-9, 0), (r, lam))
    return best
import importlib.util; sp = importlib.util.spec_from_file_location('TR', N_ + '/pros/train.py'); TR = importlib.util.module_from_spec(sp); sp.loader.exec_module(TR)
print('\nK3: R2 of a linear fit on sentences not seen (all three with the same', len(I), 'sentences): length of phones | pitch of syllables (sentence mean removed)')
for n in B:
    X = np.concatenate([np.array(B[n]['bdl-' + i]['dur'], float) for i in I]); Y = np.concatenate([np.log(np.maximum(.01, D[n][i]['t'][:, 1] - D[n][i]['t'][:, 0])) for i in I])[:, None]; g = np.concatenate([np.full(len(P[i]), k) for k, i in enumerate(I)]); a = ridge(X, Y, np.ones_like(Y), g)
    X = np.concatenate([TR.f0x(B[n]['bdl-' + i], D[n][i]['t']) for i in I]).astype(float); s = [syl(n, i) for i in I]; Y = np.concatenate([v - np.nanmean(v) for v in s])[:, None]; W = np.isfinite(Y) * 1.; g = np.concatenate([np.full(len(v), k) for k, v in enumerate(s)]); b = ridge(X, np.nan_to_num(Y), W, g); print('  %-8s %.3f (ridge %d) | %.3f (ridge %d)' % (n, *a, *b))
json.dump({n: {'bdl-' + i: dict(t=D[n][i]['t'].tolist(), y=np.nan_to_num(D[n][i]['y']).tolist()) for i in I} for n in ('Kokoro',)}['Kokoro'], open(out + '/gen-kokoro.json', 'w'))
for f in ('gen-s0', 'gen-usual'): T = json.load(open(f'{G}../meaning/today/{f}.json')); json.dump({'bdl-' + i: T['bdl-' + i] for i in I}, open(f'{out}/{f}.json', 'w'))
