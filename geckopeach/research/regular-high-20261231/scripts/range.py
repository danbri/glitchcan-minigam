"""Where are our voices among the real readers?   python3 range.py <arrays of depth.py> <our names a,b> <names that are no readers: Kokoro, ...> [out.json]
A line through the windows of all readers, each reader with an own height: depth = own + a log2(pitch) + b |change of pitch| + c loudness. Then each voice at the pitch, the change and the loudness of our first voice (the middle of its windows). Rule: README, section 4."""
import json, sys, numpy as np, depth
f, ours, no, *out = sys.argv[1:]; O = np.load(f); ours, no = ours.split(','), [n for n in no.split(',') if n in O.files]; C = depth.COL.index; READ = [n for n in O.files if n not in no and n not in ours and len(O[n]) > 800 and not (n[:2] == 't-' and 'l-' + n[2:] in O.files)]; GR = [(-4, 9), (-8, -4), (-14, -8), (-24, -14)]
def cols(R): q = R[:, C('loud')] > -24; R = R[q]; return np.c_[np.log2(R[:, C('f0')]), np.minimum(np.abs(R[:, C('move')]), 60) / 10, R[:, C('loud')] / 10], np.clip(depth.D(R)[:, :3], -8, 45), np.clip(depth.DN(R)[:, :3], -8, 45)
D = {n: cols(O[n]) for n in O.files if n in READ or n in no or n in ours}; ref = np.median(D[ours[0]][0][D[ours[0]][0][:, 2] > -1.4], 0); rng = np.random.default_rng(0); XX, YY = [], []
for n in READ:
    x, y, _ = D[n]; k = rng.permutation(len(x))[:2500]; XX.append(x[k] - x[k].mean(0)); YY.append(y[k] - y[k].mean(0))
B = np.linalg.lstsq(np.concatenate(XX), np.concatenate(YY), rcond=None)[0]; print(len(READ), 'readers; at pitch %.0f Hz, change %.0f semitones a second, loudness %.1f dB' % (2 ** ref[0], 10 * ref[1], 10 * ref[2])); print('dB for an octave of pitch', B[0].round(1), '; for 10 semitones/s', B[1].round(2), '; for 10 dB of loudness', B[2].round(1))
def at(n, k, sel=slice(None)): x, *y = D[n]; return np.median(y[k][sel] - (x[sel] - ref) @ B, 0)
J = {}
for k, name in ((0, 'depth'), (1, 'depth without the noise of the recording')):
    V = {n: at(n, k) for n in D}; R = np.stack([V[n] for n in READ]); print('\n' + name + ', dB: 0.1-1 | 1-2.5 | 2.5-5 kHz'); q = np.nanpercentile(R, [0, 10, 50, 90, 100], axis=0); s = np.nanstd(R, 0, ddof=1)
    for lab, v in zip(('lowest', '10 %', 'middle', '90 %', 'highest'), q): print('  readers %-8s' % lab, ' | '.join('%5.1f' % a for a in v))
    for n in ours + no: print('  %-16s' % n, ' | '.join('%5.1f (%2d of %d over it, %+.1f SD)' % (V[n][j], (R[:, j] > V[n][j]).sum(), len(READ), (V[n][j] - q[2, j]) / s[j]) for j in range(3)))
    J[name] = {n: [round(float(a), 2) for a in v] for n, v in V.items()}
print('\nby loudness (dB under the loud part of the same voice). Readers: lowest, 10 %, middle, 90 %, highest; then each voice: value (readers over it of all, SD from the middle)'); J['loudness'] = {}
for a, b in GR:
    sel = lambda n: (D[n][0][:, 2] * 10 > a) & (D[n][0][:, 2] * 10 <= b); here = np.array([ref[0], ref[1], np.median(np.concatenate([D[n][0][sel(n)][:, 2] for n in ours]))]); g = lambda n: np.median(D[n][1][sel(n)] - (D[n][0][sel(n)] - here) @ B, 0); R = np.stack([g(n) for n in READ if sel(n).sum() > 60])
    for j, band in ((0, '0.1-1'), (1, '1-2.5'), (2, '2.5-5')): r = R[:, j]; q = np.percentile(r, [0, 10, 50, 90, 100]); print('%4d to %4d dB, %-6s' % (min(b, 0), a, band), ' '.join('%5.1f' % v for v in q), '|', '  '.join('%s %.1f (%d of %d, %+.1f)' % (n, g(n)[j], (r > g(n)[j]).sum(), len(r), (g(n)[j] - q[2]) / r.std(ddof=1)) for n in ours + no)); J['loudness'][f'{a} {band}'] = dict(readers=q.round(2).tolist(), **{n: round(float(g(n)[j]), 2) for n in ours + no})
J['readers'] = READ; J['ref'] = ref.tolist(); J['line'] = B.round(3).tolist()
if out: json.dump(J, open(out[0], 'w'), indent=0)
