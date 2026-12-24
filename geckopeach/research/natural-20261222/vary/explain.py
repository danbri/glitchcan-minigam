"""Part A: how much of the level of vowels, of the phone lengths and of the pitch can be predicted from the text, how much is slow, how much is left.   python3 explain.py <scratch folder> [--quick]
5 folds by sentence (826 training sentences). Two kinds of model: the small network of pros/train.py and boosted trees (scikit-learn); the better one counts."""
import os; os.environ.setdefault('XLA_FLAGS', '--xla_cpu_multi_thread_eigen=false intra_op_parallelism_threads=1'); os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, json, pickle, numpy as np
from sklearn.ensemble import HistGradientBoostingRegressor as GB
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H + '/../pros', H]
S = sys.argv[1].rstrip('/'); QUICK = '--quick' in sys.argv; F = json.load(open(S + '/feats.json')); M = pickle.load(open(S + '/man.pkl', 'rb')); I = [i for i in F if M[i]['split'] == 'train']
NP = 40; NG = 14; VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()
# columns of phoneFeatures (src/prosody.js)
a0 = 3 * NP + 2 * NG; b0 = a0 + 9; ph = list(range(NP)); nb = list(range(NP, a0)) + [a0 + 7, a0 + 8]; role = list(range(a0, a0 + 7))
def syl(o):
    """groups of the columns of sylFeatures that start at o"""
    B = lambda d: [o + 7 * (d + 2) + k for k in range(7)]; own = B(0); e = o + 35
    return dict(stress=[own[1], own[2], own[6]], word=[own[3], own[4]] + list(range(e + 30, e + 42)), place=[own[5]] + list(range(e, e + 30)), near=B(-2) + B(-1) + B(1) + B(2) + list(range(e + 42, e + 54)))
def steps(o, base, near): g = syl(o); s = [('the phone itself' if o == b0 else 'phones of the syllable', base)]; s.append(('+ stress', s[-1][1] + g['stress'])); s.append(('+ word class', s[-1][1] + g['word'])); s.append(('+ place in the phrase', s[-1][1] + g['place'])); s.append(('+ neighbours', s[-1][1] + near + g['near'])); return s
def oof(X, y, w, G, net=True, h=48):
    o = np.zeros(len(y)); q = np.zeros(len(y))
    for k in range(5):
        m = G % 5 == k; o[m] = GB(max_iter=150, learning_rate=.06, max_leaf_nodes=12, min_samples_leaf=20, l2_regularization=5.).fit(X[~m], y[~m], w[~m]).predict(X[m])
        if net: import train as TR; mu, sd = y[~m].mean(), y[~m].std(); f = TR.fit(X[~m].astype(np.float32), ((y[~m] - mu) / sd)[:, None], w[~m][:, None], seed=k, h=h, ep=40, wd=.05, p=.3, lr=.005); q[m] = np.asarray(TR.fwd(f, X[m].astype(np.float32)))[:, 0] * sd + mu
    return o, q
def r2(y, p, w): return 1 - (w * (y - p) ** 2).sum() / (w * (y - np.average(y, weights=w)) ** 2).sum()
def se(y, p, w, G):
    g = np.random.default_rng(0); n = G.max() + 1; a = np.bincount(G, w * (y - p) ** 2, n); m = np.average(y, weights=w); b = np.bincount(G, w * (y - m) ** 2, n); q = g.integers(n, size=(200, n)); return (1 - a[q].sum(1) / b[q].sum(1)).std()
def slow(e, G, K=6):
    """remainder e in the order of the syllables: part of the sentence mean, slow part (shared with the neighbours), rest; and the autocorrelation"""
    n = np.bincount(G); L = [e[G == g] for g in np.unique(G)]; L = [l for l in L if len(l) > 7]; v = np.mean(np.concatenate(L) ** 2); c = [np.mean(np.concatenate([l[k:] * l[:len(l) - k] for l in L])) / v for k in range(1, K + 1)]
    m = np.mean([(l.sum() ** 2 - (l ** 2).sum()) / (len(l) * (len(l) - 1)) for l in L]) / v; return np.round(c, 3), float(m)
def go(name, X, y, w, G, st, unit):
    t = np.average((y - np.average(y, weights=w)) ** 2, weights=w); print(f'\n{name}: n = {len(y)}, SD {t ** .5:.3f} {unit}'); best = None
    for k, (n, c) in enumerate(st):
        p, q = oof(X[:, sorted(set(c))], y, w, G, net=not QUICK and k in (0, len(st) - 1)); A = [(r2(y, z, w), z) for z in ((p, q, (p + q) / 2) if q.any() else (p,))]; r, z = max(A, key=lambda a: a[0]); print('  %-24s R2 %.3f +- %.3f   (%s)   left %.3f %s' % (n, r, se(y, z, w, G), ' '.join('%.3f' % a[0] for a in A), np.sqrt(np.average((y - z) ** 2, weights=w)), unit), flush=True); best = z
        if k == 0: base = z
    return base, best
