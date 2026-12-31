"""Melodies against many readers, no judge and no sound.   python3 measures.py <table prefix,...> [name=melody.npy (rows x 4, semitones) ...]     LEAST = least sentences of a reader (20)
For each reader each measure; ours for the same sentences and times. Table: mean of ours over the readers; readers 5, 25, 50, 75, 95 %. * = outside 5 to 95 %, + = outside 25 to 75 %."""
import json, os, sys, warnings, numpy as np; from tables import Table; warnings.simplefilter('ignore')
WH = set('who whom whose what which where when why how'.split()); HELP = set('is are was were am do does did have has had can could will would shall should may might must ain'.split()); LEAD = set('and but so then well oh now or yes no please'.split())
def kind(q):
    if q['ends'][-1] != '?': return '.'
    w = [v.lower().split("'")[0].removesuffix('n') if v.lower().endswith("n't") else v.lower().split("'")[0] for v in q['words']]; k = 0
    while k < len(w) - 1 and w[k] in LEAD: k += 1
    return 'or' if 'or' in w else 'wh' if w[k] in WH or (k < len(w) - 1 and w[k + 1] in WH) else 'yn' if w[k] in HELP else 'say'
class Of:
    """the sentences of a table; of(y, reader's sentences) -> measures"""
    def __init__(s, T): s.T = T; s.kind = [kind(q) for q in T.S]; s.J = {}; [s.J.setdefault(n, []).append(j) for j, n in enumerate(T.reader) if n in T.who]
    def one(s, y, J, real=None):
        T = s.T; F = T.first; R = {}; M = {}; mean = np.nanmean
        for j in J:
            a, b = F[j], F[j + 1]; v = np.where(T.o[a:b] > 0, y[a:b], np.nan); m = mean(v, 1)
            if np.isfinite(m).sum() < 3: continue
            M[j] = (v, m, T.accent[a:b])
        big = {j: v for j, v in M.items() if np.isfinite(v[1]).sum() >= 6}; K = lambda *k: [j for j in M if s.kind[j] in k]; move = lambda v: v[-1] - v[0] if np.isfinite(v[[0, -1]]).all() else (lambda f: f[-1] - f[0] if len(f) > 1 else np.nan)(v[np.isfinite(v)])
        if real is not None: R['likeness with the reader (r)'] = mean([(lambda p, q: (lambda k: np.corrcoef(p[k], q[k])[0, 1])(np.isfinite(p) & np.isfinite(q)))(M[j][1], mean(np.where(T.o[F[j]:F[j + 1]] > 0, real[F[j]:F[j + 1]], np.nan), 1)) for j in big])
        R['spread in a sentence'] = mean([np.nanstd(m) for _, m, _ in big.values()]); R['spread, from sentence to sentence (SD)'] = np.nanstd([np.nanstd(m) for _, m, _ in big.values()])
        R['movement in a syllable'] = mean([mean(np.nanmax(v, 1) - np.nanmin(v, 1)) for v, _, _ in M.values()]); R['the same, strong'] = mean([mean((np.nanmax(v, 1) - np.nanmin(v, 1))[c]) for v, _, c in M.values() if c.any()])
        R['strong syllables that go up inside, %'] = 100 * mean([move(v[z]) > .5 for v, _, c in M.values() for z in np.flatnonzero(c) if np.isfinite(v[z]).sum() > 1])
        R['strong less other syllables'] = mean([mean(m[c]) - mean(m[~c]) for _, m, c in big.values() if c.any() and (~c).any()]); R['strong syllables, SD in a sentence'] = mean([np.nanstd(m[c]) for _, m, c in big.values() if c.sum() > 2])
        st = np.concatenate([np.abs(np.diff(m)) for _, m, _ in big.values()]); st = st[np.isfinite(st)]; R['step to the next syllable'] = st.mean(); R['large steps (over 5), %'] = 100 * (st > 5).mean()
        R['highest syllable'] = mean([np.nanmax(m) - mean(m) for _, m, _ in big.values()]); R['highest word is a small word, %'] = 100 * mean([not (lambda z: c[z])(np.nanargmax(m)) for _, m, c in big.values() if c.any()]); R['place of the highest (0 start, 1 end)'] = mean([np.nanargmax(m) / (len(m) - 1) for _, m, _ in big.values()])
        S = [j for j in K('.') if j in big]; last = lambda j: M[j][1][-1] - mean(M[j][1]); R['statement: last syllable'] = mean([last(j) for j in S]); R['statement: last syllable, SD'] = np.nanstd([last(j) for j in S]); R['statement: ends over the mean, %'] = 100 * mean([last(j) > 0 for j in S if np.isfinite(last(j))]); R['statement: movement in the last'] = mean([move(M[j][0][-1]) for j in S])
        R['statement: slope of the line'] = mean([(lambda m, k: np.polyfit(np.linspace(-.5, .5, len(m))[k], m[k], 1)[0])(M[j][1], np.isfinite(M[j][1])) for j in S])
        c = [(j, z) for j in S for z in range(len(T.S[j]['of']) - 1) if T.S[j]['of'][z] != T.S[j]['of'][z + 1] and T.S[j]['ends'][T.S[j]['of'][z]] == ',']
        if len(c) > 7: R['comma: last syllable before it'] = mean([M[j][1][z] - mean(M[j][1]) for j, z in c]); R['the same, SD'] = np.nanstd([M[j][1][z] - mean(M[j][1]) for j, z in c]); R['comma: movement in this syllable'] = mean([move(M[j][0][z]) for j, z in c]); R['comma: goes up, %'] = 100 * mean([move(M[j][0][z]) > .5 for j, z in c if np.isfinite(move(M[j][0][z]))]); R['comma: step after it'] = mean([M[j][1][z + 1] - M[j][1][z] for j, z in c])
        h = np.array([mean(m) for _, m, _ in M.values()]); R['height from sentence to sentence, SD'] = h.std(); at = {(T.S[j]['id'].rsplit('_', 1)[0], T.S[j]['index']): j for j in M}; nx = [(j, at[k[0], k[1] + 1]) for k, j in at.items() if (k[0], k[1] + 1) in at]
        if len(nx) > 5: R['step of the height to the next sentence'] = mean([abs(mean(M[b][1]) - mean(M[a][1])) for a, b in nx]); R['end to the start of the next sentence'] = mean([mean(M[b][1][:3]) - mean(M[a][1][-2:]) for a, b in nx])
        g = np.array([np.interp(np.linspace(0, 1, 20), np.linspace(0, 1, np.isfinite(m).sum()), m[np.isfinite(m)]) for _, m, _ in [big[j] for j in S]]); g -= g.mean(1, keepdims=True); k = np.corrcoef(g); R['tune of one statement like another (r)'] = k[np.triu_indices(len(g), 1)].mean()
        P = [j for j in S if T.S[j]['count'] >= 3]; f = [j for j in P if T.S[j]['index'] == 0]; e = [j for j in P if T.S[j]['index'] == T.S[j]['count'] - 1]; q = [j for j in P if 0 < T.S[j]['index'] < T.S[j]['count'] - 1]; H = lambda J: mean([mean(M[j][1]) for j in J])
        if min(len(f), len(e), len(q)) > 2: R['paragraph: first less middle sentences'] = H(f) - H(q); R['paragraph: last less middle sentences'] = H(e) - H(q); R['paragraph: start of the first less start of the middle'] = mean([mean(M[j][1][:4]) for j in f]) - mean([mean(M[j][1][:4]) for j in q]); R['paragraph: end of the last less end of the middle'] = mean([mean(M[j][1][-2:]) for j in e]) - mean([mean(M[j][1][-2:]) for j in q])
        return R, {k: [(last(j), move(M[j][0][-1])) for j in K(*k)] for k in (('yn', 'say'), ('wh',))}
