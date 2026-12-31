"""The author's files again, own code (test A).   python3 again.py <scratch folder of the author>"""
import json, re, sys, numpy as np; from tables import Table
from measures import kind
S = sys.argv[1]; M = S + '/../melody2/tab/test'; N = S + '/../slidechk/tab/new'; SAID = re.compile(r"\b(said|replied|answered|asked|cried|explained|returned|exclaimed|whispered|suggested|murmured|remarked|observed|added|declared|shouted|muttered|continued|repeated|demanded|thought)\b", re.I)
def rise(y): # semitones of the last point over the lowest point of the last two syllables
    l = np.asarray(y, float)[-2:].ravel(); l = l[np.isfinite(l)]; return l[-1] - l.min() if len(l) > 3 else np.nan
R = []
for tab, f in ((M, 'test'), (N, 'new')):
    T = Table(tab); F = T.first
    for who, g in (('woman', 'F'), ('man', 'M')):
        P = json.load(open(f'{S}/pt-{f}-{g}.json')); A, B = P[who + 'ends'], P[who + 'ask2']
        for i in A:
            j = int(i); a, b = F[j], F[j + 1]; q = T.S[j]
            if len(A[i]) != 1 or len(A[i][0]['y']) < 2: continue
            x, y = np.array(A[i][0]['y']), np.array(B[i][0]['y']); r = rise(np.where(T.o[a:b] > 0, T.y[a:b], np.nan)); d = x - y; w = q['words']
            R.append(dict(who=who, set=f, n=b - a, nw=len(w), r=r, t=rise(y), v=rise(x), said=bool(SAID.search(' '.join(w[-8:]))), rms=(d ** 2).mean() ** .5, big=((d ** 2).mean(1) ** .5).max(), last=abs(d[-1]).max(), lastpt=d[-1, 3], const=abs(d.mean()), mid=((d[3:-2] ** 2).mean() ** .5 if len(d) > 6 else np.nan)))
pc = lambda v: f'{100 * np.mean(v):.0f} ({100 * np.std(v) / max(1, len(v)) ** .5:.1f})'
for who in ('woman', 'man'):
    q = [r for r in R if r['who'] == who and np.isfinite(r['r'])]; up = lambda k, z: pc([s[k] >= 2 for s in z]); print(who, len(q), 'readers, today, new:', up('r', q), up('t', q), up('v', q))
    for t, k in (('said', True), ('no said', False)): z = [s for s in q if s['said'] == k]; print('  ', t, len(z), 'readers, today, new:', up('r', z), up('t', z), up('v', z))
    for s in ('test', 'new'):
        z = [r for r in R if r['who'] == who and r['set'] == s]; g = lambda k: np.array([r[k] for r in z]); print('  ', s, len(z), 'RMS %.2f, largest syllable %.1f, both %.0f %%; mean moved %.2f; middle only %.2f; largest point in the last syllable 3 or more: %.0f %%' % (np.median(g('rms')), np.median(g('big')), 100 * np.mean((g('rms') >= 1.5) & (g('big') >= 3)), np.median(g('const')), np.nanmedian(g('mid')), 100 * np.mean(g('last') >= 3)))
    z = [r for r in q if r['v'] >= 2 and r['t'] < 2]; print('  up now, not today:', pc([r in z for r in q]) if 0 else f'{100 * len(z) / len(q):.0f} %', 'last point higher by %.1f' % np.median([r['lastpt'] for r in z]))
    for l in (1, 1.5, 1.85, 2, 2.5, 3, 4, 6): print(f'   over {l}: readers, today, new', *(pc([r[k] >= l for r in q]) for k in 'rtv'))
    v = np.array([r['v'] for r in q]); print('   new rises between 1.7 and 1.95: %.0f %%, readers %.0f %%' % (100 * np.mean((v > 1.7) & (v < 1.95)), 100 * np.mean([1.7 < r['r'] < 1.95 for r in q])))
