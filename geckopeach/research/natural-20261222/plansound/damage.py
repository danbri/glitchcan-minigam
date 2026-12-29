"""The exchange the other way round.   python3 damage.py > damage.txt
WHY (19:50 UTC, after lack.txt): the shares of lack.py are over 100 %, because an exchanged part of the recording is an exact copy and also takes away the chance of the noise. So its 25 % rule for P3, P4 and P5 cannot be used. The distances of whole sounds in lack.txt are not touched by this.
Here one part of OURS goes into the RECORDING, and beside it the same part of the floor (the recording with other noise). Excess = distance with our part minus distance with the part of the floor. It is 0 for a part that differs only by chance.
RULES, written before any number of this file: the sum of the parts is not 100 %, so parts are only put in order. A part is AUDIBLE DAMAGE if its excess is 0.3 dB (slow) or 0.02 (fast) or more and has the same sign in 7 of 8 sentences. (0.3 dB and 0.02: half of the fit's gap in lack.txt, 0.49 and 0.032, rounded up.)
 For the fit: P1 or P2 damage -> the engine cannot make this part although all controls are free: option a. For the network: a part that is damage in the network and not in the fit -> the engine can do it, the network does not ask for it: training (options b, d).
Also: does our quick movement (4 to 25 Hz) go the same way as in the recording (correlation), and contrast = SD over the 32 bands of a voiced frame without the mean spectrum, ours over the recording. Correlation of the fit 0.9 or more and of the network under 0.6 -> the network moves by the right quantity in a wrong way.
Forecast [inferred]: fit: only P2 damage in fast. Networks: P3 the largest, P4 next, P1 small."""
from lack import *
R, M = {}, {}; rng = np.random.default_rng(0); wn = np.sin(np.pi * (np.arange(320) + .5) / 320)
for i in V + T:
    d = D[i]; x = sosfiltfilt(lp, d['x'].astype(float)); n = len(x); G = d['gci']; v = d['vo'] > 0; gf = np.load(W + ('fit-B/' if i in V else 'ladfit-B/') + i + '.npz')['gci'][:len(G)]; fx = feat(x); xr, xi = split(x, G, v); _, w0 = voiced(x, x, G, v, 'x', 'x'); u = np.zeros(n)
    for a in range(0, n - 320, 160): Z = np.fft.rfft(x[a:a + 320] * wn); u[a:a + 320] += np.fft.irfft(np.abs(Z) * np.exp(2j * np.pi * rng.random(161))) * wn
    fl = (xr + np.roll(xi, int(np.median(np.diff(G)) * FS))) * w0 + u * (1 - w0); bo = mask(n, [a[1][0] for a in d['al']][1:], .010)
    e0 = None
    for k, y in {'floor': fl, 'fit': load(P('page', i), x)[0], 'copy': load(P('copy', i), x)[0], 'u0': load(P('u0', i), x)[0], 'man 3': load(P('man3', i), x)[0]}.items():
        _, yi = split(y, gf if k in ('fit', 'copy') else G, v); S = {'whole': y, 'P1 irregular part': xr + yi, 'P2 phase, voiced': voiced(x, y, G, v, 'x', 'y')[0], 'P3 size, voiced': voiced(x, y, G, v, 'y', 'x')[0], 'P4 borders +- 10 ms': x * (1 - bo) + y * bo, 'P5 no voice': x * w0 + y * (1 - w0)}
        for p, s in S.items(): R.setdefault((k, p), []).append(dist(feat(s), fx))
        e = feat(y)[0][:, ::20]; r = fx[0][:, ::20]; m = np.convolve(w0[::20], np.ones(9) / 9, 'same')[:r.shape[1]] > .9; e, r = (np.maximum(z, z.max() - 40) for z in (e, r)); q = [z - z.mean(1, keepdims=True) for z in (e, r)]; a, b = (move(z, 4, 25)[:, m] for z in q); a, b = (z - z.mean(1, keepdims=True) for z in (a, b)); c = lambda z: (lambda h: (h - h.mean(0)).std(0).mean())(z[:, m] - z[:, m].mean(1, keepdims=True))
        M.setdefault(k, []).append([(a * b).sum() / np.sqrt((a * a).sum() * (b * b).sum()), c(e) / c(r)])
    print(i, 'borders +- 10 ms: %.0f %% of the time' % (100 * bo.mean()), flush=True)
R = {k: np.array(v) for k, v in R.items()}
for j, t in enumerate(('slow, dB', 'fast')):
    print('\nexcess over the floor, ' + t + ' (sentences with excess over 0)\n%-22s' % '' + ''.join('%-24s' % k for k in ('fit', 'copy', 'u0', 'man 3')))
    for p in ('whole', 'P1 irregular part', 'P2 phase, voiced', 'P3 size, voiced', 'P4 borders +- 10 ms', 'P5 no voice'): print('%-22s' % p + ''.join('%+6.3f +- %5.3f (%d)     ' % (e.mean(), e.std(ddof=1) / 8 ** .5, (e > 0).sum()) for e in (R[k, p][:, j] - R['floor', p][:, j] for k in ('fit', 'copy', 'u0', 'man 3'))))
print('\ncorrelation of the quick movement with the recording | contrast over the recording')
for k, r in M.items(): r = np.array(r); print('%-10s %.2f +- %.2f | %.2f +- %.2f' % (k, r[:, 0].mean(), r[:, 0].std(ddof=1) / 8 ** .5, r[:, 1].mean(), r[:, 1].std(ddof=1) / 8 ** .5))