def table(D, y, names, least=20):
    T = D.T; out = {}
    for g in 'FM':
        W = [n for n in D.J if T.sex[n] == g and len(D.J[n]) >= least]; Q = [D.one(T.y, D.J[n], T.y)[0] for n in W]; O = {k: [D.one(v, D.J[n], T.y)[0] for n in W] for k, v in y.items()}; print(f'\n{"women" if g == "F" else "men"}: {len(W)} readers, {sum(len(D.J[n]) for n in W)} sentences, width {T.width[g]:.2f} semitones\n{"":54s}' + ''.join('%8s ' % k for k in y) + '|     5 %    25 %    50 %    75 %    95 %')
        keys = list(dict.fromkeys(k for q in Q for k in q)); get = lambda q, k: q.get(k, np.nan)
        for k in keys:
            w = np.nanquantile([get(q, k) for q in Q], [.05, .25, .5, .75, .95]); m = {n: np.nanmean([get(q, k) for q in v]) for n, v in O.items()}; like = k.startswith('likeness'); f = lambda v: ' ' if like else '*' if not w[0] <= v <= w[4] else '+' if not w[1] <= v <= w[3] else ' '; print(f'{k:54s}' + ''.join('%8.2f%s' % (v, f(v)) for v in m.values()) + '|' + ('' if like else ''.join('%8.2f' % v for v in w))); out[g + ' ' + k] = dict(range=w.tolist(), **m)
        print('outside 5 to 95 %:', {n: sum(1 for k, v in out.items() if k[0] == g and 'like' not in k[:7] and not v['range'][0] <= v[n] <= v['range'][4]) for n in y})
        for k, t in ((('yn', 'say'), 'yes or no'), (('wh',), 'question word')):
            for n, v in dict(readers=T.y, **y).items(): r = np.array([e for m in D.J if T.sex[m] == g for e in D.one(v, D.J[m])[1][k]]).reshape(-1, 2); r = r[np.isfinite(r).all(1)]; up = r[:, 1] > 1; print(f'  {t:14s}{n:9s} {len(r)} questions: last syllable less the mean, middle {np.median(r[:, 0]):5.1f}; movement in it {np.median(r[:, 1]):5.1f} ({np.quantile(r[:, 1], .25):.1f} to {np.quantile(r[:, 1], .75):.1f}); goes up by over 1: {100 * up.mean():.0f} % ({100 * up.std() / len(up) ** .5:.0f})'); out[f'{g} {t} {n}'] = [len(r), float(np.median(r[:, 0])), float(np.median(r[:, 1])), float(up.mean())]
    return out
if __name__ == '__main__':
    T = Table(*sys.argv[1].split(',')); D = Of(T); y = {} if T.ours is None or not T.ours.shape[1] else {k: T.same(T.today(k)) for k in 'rph'}
    for a in sys.argv[2:]: n, f = a.split('=', 1); y[n] = T.same(np.load(f))
    R = table(D, y, None, int(os.environ.get('LEAST', 20)))
    if os.environ.get('OUT'): json.dump(R, open(os.environ['OUT'], 'w'), indent=0, default=float)
