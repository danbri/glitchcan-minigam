"""Are the phone lengths too even, and is the missing part in the text? (README.md, rule F)   python3 even.py
Needs oof-<speaker>-dur.pkl and oof-four+-dur.pkl of choose.py. All training sentences, out of the fold; ln of the length, mean of the phone removed for each speaker; the last phone of a sentence is left out."""
from four import *
Q = {k: Spk(k) for k in SPK}; R = {}; D4 = rows([Q[k] for k in SPK], [Q[k].train for k in SPK], list(SPK)); q4 = cached('four+-dur', None)[:, 0] / 2; at = {k: np.where(D4['sp'] == k)[0] for k in SPK}
print('%-4s %8s %8s %8s | %s' % ('', 'aligner1', 'aligner2', 'both', 'text gives (SD): own model, four speakers | rest seen by both aligners: own, four | factor for the spread of the person: own, four'))
for k in SPK:
    D = rows([Q[k]], [Q[k].train]); own = cached(k + '-dur', None)[:, 0] / 2; y, y2, b = D['Y'][:, 0] / 2, D['Y2'][:, 0] / 2, D['both'] & ~D['last']; four = q4[at[k]]; P = D['pid']
    def dev(v):  # mean of the phone removed, over the phones that both aligners have
        o = np.full(len(v), np.nan)
        for p in set(P): m = (P == p) & b; o[P == p] = v[P == p] - v[m].mean() if m.sum() > 2 else np.nan
        return o
    a, c, u, f = map(dev, (y, y2, own, four)); m = b & np.isfinite(a) & np.isfinite(c) & np.isfinite(u) & np.isfinite(f); co = lambda x, z: np.mean((x[m] - x[m].mean()) * (z[m] - z[m].mean())); tr = co(a, c)
    print('%-4s %8.3f %8.3f %8.3f |  %.3f  %.3f | %.3f  %.3f |  %.2f  %.2f   (n %d)' % (k, co(a, a) ** .5, co(c, c) ** .5, tr ** .5, co(u, u) ** .5, co(f, f) ** .5, max(0, co(a - u, c - u)) ** .5, max(0, co(a - f, c - f)) ** .5, (tr / co(u, u)) ** .5, (tr / co(f, f)) ** .5, m.sum()))
    for i in np.unique(D['id']): j = D['id'] == i; R[k, i[4:]] = (P[j], (a - f)[j], (c - f)[j], m[j], a[j], c[j])
print('\nthe same place in the same sentence, two speakers: covariance of the rest (four-speaker model) of one, first aligner, with the rest of the other, second aligner; as a part of the rest that both aligners see')
for x, k in enumerate(SPK):
    for l in SPK[x + 1:]:
        A = [[] for _ in range(6)]
        for (s, i), r in R.items():
            if s != k or (l, i) not in R: continue
            r2_ = R[l, i]
            if len(r[0]) != len(r2_[0]) or (r[0] != r2_[0]).any(): continue
            m = r[3] & r2_[3]; [q.append(v[m]) for q, v in zip(A, (r[1], r[2], r2_[1], r2_[2], r[4], r2_[5]))]
        a1, a2, b1, b2, ya, yb = map(cat, A); c = lambda u, v: np.mean((u - u.mean()) * (v - v.mean())); sh = (c(a1, b2) + c(a2, b1)) / 2; own = (c(a1, a2) * c(b1, b2)) ** .5; print('%s %s  n %5d  shared %.4f of %.4f = %.0f %%; correlation of the whole deviation from the phone %.2f' % (k, l, len(a1), sh, own, 100 * sh / own, c(ya, yb) / (c(ya, ya) * c(yb, yb)) ** .5))
