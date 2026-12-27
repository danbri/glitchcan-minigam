"""Tables of "Another reading" (../README.md).   python3 table.py <out.json of measure.mjs> [folder pros of the training data: the man's own sentences]"""
import json, pickle, sys, collections
import numpy as np
D = json.load(open(sys.argv[1])); PROS = sys.argv[2] if len(sys.argv) > 2 else None
N = len(next(iter(D.values()))['readings']); ids = list(D); Y = {}; L = {}
for i in ids:
    R = D[i]['readings']; Y[i] = np.array([[np.mean(s['y']) for s in r['syl']] for r in R]); L[i] = np.array([[s['len'] for s in r['syl']] for r in R]) # readings x syllables
def top(y, syl, func, skip=None):  # is the highest syllable in a function word or without stress?
    c = [k for k in range(len(syl)) if syl[k]['w'] != skip and np.isfinite(y[k])]; k = max(c, key=lambda k: y[k]); return k, bool(func[syl[k]['w']] or syl[k]['stress'] != 1)
print(f'{len(ids)} texts, {N} readings, {sum(y.shape[1] for y in Y.values())} vowels')
# ---- the man himself
flat = None
if PROS:
    F = json.load(open(PROS + '/front.json')); S = json.load(open(PROS + '/feats.json')); T = pickle.load(open(PROS + '/targets.pkl', 'rb')); te = set(open(PROS + '/../t20.txt').read().split()); sd = []; wrong = []; parts = collections.Counter()
    for i in T:
        if i in te or i.replace('bdl-', '') in te: continue
        y = np.where(T[i]['ok'] > 0, T[i]['y'], np.nan)
        with np.errstate(all='ignore'):
            import warnings; warnings.simplefilter('ignore'); m = np.nanmean(y, 1)
        if len(m) < 6 or np.isfinite(m).mean() < .8: continue
        sd.append(np.nanstd(m)); wrong.append(top(m, S[i]['syl'], [w['func'] for w in F[i]['w']])[1])
    flat = np.percentile(sd, 5); print(f'the man: {len(sd)} sentences, SD of the vowel pitch {np.median(sd):.2f} (5 % point {flat:.2f}), highest syllable in a function word or without stress {100 * np.mean(wrong):.0f} %')
