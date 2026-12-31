"""Test C again with a pitch track that is the same for recordings and voices (collect2.py, 10 ms) and without ends with a jump (creak, wrong octave).   python3 heardends2.py <table> <folder of readers.py> <sounds> <noise> <texts F> <texts M> <points F> <points M>
Also: how much of a rise in the pitch points arrives in the sound."""
import glob, json, pickle, sys, numpy as np, soundfile as sf; from tables import Table; from collect2 import pitch, level
T = Table(sys.argv[1]); V = {q['id']: q for f in glob.glob(sys.argv[2] + '/p*.pkl') for q in pickle.load(open(f, 'rb'))}; f = lambda v: '%.0f (%.1f)' % (100 * np.mean(v), 100 * np.std(v) / max(1, len(v)) ** .5)
def tail(st, db):
    y = np.asarray(st, float); d = np.asarray(db, float); ok = np.isfinite(y) & (d > d.max() - 30); i = np.flatnonzero(ok); r = np.split(i, np.flatnonzero(np.diff(i) > 1) + 1)
    while len(r) > 1 and len(r[-1]) < 5: r.pop()
    i = np.concatenate(r)
    if len(i) < 20: return None
    k = i[i > i[-1] - 40]; l = y[k]; e = l[-6:]
    return [np.median(e) - np.median(np.sort(l)[:3]), np.median(e) - np.median(y[i]), float(np.abs(np.diff(l)).max() > 3.5)]
def rise(y): l = np.asarray(y, float)[-2:].ravel(); return l[-1] - l.min()
for tf, pf, who, g in zip(sys.argv[5:7], sys.argv[7:9], ('woman', 'man'), 'FM'):
    P = json.load(open(pf)); R = []; Z = []; F = T.first
    for i in json.load(open(tf)):
        q = V[T.S[int(i)]['id']]; v = [tail(q['st'], q['db'])]; ok = v[0] is not None
        for n in (who + 'ask2', who + 'ends'):
            x, sr = sf.read(f'{sys.argv[3]}/{n}/{sys.argv[4]}/{i}.wav'); p = pitch(x, sr); v.append(tail(p[1], level(x, sr, p[0], len(p[1]))) if p else None); ok &= v[-1] is not None
        if not ok: continue
        a, b = F[int(i)], F[int(i) + 1]; r = np.where(T.o[a:b] > 0, T.y[a:b], np.nan)[-2:].ravel(); r = r[np.isfinite(r)]; R.append(v); Z.append([r[-1] - r.min() if len(r) > 3 else np.nan, rise(P[who + 'ask2'][i][0]['y']), rise(P[who + 'ends'][i][0]['y']), b - a])
    R = np.array(R, float); Z = np.array(Z, float); print(f'\n{who}: {len(R)} statements; ends with a jump: readers, today, new', ' | '.join(f(R[:, c, 2]) for c in range(3))); k = R[:, :, 2].max(1) == 0
    for t, m in (('all', k >= 0), ('without jumps', k)):
        for l in (1.5, 2, 3): print(f'  {t} ({m.sum()}), from the sound, up by {l}:', ' | '.join(f(R[m, c, 0] >= l) for c in range(3)), '; from the points:', ' | '.join(f(Z[m, c][np.isfinite(Z[m, c])] >= l) for c in range(3)))
    for c, n in enumerate(('readers', 'today', 'new')):
        u = Z[:, c] >= 2; print(f'  {n}: of {u.sum()} statements that go up in the points, {f(R[u, c, 0] >= 2) if u.any() else "-"} % go up in the sound too; middle rise {np.median(Z[u, c]) if u.any() else 0:.1f} in the points, {np.median(R[u, c, 0]) if u.any() else 0:.1f} in the sound')
    for lo, hi in ((2, 8), (9, 15), (16, 99)): m = (Z[:, 3] >= lo) & (Z[:, 3] <= hi) & k; print(f'  {lo} to {hi} syllables, no jumps ({m.sum()}), from the sound, up by 2:', ' | '.join(f(R[m, c, 0] >= 2) for c in range(3)))
    print('  end over the middle, no jumps:', ' | '.join(f(R[k, c, 1] > 0) for c in range(3)))
