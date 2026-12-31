"""One table for the choice of the room (README, section 5).   python3 choose.py <folder with nm.npz nw.npz (depth.py), folds.json (folds.py), tail.json> <men.npz,fresh-men.npz> <women.npz,fresh-women.npz> <folds of the readers.json> <rooms dry,a15,...> <forms m..,w..> [out.json]
Readers: all together (studio, home, fresh). z: distance from their middle in their standard deviations. low: under the lowest reader. over90: over the 90 % line."""
import sys, os, json, numpy as np; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../regular-high-20261231/scripts'); import depth
d, men, women, folds, rooms, forms, *out = sys.argv[1:]; C = depth.COL.index; F, O, TL = json.load(open(folds)), json.load(open(d + '/folds.json')), json.load(open(d + '/tail.json')); rooms = rooms.split(','); J = {}
def cols(R): R = R[R[:, C('loud')] > -24]; return np.c_[np.log2(R[:, C('f0')]), np.minimum(np.abs(R[:, C('move')]), 60) / 10, R[:, C('loud')] / 10], np.clip(depth.D(R)[:, :3], -8, 45)
def readers(files):
    A, B = [np.load(f) for f in files.split(',')]; return {**{n: cols(A[n]) for n in A.files if n not in ('ours', 'am_michael', 'af_heart') and len(A[n]) > 800 and not (n[:2] == 't-' and 'l-' + n[2:] in A.files)}, **{'f' + n: cols(B[n]) for n in B.files if len(B[n]) > 500}}
for form in forms.split(','):
    sex = form[0]; Q = readers(men if sex == 'm' else women); N = np.load(f'{d}/n{sex}.npz'); V = {r: cols(N[f'{form}-{r}']) for r in rooms}; x = V['dry'][0]; ref = np.median(x[x[:, 2] > -1.4], 0); rng = np.random.default_rng(0); X, Y = [], []
    for a, b in Q.values(): k = rng.permutation(len(a))[:2500]; X.append(a[k] - a[k].mean(0)); Y.append(b[k] - b[k].mean(0))
    B = np.linalg.lstsq(np.concatenate(X), np.concatenate(Y), rcond=None)[0]; at = lambda q: np.median((q[1] - (q[0] - ref) @ B)[q[0][:, 2] > -.9], 0)
    W = {n: at(q) for n, q in Q.items()}; T = {}
    T['depth 1-2.5'] = [v[1] for v in W.values()], {r: at(V[r])[1] for r in rooms}; T['depth 2.5-5'] = [v[2] for v in W.values()], {r: at(V[r])[2] for r in rooms}
    ours = lambda n: n.split('/')[0][:4] in ('both', 'calm', 'wcle', 'wdri', 'mold', 'mnew', 'wold', 'wnew')
    if sex == 'w':
        for m in '13': T['period ' + m] = [F[n]['half'][m] for n in F if not ours(n)], {r: O[f'{form}-{r}']['half'][m] for r in rooms}
    else:
        for m in '13': T['period ' + m] = [v['half'][m] for n, v in O.items() if not ours(n) and n[0] == 'M'], {r: O[f'{form}-{r}']['half'][m] for r in rooms}
    for k in ('T', 'L40', 'L80'): T[k] = [np.mean([v[b][k] for b in ('low', 'high') if k in v[b]]) for n, v in TL.items() if not ours(n) and (k in v['low'] or k in v['high'])], {r: np.mean([TL[f'{form}-{r}'][b][k] for b in ('low', 'high')]) for r in rooms}
    print(f'\n{form}: pitch %.0f, {len(Q)} readers for the depth\n| measure | n | least | 10 %% | middle | 90 %% | most | ' % 2 ** ref[0] + ' | '.join(rooms) + ' |\n|' + '---|' * (7 + len(rooms)))
    for k, (v, o) in T.items():
        v = np.array(v); q = np.percentile(v, [0, 10, 50, 90, 100]); s = v.std(ddof=1); z = {r: (o[r] - q[2]) / s for r in rooms}; J[f'{form} {k}'] = dict(readers=[round(float(a), 3) for a in q], **{r: [round(float(o[r]), 3), round(float(z[r]), 2)] for r in rooms})
        print(f'| {k} | {len(v)} | ' + ' | '.join('%.2f' % a for a in q) + ' | ' + ' | '.join('%.2f (%+.1f)%s' % (o[r], z[r], ' UNDER ALL' if o[r] < q[0] and k[0] == 'd' else ' over 90 %' if o[r] > q[3] and k in ('T', 'L40', 'L80') else '') for r in rooms) + ' |')
use = [k for k in J if k.split(' ', 1)[1] != 'L40']; print('\nmean distance from the middle, SD (without L40):', {r: round(float(np.mean([abs(J[k][r][1]) for k in use])), 3) for r in rooms}, '| man:', {r: round(float(np.mean([abs(J[k][r][1]) for k in use if k[0] == 'm'])), 2) for r in rooms}, '| woman:', {r: round(float(np.mean([abs(J[k][r][1]) for k in use if k[0] == 'w'])), 2) for r in rooms})
if out: json.dump(J, open(out[0], 'w'), indent=0)