if __name__ == '__main__':
    X = np.concatenate([np.array(F[i]['dur'], np.float32) for i in I]); G = np.concatenate([np.full(len(F[i]['dur']), n) for n, i in enumerate(I)]); assert X.shape[1] == b0 + 35 + 54 + 0, (X.shape, b0 + 89)
    P = np.array([p['p'] for i in I for p in F[i]['ph']]); cat = lambda k: np.concatenate([M[i][k] for i in I]); t, t2, lev = cat('t'), cat('t2'), cat('lev'); y = np.log(np.maximum(t[:, 1] - t[:, 0], .01)); one = np.ones(len(y)); st = steps(b0, ph + role, nb); O = {}
    V = np.isin(P, VOW) & np.isfinite(lev); sm = np.bincount(G[V], lev[V]) / np.bincount(G[V]); lv = lev - sm[G]
    b, z = go('Level of the vowels (mean of the sentence removed)', X[V], lv[V], one[V], G[V], st, 'dB'); e = lv[V] - z; print('  after the phone alone: SD %.2f dB; after the whole text: %.2f dB. Autocorrelation of the rest at 1 to 6 vowels' % ((lv[V] - b).std(), e.std()), *slow(e, G[V])); O['lev'] = (np.where(V)[0], e, z, b)
    b, z = go('Length of a phone (ln)', X, y, one, G, st, ''); e = y - z; print('  after the phone alone: SD %.3f; after the whole text: %.3f. Autocorrelation of the rest at 1 to 6 phones' % ((y - b).std(), e.std()), *slow(e, G)); O['dur'] = (np.arange(len(y)), e, z, b)
    ok = np.isfinite(t2[:, 0]); y2 = np.log(np.maximum(t2[:, 1] - t2[:, 0], .01)); b2, z2 = go('Length by the second aligner', X[ok], y2[ok], one[ok], G[ok], st[:1] + st[-1:], ''); e1 = e[ok]; e2 = y2[ok] - z2; c = np.mean((e1 - e1.mean()) * (e2 - e2.mean())); print('  rest of the length: aligner 1 variance %.4f, aligner 2 %.4f, seen by both %.4f (%.0f %% of the first; SD %.3f)' % (e1.var(), e2.var(), c, 100 * c / e1.var(), c ** .5))
    B1, B2 = (y - b)[ok], y2[ok] - b2; c0 = np.mean((B1 - B1.mean()) * (B2 - B2.mean())); print('  the same after the phone alone: %.4f %.4f both %.4f. So of the real spread the text gives %.0f %%' % (B1.var(), B2.var(), c0, 100 * (1 - c / c0))); O['e2'] = (np.where(ok)[0], e2)
    Q = np.concatenate([np.delete(np.array(F[i]['f0'], np.float32), [3 * NG, 3 * NG + 1, 3 * NG + 2], 1) for i in I]); GS = np.concatenate([np.full(len(F[i]['f0']), n) for n, i in enumerate(I)]); Y = cat('y'); W = cat('ok') + 1e-3; m = np.average(Y, weights=W); so = 3 * NG; stq = [(n, [k for k in c]) for n, c in steps(so, list(range(so)), [])]
    ym = Y.mean(1); wm = W.mean(1); sy = np.bincount(GS, ym * wm) / np.bincount(GS, wm); b, z = go('Pitch of a syllable (mean of its four values, mean of the sentence removed)', Q, ym - sy[GS], wm, GS, stq, 'semitones'); e = ym - sy[GS] - z; print('  autocorrelation of the rest at 1 to 6 syllables', *slow(e, GS)); O['f0'] = (np.arange(len(e)), e, z, b)
    d = Y[:, 3] - Y[:, 0]; b, z = go('Pitch movement inside a syllable (last minus first value)', Q, d, W.min(1), GS, stq, 'semitones'); O['mov'] = (np.arange(len(d)), d - z, z, b)
    # the remainders of one syllable together
    ps = np.concatenate([[p['s'] + o for p in F[i]['ph']] for i, o in zip(I, np.r_[0, np.cumsum([len(F[i]['syl']) for i in I])])]); n = len(GS); k, ev = O['lev'][:2]; L = np.full(n, np.nan); L[ps[k]] = ev; ed = O['dur'][1]; Dv = np.full(n, np.nan); Dv[ps[V]] = ed[V]; C = np.bincount(ps[~V], ed[~V], n) / np.maximum(1, np.bincount(ps[~V], minlength=n)); T = np.c_[L, Dv, C, O['f0'][1], O['mov'][1]]; g = np.isfinite(T).all(1) & (wm > .9); print('\nCorrelation of the remainders of one syllable (n = %d): level, length of the vowel, of its consonants, pitch, pitch movement' % g.sum()); print(np.round(np.corrcoef(T[g].T), 2))
    N = np.r_[GS[1:] == GS[:-1], False] & g & np.r_[g[1:], False]; j = np.where(N)[0]; print('with the next syllable (rows: this one, columns: the next one)'); print(np.round(np.corrcoef(T[j].T, T[j + 1].T)[:5, 5:], 2)); pickle.dump(O, open(S + '/explain.pkl', 'wb'))
