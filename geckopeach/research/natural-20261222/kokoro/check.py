"""The same aligner on our own sounds.   python3 check.py <texts.json> <work folder of four.py> <l50.json>
1. Spread of the lengths of man 3 when they are MEASURED like those of Kokoro and the readers (m50). 2. Are the starts in the sound of clips a, b, d where they should be?"""
import json, sys, numpy as np
import truth as TR; H = TR.H; W = '/home/user/wt-diff-dl/kokoro/'; T = json.load(open(sys.argv[1])); o4 = sys.argv[2] + '/'; L = json.load(open(sys.argv[3])); LL = json.load(open(o4 + 'labels.json')); al = {s: json.load(open(TR.S + s + '/al.json')) for s in ('bdl', 'rms')}; tr = [i[4:] for i in al['bdl'] if i[4:] not in L and f'rms-{i[4:]}' in al['rms']]; tr = [tr[k] for k in np.random.default_rng(0).choice(len(tr), 150, replace=False)]; F = {}
for s in ('bdl', 'rms'): TR.collect(*TR.speaker(s, tr), F)
M = TR.gmm(F); inf = json.load(open(W + 'm50/info.json')); XM = TR.norm({i: TR.feats(W + f'm50/{i}.wav') for i in L}); O = {i: TR.find(M, XM[i], L[i]['p'], L[i]['w']) for i in L}
def spread(t):
    z = {i: np.log((np.array(t[i])[:, 1] - np.array(t[i])[:, 0]).clip(.015)) for i in L}; dz = {}
    for i in L: [dz.setdefault(p, []).append(v) for p, v in zip(L[i]['p'], z[i] - np.nanmean(z[i]))]
    dz = {k: np.nanmean(v) for k, v in dz.items()}; r = [np.nanstd(z[i] - [dz[p] for p in L[i]['p']], ddof=1) for i in L]; return '%.3f (%.3f)' % (np.mean(r), np.std(r) / len(r) ** .5)
R3 = {i: [p[1:] for p in inf[i]['phones']] for i in L}; AK = json.load(open(W + 'al-first.json')); rec = {s: {i: (lambda q: [[q[k][0], q[k][3]] for k in range(len(L[i]['p']))])({z[2]: z[1] for z in al[s][f'{s}-{i}'] if z[2] >= 0}) for i in L} for s in ('bdl', 'rms')}
print('spread of the lengths of one kind of phone (ln): man 3 as planned', spread(R3), 'man 3 measured', spread(O), '| Kokoro labels', spread({i: list(zip(L[i]['t0'], L[i]['t1'])) for i in L}), 'Kokoro measured', spread(AK), '| bdl', spread(rec['bdl']), 'rms', spread(rec['rms']))
def starts(name, want): X = TR.norm({i: TR.feats(f'{o4}{name}/{i}.wav') for i in T}); e = np.concatenate([(lambda d: d - 0)(TR.find(M, X[i], LL[i]['p'], LL[i]['w'])[:, 0] - np.array(want[i])) for i in T]); e = e[np.isfinite(e)]; s = np.median(e); d = 1e3 * np.abs(e - s); print(f'clip {name}: starts found minus wanted: shift %.1f ms, median %.1f, 90 %% %.1f, over 40 ms %.0f %%' % (1e3 * s, np.median(d), np.percentile(d, 90), 100 * (d > 40).mean()))
J = json.load(open(o4 + 'c.json')); B = json.load(open(o4 + 'b/info.json')); starts('a', {i: LL[i]['t0'] for i in T}); starts('b', {i: [p[1] for p in B[i]['phones']] for i in T}); starts('c', {i: [p[1] for p in J[i]['phones']] for i in T}); starts('d', {i: json.load(open(f'{o4}d/{i}.json'))['t0'] for i in T})