# ---- how different
q = lambda v: ' '.join(f'{x:.2f}' for x in np.percentile(v, [10, 50, 90]))
dy = np.concatenate([np.abs(Y[i][1:] - Y[i][0]).ravel() for i in ids]); dl = np.concatenate([np.abs(np.log(L[i][1:] / L[i][0])).ravel() for i in ids])
print(f'pitch of a vowel against reading 1: mean {dy.mean():.2f} semitones; 10 50 90 % {q(dy)}; over 1 semitone {100 * np.mean(dy > 1):.0f} %, over 2 {100 * np.mean(dy > 2):.0f} %')
print(f'  SD over the readings, median vowel {np.median(np.concatenate([Y[i].std(0) for i in ids])):.2f}; the mean of the sentence taken away: difference {np.mean(np.concatenate([np.abs((Y[i] - Y[i].mean(1, keepdims=True))[1:] - (Y[i] - Y[i].mean(1, keepdims=True))[0]).ravel() for i in ids])):.2f}')
print(f'length of a vowel against reading 1: mean {100 * (np.exp(dl.mean()) - 1):.1f} %, largest {100 * (np.exp(dl.max()) - 1):.1f} %; vowels at the shortest length that the code permits (20 ms): {100 * np.mean(np.concatenate([L[i].ravel() for i in ids]) < .0205):.0f} %')
du = np.array([[r['dur'] for r in D[i]['readings']] for i in ids]); print(f'length of a sentence: SD over the readings {100 * np.mean(du.std(1) / du.mean(1)):.1f} %, largest difference in one text {100 * (du.max(1) / du.min(1) - 1).max():.0f} %; readings with another place of the pauses: {sum(r["breaks"] != D[i]["readings"][0]["breaks"] for i in ids for r in D[i]["readings"])}')
hi = {i: [top(Y[i][n], D[i]['readings'][n]['syl'], [w[1] for w in D[i]['words']], len(D[i]['words']) - 1 if i[0] == 'y' else None) for n in range(N)] for i in ids}
print('texts whose highest word changes between the readings:', sum(len({D[i]['readings'][0]['syl'][k]['w'] for k, _ in hi[i]}) > 1 for i in ids), 'of', len(ids)); same = np.mean([[a[0] == hi[i][0][0] for a in hi[i][1:]] for i in ids]); print(f'the same highest syllable as reading 1: {100 * same:.0f} %')
c = np.concatenate([np.abs(np.diff(Y[i], axis=0)).mean(1) for i in ids]); print(f'one press (reading n against n - 1), mean change of the vowels in a text: 10 50 90 % {q(c)}; under 0.3 semitones (nearly the same melody) {100 * np.mean(c < .3):.0f} %, over 1 {100 * np.mean(c > 1):.0f} %')
# ---- faults
mid = np.median(np.concatenate([Y[i].ravel() for i in ids if i[0] == 's'])); end = {i: np.array([r['syl'][-1]['y'][-1] for r in D[i]['readings']]) - mid for i in ids}
print(f'middle of the voice {100 * 2 ** (mid / 12):.0f} Hz; last value over the middle: ' + ', '.join(f'{k} {np.mean(np.concatenate([end[i] for i in ids if i[0] == k])):+.1f} (over +1.5: {100 * np.mean(np.concatenate([end[i] for i in ids if i[0] == k]) > 1.5):.0f} %)' for k in 'syw'))
f = {'highest word': np.array([[a[1] for a in hi[i]] for i in ids]), 'question falls': np.array([(end[i] <= 1.5) if i[0] == 'y' else np.zeros(N, bool) for i in ids]), 'flat': np.array([Y[i].std(1) < (flat or 0) for i in ids])}
if 'peak' in D[ids[0]]['readings'][0]:
    P = {k: np.array([[r[k] for r in D[i]['readings']] for i in ids]) for k in ('bad', 'peak', 'level')}; dv = P['level'] - P['level'][:, :1]; f['sound'] = (P['bad'] > 0) | (P['peak'] > .99) | (np.abs(dv) > 3); print(f"sound: not finite {int((P['bad'] > 0).sum())}, highest peak {P['peak'].max():.2f}, level against reading 1: SD {dv[:, 1:].std():.2f} dB, largest {np.abs(dv).max():.2f} dB")
allf = sum(v.astype(int) for v in f.values())
print('\nfault            share    each reading 1 ..', N)
for k, v in f.items(): n = 5 if k == 'question falls' else len(ids); print(f'{k:16s} {100 * v.sum() / n / N:3.0f} %  ', ' '.join(f'{x:2d}' for x in v.sum(0)))
print(f'{"all":16s}        ', ' '.join(f'{x:2d}' for x in allf.sum(0)))
g = np.random.default_rng(0); mx = np.array([np.array([r[g.permutation(N)] for r in allf]).sum(0).max() for _ in range(20000)]); print(f'largest count {allf.sum(0).max()}; by chance the largest is over {int(np.percentile(mx, 95))} in 5 % of the trials (p = {np.mean(mx >= allf.sum(0).max()):.2f})')
print('\ntext  wrong highest word in readings | question falls in | flat in | highest word of each reading')
for a, i in enumerate(ids):
    w = [D[i]['words'][D[i]['readings'][n]['syl'][k]['w']][0] for n, (k, _) in enumerate(hi[i])]; lst = lambda v: ' '.join(str(n + 1) for n in np.flatnonzero(v)) or '-'
    print(f'{i:4s} {lst(f["highest word"][a])} | {lst(f["question falls"][a]) if i[0] == "y" else ""} | {lst(f["flat"][a])} | ' + ', '.join(f'{x} {c}' for x, c in collections.Counter(w).most_common()) + f'   "{D[i]["text"]}"')
