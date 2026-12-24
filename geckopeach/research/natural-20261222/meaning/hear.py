"""Step 3: what a listener can hear in the melody: the main word, its step, the fall in a phrase, the end.
  python3 hear.py <name>=<gen file or files, comma> ...     (gen files of folds.py; several = seeds, the mean of the measures; the speakers come from ../g4women)
Pitch: four values of each syllable. Prominence of a word = highest mean pitch of its syllables over the straight line of the sentence (semitones); with length: + ln of the vowel over the usual of its phone; each in units of its SD over all words."""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../g4women')
from four import *; import warnings; warnings.simplefilter("ignore")
Q = {k: Spk(k) for k in SPK}; L0 = {k: {} for k in SPK}
for k in SPK:
    a = cat([ln(Q[k].M[i]['t'])[:, 0] / 2 for i in Q[k].train]); lab = np.array([p['p'] for i in Q[k].train for p in Q[k].F[i]['ph']]); L0[k] = {p: a[lab == p].mean() for p in set(lab)}
def words(f, t, y, ok, L):
    """for each word: pitch over the line, over the line of the accents ..., length; and measures of the sentence"""
    syl, ph = f['syl'], f['ph']; t = np.array(t); y = np.array(y, float); y = np.where(ok > .5, y, np.nan); m = np.nanmean(y, 1); c = np.array([(t[s['ph'][0], 0] + t[s['ph'][-1], 1]) / 2 for s in syl]); g = np.isfinite(m); m = np.interp(c, c[g], m[g]); w = np.array([s['w'] for s in syl]); n = w.max() + 1
    A = np.c_[c, np.ones(len(c))]; b = np.linalg.lstsq(A, m, rcond=None)[0]; r = m - A @ b; d = ln(t)[:, 0] / 2 - np.array([L[p['p']] for p in ph]); pit = np.array([r[w == k].max() for k in range(n)]); le = np.full(n, 0.)
    for k in range(n): v = [d[s['v']] for s in syl if s['w'] == k and s['v'] >= 0]; le[k] = max(v) if v else -1
    func = np.array([max([s['acc'] for s in syl if s['w'] == k]) == 0 for k in range(n)]); one = np.ones(len(syl)); pp = np.array([s['pp'][0] for s in syl])
    # fall inside a phrase between two pauses, without its last two syllables: slope of the line through the accented syllables
    fall = [np.polyfit(c[q], m[q], 1)[0] for p in set(pp) if (q := np.array([j for j in np.where(pp == p)[0][:-1] if syl[j]['acc']], int)).size >= 3]
    z = y[-1]; e, mv = (m[-1] - m.mean(), z[np.isfinite(z)][-1] - z[np.isfinite(z)][0]) if np.isfinite(z).sum() > 2 else (np.nan, np.nan)  # a weak last syllable without a clear pitch does not count
    return dict(p=pit, l=le, m=np.array([m[w == k].max() for k in range(n)]), func=func, fall=np.mean(fall) if fall else np.nan, end=e, move=mv, sd=m.std(), last=n - 1, stress=np.array([max(s['stress'] == 1 for s in syl if s['w'] == k) for k in range(n)]))
R = {}
for k in SPK:
    for i in Q[k].train: M = Q[k].M[i]; R[k, i[4:]] = words(Q[k].F[i], M['t'], M['y'], M['ok'], L0[k])
N = []
for a in sys.argv[1:]:
    n, p = a.split('='); fs = p.split(','); N.append((n, len(fs)))
    for j, f in enumerate(fs):
        for i, r in json.load(open(f)).items(): F = Q['bdl'].F[i]; t = np.array(r['t']); R[f'{n}#{j}', i[4:]] = words(F, t, r['y'], Q['bdl'].M[i]['ok'], L0['bdl'])  # only the places where the pitch of the man is measured
