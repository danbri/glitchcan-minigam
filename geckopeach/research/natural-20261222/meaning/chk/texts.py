"""Today and new on texts, measured in the sound (README.md, rules D and H).   python3 texts.py <st.json of struct.mjs> <folder with today-s0, new-s0 ...> <seeds, comma> [detail]"""
import sys, json, os; from measure import *; import warnings; warnings.simplefilter('ignore')
st, d, seeds = json.load(open(sys.argv[1])), sys.argv[2], sys.argv[3].split(','); R = {}; A = {}
for n in ('today', 'new'):
    for s in seeds:
        J = json.load(open(f'{d}/{n}-s{s}/info.json'))
        for i, S in st.items():
            P = np.array([p[1:] for p in J[i]['phones'] if p[0] != '_'], float); g = pitch(f'{d}/{n}-s{s}/{i}.wav'); a = 0; A[n, s, i] = (np.nanmean(g[1]), J[i]['dur'], np.nanpercentile(g[1], 95) - np.nanpercentile(g[1], 5))
            for k, q in enumerate(S): m = len(q['ph']); t = P[a:a + m]; a += m; Y = syllables(q['syl'], q['ph'], t, *g); r = look(q['syl'], q['ph'], t, Y, 1.3); r['w'] = q['w']; r['e'] = q['end']; r['Y'] = Y; R[n, s, i, k] = r
            assert a == len(P), i
K = [(i, k) for i, S in st.items() for k in range(len(S))]; se = lambda v: np.nanstd(v) / np.isfinite(v).sum() ** .5; mean = lambda n, i, k, key: np.nanmean([R[n, s, i, k][key] for s in seeds])
D = np.array([[np.mean([A['new', s, i][j] - A['today', s, i][j] for s in seeds]) for j in (0, 1, 2)] for i in st]); T = np.array([np.mean([A['today', s, i][1] for s in seeds]) for i in st]); print('mean pitch of a text, new minus today: %+.2f +- %.2f semitones, largest %+.2f; time %+.1f %%, largest %.1f %%; range (5 to 95 %%) of the pitch %+.2f +- %.2f' % (D[:, 0].mean(), se(D[:, 0]), D[np.abs(D[:, 0]).argmax(), 0], 100 * (D[:, 1] / T).mean(), 100 * np.abs(D[:, 1] / T).max(), D[:, 2].mean(), se(D[:, 2])))
for kind, name in (('.', 'statements'), ('?', 'questions')):
    I = [(i, k) for i, k in K if (R['today', seeds[0], i, k]['e'] == '?') == (kind == '?')]
    if I: print(name, len(I), ' '.join('%s today %.2f new %.2f (%+.2f +- %.2f);' % (key, np.nanmean(a := np.array([mean('today', *x, key) for x in I])), np.nanmean(b := np.array([mean('new', *x, key) for x in I])), np.nanmean(b - a), se(b - a)) for key in ('end', 'move', 'slope', 'step', 'sd')))
for n in ('today', 'new'): print(n, 'highest word over the line is a function word: %.0f %% of %d sentences x seeds; another seed gives another main word: %.0f %%' % (100 * np.mean([R[n, s, *x]['func'][np.argmax(R[n, s, *x]['line'])] for x in K for s in seeds]), len(K) * len(seeds), 100 * np.mean([top(R[n, s, *x], 'line', R[n, s, *x]['con']) != top(R[n, seeds[0], *x], 'line', R[n, s, *x]['con']) for x in K for s in seeds[1:]]) if len(seeds) > 1 else 0))
print('new has another main word than today: %.0f %%' % (100 * np.mean([top(R['today', s, *x], 'line', R['today', s, *x]['con']) != top(R['new', s, *x], 'line', R['today', s, *x]['con']) for x in K for s in seeds])))
if 'detail' in sys.argv or any(R['today', seeds[0], *x]['e'] == '?' for x in K):
    for x in K:
        a, b = (R[n, seeds[0], *x] for n in ('today', 'new'))
        if 'detail' in sys.argv or a['e'] == '?': f = lambda r: ' '.join(w.upper() if j == top(r, 'line', r['con']) else w for j, w in enumerate(r['w'])); print('%s.%d %s | end today %.1f new %.1f | movement in the last syllable %.1f, %.1f%s' % (x[0], x[1], f(a), mean('today', *x, 'end'), mean('new', *x, 'end'), mean('today', *x, 'move'), mean('new', *x, 'move'), '' if f(a) == f(b) else ' | new: ' + f(b)))
