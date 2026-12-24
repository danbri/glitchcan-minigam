"""A third reader (README.md, rule G): the main word of Kokoro-82M against ours, from the inside values of Kokoro and the sound of ours.   python3 kokoro.py <all texts.json> <st.json> <folder:seeds> ...
Kokoro's folder with kok.py is on the branch wip/geckospeach-kokoro. A phone starts about where the last symbol of the phone before it starts."""
import sys, json, warnings; warnings.simplefilter('ignore'); sys.path.insert(0, '/home/user/wt-kokoro/geckopeach/research/natural-20261222/kokoro')
from measure import *; from kok import Kokoro, phrases, STEP, HALF
T, st = json.load(open(sys.argv[1])), json.load(open(sys.argv[2])); PH = phrases(T); R = {}; V = ('am_michael', 'bm_george', 'am_fenrir')
for v in V:
    K = Kokoro(voice=v)
    for i, p in PH.items():
        u = K.units(p); d, f, n = K.front(u); e = np.r_[0, np.cumsum(d)] * STEP; last = {}
        for j, (_, kind, k) in enumerate(u):
            if kind == 'phone': last[k] = j
        N = len(last); t0 = np.array([e[last[0]] - .05] + [e[last[k - 1]] for k in range(1, N)]); t = np.c_[t0, np.r_[t0[1:], e[-2]]]; tt = (np.arange(len(f)) + .5) * HALF; g = np.where(f > 50, 12 * np.log2(np.maximum(f, 1) / 100), np.nan); a = 0
        if sum(len(q['ph']) for q in st[i]) != N: continue
        for k, q in enumerate(st[i]): m = len(q['ph']); R[v, i, k] = look(q['syl'], q['ph'], t[a:a + m], syllables(q['syl'], q['ph'], t[a:a + m], tt, g)); a += m
W = {}
for fs in sys.argv[3:]:
    d, seeds = fs.split(':')
    for n in ('today', 'new'):
        for s in seeds:
            J = json.load(open(f'{d}/{n}-s{s}/info.json'))
            for i in J:
                if i not in st: continue
                P = np.array([p[1:] for p in J[i]['phones'] if p[0] != '_'], float); g = pitch(f'{d}/{n}-s{s}/{i}.wav'); a = 0
                for k, q in enumerate(st[i]): m = len(q['ph']); W.setdefault((n, i, k), []).append(look(q['syl'], q['ph'], P[a:a + m], syllables(q['syl'], q['ph'], P[a:a + m], *g), 1.3)); a += m
I = [(i, k) for i in st for k in range(len(st[i])) if all(R.get((v, i, k)) for v in V) and ('today', i, k) in W and len(R[V[0], i, k]['con']) > 1]; se = lambda v: v.std() / len(v) ** .5; tp = lambda q: top(q, 'line', q['con']); print(len(I), 'sentences; main word by pitch over the line; by chance %.0f %%' % (100 * np.mean([1 / len(R[V[0], *x]['con']) for x in I])))
print('Kokoro voices with each other', ' '.join('%s-%s %.0f %%' % (a, b, 100 * np.mean([tp(R[a, *x]) == tp(R[b, *x]) for x in I])) for j, a in enumerate(V) for b in V[j + 1:]))
r = {n: np.array([np.mean([[tp(q) == tp(R[v, *x]) for v in V] for q in W[n, *x]]) for x in I]) for n in ('today', 'new')}; print('today %.1f, new %.1f, difference %+.1f +- %.1f points' % (100 * r['today'].mean(), 100 * r['new'].mean(), 100 * (r['new'] - r['today']).mean(), 100 * se(r['new'] - r['today'])))
for key in ('end', 'slope', 'step', 'sd'): print(key, ' '.join('%s %.2f' % (v, np.nanmean([R[v, *x][key] for x in I])) for v in V), '| today %.2f new %.2f' % tuple(np.nanmean([q[key] for x in I for q in W[n, *x]]) for n in ('today', 'new')))
