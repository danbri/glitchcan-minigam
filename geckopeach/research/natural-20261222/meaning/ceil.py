"""Step 1: how much does the meaning of the words help the lengths and the pitch (README.md, rule)?
  python3 ceil.py run dur|f0 <form> [<form> ...] [--spk bdl,rms,slt,clb] [--seeds 2]      trains, keeps the predictions out of the fold in S/oof
  python3 ceil.py table dur|f0 <form a> <form> ... [--spk ...]                            errors, paired differences, shared rest
Forms: a; s (surprisal); p8 p16 p32 (BERT, main directions); r (BERT, ridge to the rest of form a, inner folds); o (mean rest of the other speakers = the limit); cheap features: see cheap.py. Join with +: s+p16"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../g4women')
from four import *
O = '/home/user/wt-diff-dl/meaning'; os.makedirs(O + '/oof', exist_ok=True); K = 6
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
WORDS = pickle.load(open(O + '/words.pkl', 'rb'))
class Set:
    """rows of all speakers for one of the two problems, and the word of each row"""
    def __init__(s, W, spk):
        s.W, s.spk = W, spk; s.Q = {k: Spk(k) for k in spk}; code = list(spk) if len(spk) > 1 else None; D = rows([s.Q[k] for k in spk], [s.Q[k].train for k in spk], code); s.D = D; s.key = '-'.join(spk)
        if W == 'dur': s.X, s.Y, s.w, s.g, s.sp = D['X'], D['Y'], np.ones_like(D['Y']), D['g'], D['sp']; un = 'ph'
        else: s.X, s.Y, s.w, s.g, s.sp = D['Xf'], D['Yf'], D['Wf'], D['gf'], D['spf']; un = 'syl'
        s.u = .5 if W == 'dur' else 3.; s.wi, s.id, s.pos, s.last = [], [], [], []
        for k in spk:
            for i in s.Q[k].train: f = s.Q[k].F[i][un]; s.wi += [q['w'] for q in f]; s.id += [i[4:]] * len(f); s.pos += list(range(len(f)))
        s.wi, s.id, s.pos = map(np.array, (s.wi, s.id, s.pos)); s.ids = sorted(set(s.id)); at = {}; n = 0
        for i in s.ids: at[i] = n; n += len(WORDS[i]['w'])
        s.nw = n; s.word = np.array([at[i] for i in s.id]) + s.wi; s.wfold = cat([[fold('xxx-' + i)] * len(WORDS[i]['w']) for i in s.ids]); assert all(fold('xxx-' + i) == g for i, g in zip(s.id[:50], s.g[:50]))
    def table(s, f): return cat([np.asarray(f(WORDS[i])).reshape(len(WORDS[i]['w']), -1) for i in s.ids])
def near(v):
    """the word before, the word, the word after; 0 where there is none"""
    v = v.reshape(len(v), -1); z = np.zeros_like(v[:1]); return np.c_[np.r_[z, v[:-1]], v, np.r_[v[1:], z]]
def name(S, W, form): return f'{O}/oof/{W}-{S.key}-{form}.npy'
def ridge(X, Y, w, lam): R = (X * w[:, None]).T @ X; return np.linalg.solve(R + lam * np.eye(len(R)), (X * w[:, None]).T @ Y)
def rest_targets(S, q):
    """for each word: weighted mean rest of form a, all speakers: lengths (consonants before, vowel, after; last syllable), pitch (four values)"""
    e = (S.Y - q) * S.w
    if S.W == 'f0': n = np.bincount(S.word, S.w.sum(1) / 4, S.nw); return np.stack([np.bincount(S.word, e[:, j], S.nw) for j in range(4)], 1) / np.maximum(n, 1)[:, None], np.minimum(n, 8)
    T = []; N = []
    for r in range(3): m = S.D['role'] == r; n = np.bincount(S.word[m], minlength=S.nw); T.append(np.bincount(S.word[m], e[m, 0], S.nw) / np.maximum(n, 1)); N.append(n)
    return np.stack(T, 1), np.minimum(sum(N), 12.)
def extra(S, part, k, q0):
    """inputs of one part for each row; everything that is fitted is fitted without fold k"""
    tr = S.wfold != k
    if part == 's': E = S.table(lambda v: near(np.stack([v['gpt'], v['bert'], v['ent']], 1) / 8))
    elif part[0] == 'p' or part == 'r':
        V = S.table(lambda v: v['v'].reshape(len(v['w']), -1)); V = (V - V[tr].mean(0)) / V[tr].std(0); C = np.cov(V[tr].T) if False else None; G = V[tr].T @ V[tr] / tr.sum(); val, vec = np.linalg.eigh(G); vec = vec[:, ::-1]; val = val[::-1]
        if part[0] == 'p': n = int(part[1:]); E = V @ vec[:, :n] / np.sqrt(val[:n])
        else:
            T, n = rest_targets(S, q0); P = V @ vec[:, :400] / np.sqrt(val[0]); P = np.c_[P, np.ones(len(P))]; best = None
            for lam in (30, 100, 300, 1000, 3000):  # chosen in the inner folds
                o = np.zeros_like(T)
                for j in range(K):
                    if j == k: continue
                    m = tr & (S.wfold != j); h = S.wfold == j; o[h] = P[h] @ ridge(P[m], T[m], n[m], lam)
                e = ((T - o)[tr] ** 2 * n[tr][:, None]).sum()
                if best is None or e < best[0]: best = (e, lam, o)
            E = best[2]; E[~tr] = P[~tr] @ ridge(P[tr], T[tr], n[tr], best[1]); print('   fold %d ridge %d: rest of the training words, R2 (inner) %s' % (k, best[1], np.round(1 - ((T - best[2])[tr] ** 2 * n[tr][:, None]).sum(0) / (T[tr] ** 2 * n[tr][:, None]).sum(0), 3)), flush=True); E = E / E[tr].std(0) * .5
    elif part == 'o':
        e = np.where(S.w > .5, S.Y - q0, np.nan); at = {}
        for r, (i, p, s) in enumerate(zip(S.id, S.pos, S.sp)): at.setdefault((i, p), []).append(r)
        E = np.zeros_like(e); cnt = {(k_, i[4:]): len(S.Q[k_].F[i]['ph' if S.W == 'dur' else 'syl']) for k_ in S.spk for i in S.Q[k_].train}
        import warnings; warnings.simplefilter('ignore')
        for (i, p), r in at.items():
            for a in r: b = [x for x in r if x != a and cnt[S.sp[x], i] == cnt[S.sp[a], i]]; E[a] = np.nan_to_num(np.nanmean(e[b], 0)) if b else 0
        return E.astype(np.float32)
    else: import cheap; E = cheap.table(S, part, k)
    return E[S.word].astype(np.float32)
def train(S, form, seeds, hp={}):
    p = name(S, S.W, form); q0 = np.load(name(S, S.W, 'a')) if form != 'a' else None
    if os.path.exists(p): return np.load(p)
    import time; t = time.time(); h = dict(TR.HP[S.W]); h['h'] = 96 if len(S.spk) == 4 else h['h']; h.update(hp); o = np.zeros_like(S.Y, dtype=float)
    for k in range(K):
        m = S.g == k; X = np.c_[(S.X, *(extra(S, x, k, q0) for x in form.split('+') if x != 'a'))]
        for s in range(seeds): o[m] += np.asarray(TR.fwd(TR.fit(X[~m], S.Y[~m], S.w[~m], seed=10 * k + s, **h), X[m])) / seeds
    np.save(p, o); print(form, S.W, S.key, '%d inputs, RMS %.4f, %.0f s' % (X.shape[1], S.u * np.sqrt(((S.Y - o) ** 2 * S.w).sum() / S.w.sum()), time.time() - t), flush=True); return o
def bytext(S, q, sp=None):
    """sum of squared errors and of weights for each text (and speaker)"""
    m = np.ones(len(S.Y), bool) if sp is None else S.sp == sp; u, j = np.unique(S.id[m], return_inverse=True); e = ((S.Y - q) ** 2 * S.w)[m].sum(1) * S.u ** 2; return np.bincount(j, e), np.bincount(j, S.w[m].sum(1))
def against(S, q0, q, sp=None):
    """relative change of the RMS in %, and its SE over the texts"""
    a, n = bytext(S, q0, sp); b, _ = bytext(S, q, sp); r = np.sqrt(b.sum() / a.sum()); z = (b - r * r * a) / a.mean(); return 100 * (r - 1), 100 * z.std() / len(z) ** .5 / 2 / r
def shared(S, q, pairs):
    """covariance of the rests of two speakers in the same place (lengths: first aligner of one with the second of the other)"""
    o = []
    y2 = S.D['Y2'] if S.W == 'dur' else None; R = {}
    for k in S.spk:
        for i in np.unique(S.id[S.sp == k]): pass
    idx = {}
    for r, (s, i) in enumerate(zip(S.sp, S.id)): idx.setdefault((s, i), []).append(r)
    for k, l in pairs:
        A = []; B = []
        for (s, i), r in idx.items():
            if s != k or (l, i) not in idx or len(idx[l, i]) != len(r): continue
            A += r; B += idx[l, i]
        A, B = np.array(A), np.array(B)
        if S.W == 'dur':
            ok = (S.D['pid'][A] == S.D['pid'][B]) & S.D['both'][A] & S.D['both'][B] & ~S.D['last'][A]; A, B = A[ok], B[ok]; c = lambda u, v: np.mean((u - u.mean()) * (v - v.mean())); a1, b1 = (S.Y - q)[A, 0] / 2, (S.Y - q)[B, 0] / 2; a2, b2 = (y2 - q)[A, 0] / 2, (y2 - q)[B, 0] / 2; o.append(((c(a1, b2) + c(a2, b1)) / 2, (c(a1, a2) * c(b1, b2)) ** .5))
        else: w = S.w[A] * S.w[B] > .5; e = (S.Y - q) * 3; a, b = e[A][w], e[B][w]; o.append((np.mean(a * b), (np.mean(a * a) * np.mean(b * b)) ** .5))
    return np.array(o)
if __name__ == '__main__':
    W = sys.argv[2]; F = [x for x in sys.argv[3:] if not x.startswith('--') and x not in (arg('--spk', ''), arg('--seeds', ''))]; S = Set(W, tuple(arg('--spk', ','.join(SPK)).split(',')))
    if sys.argv[1] == 'run':
        for f in F: train(S, f, int(arg('--seeds', 2)))
    else:
        pr = [(a, b) for x, a in enumerate(S.spk) for b in S.spk[x + 1:]]; q0 = np.load(name(S, W, F[0])); h0 = shared(S, q0, pr) if pr else None; un = 'ln' if W == 'dur' else 'semitones'
        print('%s, %s: %d rows, %d texts' % (W, S.key, len(S.Y), len(S.ids)))
        for f in F:
            q = np.load(name(S, W, f)); rm = lambda s=None: np.sqrt(np.divide(*[x.sum() for x in bytext(S, q, s)])); t = '%-10s RMS %.4f %s' % (f, rm(), un) + (' (' + ' '.join('%s %.3f' % (k, rm(k)) for k in S.spk) + ')' if pr else '')
            if f != F[0]: t += ' | against %s %+.2f %% +- %.2f' % (F[0], *against(S, q0, q)) + (' (' + ' '.join('%s %+.1f+-%.1f' % (k, *against(S, q0, q, k)) for k in S.spk) + ')' if pr else '')
            if pr: h = shared(S, q, pr); t += ' | shared rest %.0f %% (bdl-rms %.0f %%), explained %.0f %% (bdl-rms %.0f %%)' % (100 * (h[:, 0] / h[:, 1]).mean(), 100 * h[0, 0] / h[0, 1], 100 * (1 - h[:, 0].sum() / h0[:, 0].sum()), 100 * (1 - h[0, 0] / h0[0, 0]))
            print(t, flush=True)
