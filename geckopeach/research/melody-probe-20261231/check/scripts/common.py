"""My own ceiling: what is common to readers of the same sentence (check.md, F).   python3 common.py [arm,arm,...]
Stories: pairs of readers of LibriTTS with the same sentence; common = covariance / variance; SE: READERS drawn again (a pair counts as often as both its readers). ARCTIC: pairs, and the mean of the other readers against each one (square of r, by reader).
Arms: part of the common that they give, with the times of the other reader of the pair."""
import collections, itertools, sys; from mine import *
def pairs(q, full=False, skip=()):
    f = np.r_[np.flatnonzero(np.r_[True, np.diff(q.i) > 0]), len(q.i)]; G = collections.defaultdict(dict)
    for j, s in enumerate(q.Q):
        if q.ok[f[j]] and s['reader'] not in skip: G[' '.join(s['words']).lower(), f[j + 1] - f[j]].setdefault(s['reader'], np.arange(f[j], f[j + 1]))
    return [(a, b, v[a], v[b]) for v in G.values() for a, b in itertools.combinations(sorted(v), 2)], G
def common(q, arms={}, full=False, skip=(), n=600):
    L, _ = pairs(q, skip=skip); kh, kv = (q.kh & q.full, q.kv & q.full) if full else (q.kh, q.kv); R = sorted({x for p in L for x in p[:2]}); at = {r: z for z, r in enumerate(R)}; out = []
    for j, (t, k) in enumerate(((q.h, kh), (q.v, kv))):
        M = []
        for a, b, x, y in L:
            o = k[x] & k[y]; x, y = x[o], y[o]
            if len(x) < 4: M.append(np.zeros(6 + 4 * len(arms))); continue
            c = (lambda u: u - u.mean()) if j == 0 else (lambda u: u); u, w = c(t[x]), c(t[y]); m = [len(x), u.sum() + w.sum(), (u * w).sum(), (u ** 2).sum() + (w ** 2).sum(), 0, 0]
            for A in arms.values(): p, s = c(A[x, j]), c(A[y, j]); m += [p.sum() + s.sum(), (p ** 2).sum() + (s ** 2).sum(), (p * w).sum() + (s * u).sum(), 0]
            M.append(m)
        M = np.array(M, float); ia = np.array([at[p[0]] for p in L]); ib = np.array([at[p[1]] for p in L])
        def val(w):
            s = (M * w[:, None]).sum(0); N = 2 * s[0]; mu = s[1] / N; var = s[3] / N - mu ** 2; cov = 2 * s[2] / N - mu ** 2; o = [cov / var]
            for i in range(len(arms)): p, pp, x = s[6 + 4 * i:9 + 4 * i]; mp = p / N; o.append((x / N - mp * mu) ** 2 / (pp / N - mp ** 2) / var / o[0])
            return o
        rng = np.random.default_rng(2); B = []
        for _ in range(n): c = np.bincount(rng.integers(0, len(R), len(R)), minlength=len(R)); B.append(val((c[ia] * c[ib]).astype(float) + 1e-12))
        out.append((val(np.ones(len(L))), np.nanstd(B, 0)))
    return len(L), len(R), int(sum(len(p[2]) for p in L)), out
if __name__ == '__main__':
    arms = sys.argv[1].split(',') if len(sys.argv) > 1 else []; dev = {q['reader'] for q in Set('dev').Q}
    for n in ('same', 'arctic'):
        sets = {'dev': Set('dev'), n: Set(n)}; R = mixes(arms, sets) if arms else {}; q = sets[n]
        for full, skip, t in ((False, (), 'all'), (True, (), 'only syllables with four measured points'), (False, dev, 'without the readers of dev.clean')):
            if n == 'arctic' and skip: continue
            a, b, c, o = common(q, {k: v[n] for k, v in R.items()} if not full and not skip else {}, full, skip); print(f'{n}, {t}: {a} pairs, {b} readers, {c} syllables: common height {o[0][0][0]:.3f} ({o[0][1][0]:.3f}), movement {o[1][0][0]:.3f} ({o[1][1][0]:.3f})')
            if R and not full and not skip:
                for z, k in enumerate(R): print(f'   part of the common, {k}: height {o[0][0][z + 1]:.3f} ({o[0][1][z + 1]:.3f}), movement {o[1][0][z + 1]:.3f} ({o[1][1][z + 1]:.3f}), mean {(o[0][0][z + 1] + o[1][0][z + 1]) / 2:.3f}')
        if n == 'arctic': # the mean of the others
            _, G = pairs(q); rows = collections.defaultdict(list)
            for v in G.values():
                if len(v) < 7: continue
                for r in v:
                    for j, (t, k) in enumerate(((q.h, q.kh), (q.v, q.kv))):
                        o = [e for e in v if e != r]; X = np.stack([np.where(k[v[e]], t[v[e]], np.nan) for e in o]); m = np.nanmean(X, 0); z = k[v[r]] & np.isfinite(m); rows[j].append(np.c_[t[v[r]][z], m[z], np.full(z.sum(), sorted(q.sex[v[r][0]])[0] == 'F')])
            print('ARCTIC: square of r, mean of the other readers (6 to 9) with one reader: height %.3f, movement %.3f' % tuple(np.corrcoef(np.concatenate(rows[j])[:, :2].T)[0, 1] ** 2 for j in (0, 1)))
