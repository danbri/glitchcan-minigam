"""Our voices against groups of readers apart: all, a studio only, fresh readers.   python3 studio.py <m|w> <arrays of the record .npz> <arrays of fresh readers .npz> <arrays of our new sounds .npz> <our names a,b>
The line (pitch, pitch movement, loudness) and the point are those of range.py, made again from the readers of the group `all`. For each group: how many readers are more regular, the middle, the 10 and 90 % lines. Half loud: -8 to -4 dB; and by rank: the windows between 30 and 60 % of the loudness order of a voice."""
import sys, os, numpy as np; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'); import depth
sex, a, b, c, ours = sys.argv[1:]; ours = ours.split(','); A, F, O = np.load(a), np.load(b), np.load(c); C = depth.COL.index
old = [n for n in A.files if n not in ('ours', 'am_michael', 'af_heart') and len(A[n]) > 800 and not (n[:2] == 't-' and 'l-' + n[2:] in A.files)]; new = [n for n in F.files if len(F[n]) > 500]
def cols(R): R = R[R[:, C('loud')] > -24]; return np.c_[np.log2(R[:, C('f0')]), np.minimum(np.abs(R[:, C('move')]), 60) / 10, R[:, C('loud')] / 10], np.clip(depth.D(R)[:, :3], -8, 45)
D = {**{n: cols(A[n]) for n in A.files}, **{'f' + n: cols(F[n]) for n in new}, **{'n-' + n: cols(O[n]) for n in O.files}}; rng = np.random.default_rng(0); ref = np.median(D['n-' + ours[0]][0][D['n-' + ours[0]][0][:, 2] > -1.4], 0); G = {'all': old, 'studio': [n for n in old if n[0] in 'ahd' or n == 'l-lj'], 'fresh': ['f' + n for n in new]}; X, Y = [], []
for n in old + G['fresh']: x, y = D[n]; k = rng.permutation(len(x))[:2500]; X.append(x[k] - x[k].mean(0)); Y.append(y[k] - y[k].mean(0))
B = np.linalg.lstsq(np.concatenate(X), np.concatenate(Y), rcond=None)[0]; Z = ['n-' + n for n in O.files] + [n for n in ('ours', 'am_michael', 'af_heart') if n in D]
def rank(x): r = x[:, 2].argsort().argsort() / len(x); return (r > .3) & (r <= .6)
S = {'whole voice': lambda x: x[:, 2] > -9, 'loud, over -4 dB': lambda x: x[:, 2] > -.4, 'half loud, -8 to -4 dB': lambda x: (x[:, 2] <= -.4) & (x[:, 2] > -.8), 'half loud, by rank 30 to 60 %': rank, 'weak, -14 to -8 dB': lambda x: (x[:, 2] <= -.8) & (x[:, 2] > -1.4)}
print('pitch %.0f; readers:' % 2 ** ref[0], {g: len(v) for g, v in G.items()})
for s, sel in S.items():
    here = ref.copy()
    if s != 'whole voice': here[2] = np.median(np.concatenate([D['n-' + n][0][sel(D['n-' + n][0])][:, 2] for n in ours]))
    v = {n: np.median(y[sel(x)] - (x[sel(x)] - here) @ B, 0) for n, (x, y) in D.items()}
    for j, band in ((1, '1 to 2.5 kHz'), (2, '2.5 to 5 kHz')):
        print(f'\n{s}, {band}')
        for g, N in G.items():
            r = np.array([v[n][j] for n in N]); print('  %-7s %5.1f / %5.1f / %5.1f / %5.1f / %5.1f |' % (g, *np.percentile(r, [0, 10, 50, 90, 100])), '  '.join('%s %.2f (%d over, %+.1f SD)' % (n, v[n][j], (r > v[n][j]).sum(), (v[n][j] - np.median(r)) / r.std(ddof=1)) for n in Z))
