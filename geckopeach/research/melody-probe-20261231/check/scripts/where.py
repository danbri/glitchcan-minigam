"""Where is the gain, with my fits, on my new readers?   python3 where.py <control arm> <other arm> [set,set]"""
import sys; sys.path.insert(0, '/home/user/wt-probe-chk/geckopeach/research/reader-melody-20261231/scripts'); from mine import *; from measures import kind
c, a = sys.argv[1:3]; N = (sys.argv[3] if len(sys.argv) > 3 else 'fresh').split(','); sets = {n: Set(n) for n in ['dev', *N]}; R = mixes([c, a], sets); K = {}
for n in N:
    q = sets[n]; M = K[n] = {}; f = np.r_[np.flatnonzero(np.r_[True, np.diff(q.i) > 0]), len(q.i)]; put = lambda k, j, v: M.setdefault(k, np.zeros(len(q.i), bool)).__setitem__(slice(f[j], f[j + 1]), v)
    for j, s in enumerate(q.Q):
        of = np.array(s['of']); k = kind(s); m = len(of); e = np.array([bool(v) for v in s['ends']])[of]; last = np.r_[of[1:] != of[:-1], True]; z = np.zeros(m, bool)
        for x in np.flatnonzero(e & last)[:-1] if e[-1] else np.flatnonzero(e & last): z[x + 1:x + 4] = True
        put('all', j, True); put('three syllables after a comma', j, z); put('yes-or-no questions', j, k in ('yn', 'say')); put('question word', j, k == 'wh'); put('paragraph of three or more', j, s['count'] >= 3); put('strong words', j, np.array(s['func'])[of] == 0); put('statement, last three syllables', j, (np.arange(m) >= m - 3) & (k == '.'))
print(f'| place | syllables, % | E, `{c}` | E, `{a}` | gain (SE) |\n|---|---|---|---|---|'); tot = sum(sets[n].kh.sum() for n in N)
for k in K[N[0]]:
    X, Y = [np.concatenate([sums(sets[n], R[m][n], sets[n].i * 0 + np.unique(sets[n].who[sets[n].i], return_inverse=True)[1], K[n][k]) for n in N]) for m in (c, a)]; b = np.random.default_rng(3).integers(0, len(X), (1000, len(X))); print(f'| {k} | {100 * sum((sets[n].kh & K[n][k]).sum() for n in N) / tot:.0f} | {E(X)[2]:.3f} | {E(Y)[2]:.3f} | {E(Y)[2] - E(X)[2]:+.4f} ({np.nanstd(E(Y[b])[:, 2] - E(X[b])[:, 2]):.4f}) |')
d = np.concatenate([(R[a][n] - R[c][n])[sets[n].kh] for n in N]); w = np.concatenate([R[c][n][sets[n].kh] for n in N]); y = np.concatenate([np.c_[sets[n].h, sets[n].v][sets[n].kh] for n in N]); big = 2.9 # semitones: the usual spread of a reader (table of the record)
k = y.std(0) / w.std(0); d2 = np.concatenate([(R[a][n] * (y.std(0) / np.concatenate([R[a][m][sets[m].kh] for m in N]).std(0)) - R[c][n] * k)[sets[n].kh] for n in N]); print('size of the change, semitones (one spread = 2.9), each arm as wide as the readers: height %.2f, movement %.2f (root mean square); over 2 semitones in height: %.1f %% of the syllables' % (*(big * (d2 ** 2).mean(0) ** .5), 100 * (np.abs(d2[:, 0]) * big > 2).mean()))
