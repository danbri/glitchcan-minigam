"""The melody of one sentence against the next ones (mean r of the shapes; also only the neighbours), and against the reader of the same sentence.
  python3 tune.py <sex.json> <readers .pkl,...> <plan folder with form/id.json of say.mjs> <form> ..."""
import json, os, sys, pickle, numpy as np; from compare import places
def shape(v): k = np.isfinite(v); return np.interp(np.linspace(0, 1, 20), np.linspace(0, 1, k.sum()), v[k])
def like(C): C = np.array([shape(v) for v in C]); k = np.corrcoef(C - C.mean(1, keepdims=True)); return k[np.triu_indices(len(C), 1)].mean()
S = json.load(open(sys.argv[1])); R = [r for f in sys.argv[2].split(',') for r in pickle.load(open(f, 'rb'))]; A = {}
for r, o in zip(R, places(R)):
    k = 0; hz = r['hz10']
    for s in o['S']:
        n = len(s['p']); b = r['b'][k:k + n]; ix = [k + i for i in range(n) if s['r'][i] == 1]; k += n; v = np.array([(lambda h: 12 * np.log2(np.median(h[h > 0]) / 100) if (h > 0).sum() > 1 else np.nan)(hz[int(r['b'][i][0] * 100):int(r['b'][i][1] * 100) + 1]) for i in ix])
        ac = np.array([s['ac'][i] for i in range(n) if s['r'][i] == 1])
        if np.isfinite(v).sum() > 5: A.setdefault(r['reader'], []).append((r['id'], ix, v, ac))
step = lambda y, ac: np.nanmean(y[ac > 0]) - np.nanmean(y[ac == 0]) if (ac > 0).any() and (ac == 0).any() else np.nan
for g in 'FM':
    q = [like([x[2] for x in v]) for n, v in A.items() if S.get(n) == g and len(v) > 4]; print(g, len(q), 'readers, one sentence like the next: 5 25 50 75 95 %', np.quantile(q, [.05, .25, .5, .75, .95]).round(3))
    for t, h in (('strong less other syllables, semitones', lambda v: np.nanmean([step(x[2], x[3]) for x in v])), ('SD in a sentence', lambda v: np.mean([np.nanstd(x[2]) for x in v]))): print('  ', t, np.quantile([h(v) for n, v in A.items() if S.get(n) == g and len(v) > 4], [.05, .25, .5, .75, .95]).round(2))
for f in sys.argv[4:]:
    g = 'F' if 'woman' in f else 'M'; L = []; W = []; st = []; sd = []; hi = []
    for n, v in A.items():
        if S.get(n) != g: continue
        O = []
        for i, ix, y, ac in v:
            p = f'{sys.argv[3]}/{f}/{i}.json'
            if not os.path.exists(p): continue
            t = json.load(open(p)); assert all(t[j]['r'] == 1 for j in ix); u = np.array([12 * np.log2(t[j]['hz'] / 100) for j in ix]); O.append(u); k = np.isfinite(y); sd.append(u.std()); hi.append(step(u, ac))
            if k.sum() > 7: W.append(np.corrcoef(u[k], y[k])[0, 1])
            k &= ac > 0
            if k.sum() > 3: st.append(np.corrcoef(u[k], y[k])[0, 1])
        if len(O) > 4: L.append(like(O))
    print(f'{f:16s} one sentence like the next {np.mean(L):.3f}; like the reader of the same sentence {np.mean(W):.3f} +- {np.std(W) / len(W) ** .5:.3f}, strong syllables {np.nanmean(st):.3f}; SD in a sentence {np.mean(sd):.2f} semitones, strong less other {np.nanmean(hi):.2f}')
