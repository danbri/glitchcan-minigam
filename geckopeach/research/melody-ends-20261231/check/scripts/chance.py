"""How much does chance decide? (test D)   python3 chance.py <points.json with seeds> ...      statements over three words"""
import json, sys, numpy as np
LIM = {'womanends': (.4375, .40625, .3125), 'manends': (.34375, .34375, .28125)}
def rise(y): l = np.asarray(y, float)[-2:].ravel(); return l[-1] - l.min()
for f in sys.argv[1:]:
    P = json.load(open(f)); base = next(iter(P)); S = [k for k in P if k != base]; R = []
    for i in P[base]:
        for z, s in enumerate(P[base][i]):
            if s['end'] == '?' or len(s['words']) < 4 or len(s['y']) < 2: continue
            v = [P[k][i][z] for k in P]; n = len(s['y']); L = LIM[base][0 if n < 9 else 1 if n < 16 else 2]; up = [rise(q['y']) >= 2 for q in v]; R.append((n, up, [q['up'] if q['up'] is not None else np.nan for q in v], L, max(abs(np.array(q['y']) - np.array(s['y']))[-1].max() for q in v[1:]), np.median([((np.array(q['y']) - np.array(s['y'])) ** 2).mean() ** .5 for q in v[1:]])))
    U = np.array([r[1] for r in R]); V = np.array([r[2] for r in R], float); L = np.array([r[3] for r in R]); N = np.array([r[0] for r in R]); m = np.nanmean(V, 1)
    pair = np.mean([(U[:, a] != U[:, b]).mean() for a in range(U.shape[1]) for b in range(a)]); print(base, len(R), 'statements; share up with each seed', (100 * U.mean(0)).round(0), '; two seeds do not agree in %.0f %%; not the same in all %d seeds: %.0f %%' % (100 * pair, U.shape[1], 100 * np.mean(U.any(1) & ~U.all(1))))
    print('   if one goes up, the other seed also: %.0f %%' % (100 * np.mean([U[U[:, a], b].mean() for a in range(U.shape[1]) for b in range(U.shape[1]) if a != b])), '; votes: SD from seed to seed %.3f, SD from text to text %.3f; within 0.09 of the limit: %.0f %%' % (np.nanmean(V.std(1, ddof=1)), m.std(), 100 * np.mean(abs(m - L) < .09)))
    for a, b in ((2, 8), (9, 15), (16, 999)): k = (N >= a) & (N <= b); print(f'   {a} to {b} syllables, {k.sum()}: two seeds do not agree %.0f %%' % (100 * np.mean([(U[k, x] != U[k, y]).mean() for x in range(U.shape[1]) for y in range(x)])))
    d = np.array([r[4] for r in R]); f = U.any(1) & ~U.all(1); print('   where the end changes: last syllable moves by up to %.1f semitones (middle); the rest of the melody, another seed: RMS %.2f' % (np.median(d[f]), np.median([r[5] for r in R])))