src = list(dict.fromkeys(k for k, _ in R)); sdp = {k: np.std(cat([v['p'] for (q, _), v in R.items() if q == k])) for k in src}; sdl = {k: np.std(cat([v['l'] for (q, _), v in R.items() if q == k])) for k in src}
for (k, i), v in R.items(): v['b'] = v['p'] / sdp[k] + v['l'] / sdl[k]
IDS = sorted(set.intersection(*[{i for q, i in R if q == k} for k in src])); IDS = [i for i in IDS if len({len(R[k, i]['p']) for k in src}) == 1 and len(R[src[0], i]['p']) >= 4]
def group(n): return [f'{n}#{j}' for j in range(dict(N)[n])] if n in dict(N) else [n]
def pairs(a, b): return [(x, y) for x in group(a) for y in group(b) if x != y]
def content(v): return np.where(v['stress'] & ~v['func'])[0] if (v['stress'] & ~v['func']).sum() > 1 else np.arange(len(v['p']))
def cmp_(a, b, key):
    """same main word (share), rank correlation, and the main word of a among the two highest of b"""
    o = []
    for i in IDS:
        q = []
        for x, y in pairs(a, b):
            u, v = R[x, i], R[y, i]; c = content(R['bdl', i]); p, r = u[key][c], v[key][c]; o2 = np.argsort(-r)[:2]; q.append([p.argmax() == r.argmax(), np.corrcoef(p, r)[0, 1] if len(c) > 2 and p.std() * r.std() > 0 else np.nan, p.argmax() in o2, 1 / len(c)])
        o.append(np.mean(q, 0))
    return np.array(o)
se = lambda v: np.nanstd(v, 0) / np.sqrt(np.isfinite(v).sum(0))
if __name__ == '__main__':
    print(len(IDS), 'sentences')
    for key, t in (('p', 'pitch over the line'), ('b', 'pitch and length')):
        print('\nMain word by', t, '(content words): same word %, among the two highest %, correlation over the words; by chance', '%.0f %%' % (100 * cmp_('bdl', 'rms', key)[:, 3].mean()))
        for a, b in [('bdl', 'rms'), ('slt', 'clb'), ('bdl', 'slt'), ('bdl', 'clb'), ('rms', 'slt'), ('rms', 'clb')] + [(n, k) for n, _ in N for k in ('bdl', 'rms', 'slt', 'clb')]: v = cmp_(a, b, key); m = np.nanmean(v, 0); s = se(v); print('  %-8s %-4s %3.0f +- %.0f   %3.0f +- %.0f   %.2f +- %.2f' % (a, b, 100 * m[0], 100 * s[0], 100 * m[2], 100 * s[2], m[1], s[1]))
    print('\nStep at the main word over the mean of the other content words (semitones), second highest under the highest, slope of the accents in a phrase (semitones/s), last syllable minus mean, movement in it, SD of the syllables')
    T = {}
    for n in ['bdl', 'rms', 'slt', 'clb'] + [n for n, _ in N]:
        o = []
        for i in IDS:
            q = []
            for x in group(n): v = R[x, i]; c = content(R['bdl', i]); p = np.sort(v['p'][c])[::-1]; q.append([p[0] - p[1:].mean(), p[0] - p[1], v['fall'], v['end'], v['move'], v['sd'], v['p'][c].argmax() == len(c) - 1, v['p'][c].argmax() == 0])
            o.append(np.array(q, float))
        o = np.array(o); T[n] = np.nanmean(o, 1); m = np.nanmean(T[n], 0); s = se(T[n]); print('  %-8s' % n, ' '.join('%6.2f+-%.2f (sd %.2f)' % (a, b, c) for a, b, c in zip(m[:6], s, np.nanmean(np.nanstd(o, 0), 0))), ' main word is the last %.0f %%, the first %.0f %%' % (100 * m[6], 100 * m[7]))
    print('\nCorrelation over the sentences (step, gap, slope, end, movement, SD)')
    for a, b in [('bdl', 'rms'), ('bdl', 'slt'), ('bdl', 'clb')] + [(n, k) for n, _ in N for k in ('bdl', 'rms')]: print('  %-8s %-4s' % (a, b), ' '.join('%5.2f' % np.corrcoef(*(lambda x, y, g=None: (x[np.isfinite(x) & np.isfinite(y)], y[np.isfinite(x) & np.isfinite(y)]))(T[a][:, j], T[b][:, j]))[0, 1] for j in range(6)))
