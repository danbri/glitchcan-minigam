"""Comparisons E1 to E5 of README.md.   python3 final.py <folder with <voice>-s<seed>>     reads score4.json (ear, reference none4), words2.json, ear.json (usual reference); writes results.json here"""
import sys, json, glob, os, numpy as np
R = sys.argv[1]; H = os.path.dirname(os.path.abspath(__file__)); VO = 'y k8 mel j m3 w2 lm lw'.split(); O = {'texts': None, 'ear': {}, 'words': {}, 'ear_usual': {}}
def sc(v, f): S = [f(json.load(open(p))) for p in sorted(glob.glob(f'{R}/{v}-s?/' + ('score4.json')))]; return S
E = {v: [{i: q['v'] for i, q in json.load(open(p)).items()} for p in sorted(glob.glob(f'{R}/{v}-s?/score4.json'))] for v in VO}; I = sorted(E['y'][0]); assert len(I) == 20 and all(sorted(s) == I for v in VO for s in E[v])
A = {v: np.array([[s[i] for i in I] for s in E[v]]) for v in VO}; M = {v: np.c_[a.mean(0), a.mean(0).mean(1)] for v, a in A.items()}
W = {}
for v in VO:
    P = [json.load(open(p)) for p in sorted(glob.glob(f'{R}/{v}-s?/words2.json'))]; W[v] = np.mean([[np.mean([w['wrong'][n][i] for n in w['wrong']]) for i in I] for w in P], 0); N = np.array([P[0]['words'][i] for i in I]); O['words'][v] = dict(renders=len(P), wrong=W[v].tolist(), each=[[sum(w['wrong'][n].values()) for n in w['wrong']] for w in P], percent=100 * W[v].sum() / N.sum())
O['texts'] = I; O['n_words'] = N.tolist(); se = lambda d: d.std(0, ddof=1) / len(d) ** .5
for v in VO: O['ear'][v] = A[v].tolist(); print('%-4s renders %d  near6 near9 fault7 utmos EAR: ' % (v, len(A[v])) + '  '.join('%.0f +- %.0f' % z for z in zip(M[v].mean(0), se(M[v]))) + '   words wrong %.1f %% of %d, each render and judge %s' % (O['words'][v]['percent'], N.sum(), O['words'][v]['each']))
for a, b in (('k8', 'y'), ('mel', 'y'), ('j', 'y'), ('j', 'lm'), ('m3', 'y'), ('m3', 'lm'), ('m3', 'j'), ('w2', 'lw')):
    d = M[a] - M[b]; w = (W[a] - W[b]) * 100 / N.mean(); t = d[:, 4].mean() / se(d)[4]; x = np.array([A[a][min(s, len(A[a]) - 1)].mean(1).mean() - A[b][min(s, len(A[b]) - 1)].mean(1).mean() for s in range(4)])
    print('%-3s - %-3s EAR %+6.1f +- %.1f (t %+.1f), lower on %d of 20 | parts %s | each seed %s | without utmos %+.1f +- %.1f | words %+.1f +- %.1f points' % (a, b, d[:, 4].mean(), se(d)[4], t, (d[:, 4] < 0).sum(), ' '.join('%+.0f+-%.0f' % z for z in zip(d.mean(0)[:4], se(d)[:4])), ' '.join('%+.0f' % q for q in x), d[:, :3].mean(), se(d[:, :3].mean(1)), w.mean(), se(w)))
for v in VO:
    P = [json.load(open(p)) for p in sorted(glob.glob(f'{R}/{v}-s?/ear.json'))]
    if P: g = lambda j: np.array([[j[k][n] for n in ('near6', 'near9', 'fault7', 'utmos')] for k in sorted(j)]); O['ear_usual'][v] = np.mean([g(p) for p in P], 0).tolist() if isinstance(next(iter(P[0].values())), dict) else P
json.dump(O, open(H + '/results.json', 'w'))
