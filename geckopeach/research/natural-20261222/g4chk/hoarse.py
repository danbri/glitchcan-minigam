"""Is a voice hoarse or rough? Vowels only.   python3 hoarse.py <man|woman> <folder of join/say.mjs | rec:<speaker>> ... [--json out]
HNR: harmonics against noise from the normalised autocorrelation at the best lag (70 to 1500 Hz, window 45 ms), dB. CPP: height of the cepstral peak over its line (0.2 to 7 kHz spectrum, window 45 ms), dB. The bad side of both is LOW.
altT, altA: neighbour periods, one long one short / one strong one weak: |x[k-1] - 2 x[k] + x[k+1]| / 4 with the same sign three times in a row counts as a double period: share of periods, % (altT over 1.2 % of the period, altA over 0.6 dB). The bad side is HIGH. Periods are found in the sound itself (autocorrelation, then the largest agreement of neighbours), the same for recordings and voices.
shim, jit: mean step between neighbour periods, dB and % (report). One value for each text (or recording); 16 kHz for all."""
import sys, os, json, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); fs = 16000; LP = butter(2, (70, 1500), 'band', fs=fs, output='sos')
def one(x, ph, lo, hi):
    x = x / np.sqrt((x ** 2).mean()); b = sosfiltfilt(LP, x); H, C, TT, AA, S, J = [], [], [], [], [], []; m = int(.045 * fs); w = np.hanning(m); aw = np.fft.irfft(np.abs(np.fft.rfft(w, 4096)) ** 2)[:m]; L0, L1 = int(fs / hi), int(fs / lo)
    for p, t0, t1 in ph:
        if p not in VOW or t1 - t0 < .06: continue
        a, e = int((t0 + .01) * fs), int((t1 - .01) * fs); lag = []
        for k in range(a, e - m, 160):
            s = b[k:k + m] * w; r = np.fft.irfft(np.abs(np.fft.rfft(s - s.mean(), 4096)) ** 2)[:m]; r = r / r[0] / (aw / aw[0]); j = L0 + int(np.argmax(r[L0:L1] - .02 * np.log2(np.arange(L0, L1) / L0))); q = min(r[j], .9999)
            if q < .5: continue
            H.append(10 * np.log10(q / (1 - q))); lag.append(j); X = np.abs(np.fft.rfft(x[k:k + m] * w, 2048)) + 1e-6; f = np.fft.rfftfreq(2048, 1 / fs); X = 20 * np.log10(X); X[(f > 7000)] = X[f <= 7000][-1]; c = np.fft.irfft(X); c = np.abs(c[:1024]); u = np.arange(40, 320); z = 20 * np.log10(c[u] + 1e-9); g = np.polyfit(u, z, 1); i = L0 + int(np.argmax(c[L0:L1])); C.append(20 * np.log10(c[i] + 1e-9) - np.polyval(g, i))
        if len(lag) < 2: continue
        T = float(np.median(lag)); U = resample_poly(b[max(0, a - 400):e + 400], 8, 1); o = 8 * min(a, 400); n = int(8 * T); g = [o + int(np.argmax(U[o:o + n]))]
        while g[-1] + 2.3 * n < len(U) and g[-1] < o + 8 * (e - a):   # the next period: where the last period agrees best with the sound
            s = U[g[-1]:g[-1] + n]; K = np.arange(int(.88 * n), int(1.12 * n)); v = np.lib.stride_tricks.sliding_window_view(U[g[-1] + K[0]:g[-1] + K[-1] + n], n)[:len(K)]; r = v @ s / (np.linalg.norm(v, axis=1) * np.linalg.norm(s) + 1e-9); g.append(g[-1] + int(K[np.argmax(r)]))
        if len(g) < 6: continue
        P = np.diff(g) / 8 / fs; A = np.array([10 * np.log10((U[i:j] ** 2).mean() + 1e-9) for i, j in zip(g[:-1], g[1:])]); S.append(np.abs(np.diff(A)).mean()); J.append(100 * np.abs(np.diff(P)).mean() / P.mean())
        for v, lim, out in ((P / P.mean() * 100, 1.2, TT), (A, .6, AA)): d = np.diff(v); z = d[1:] * d[:-1] < 0; c = np.minimum(np.abs(d[1:]), np.abs(d[:-1])) > lim; q = z & c; out += list((q[1:-1] & q[:-2] & q[2:])) if len(q) > 2 else []
    M = lambda v: float(np.mean(v)) if len(v) else np.nan
    return [M(H), M(C), 100 * M(TT), 100 * M(AA), M(S), M(J)]
def recs(s):
    import pickle; W = '/home/user/wt-diff-dl/'
    if s == 'bdl': D = pickle.load(open(W + 'signal/data-rel2.pkl', 'rb')); I = [i for i in json.load(open(W + 'signal/vm.json')) if i in D]
    else:
        sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../speakers'); from load import load as ld; D, tr, va, te = ld([s]); I = va[s]
    o = {}
    for i in I: al = D[i]['al']; T = [a[1][0] for a in al] + [D[i]['dur'] if 'dur' in D[i] else al[-1][1][-1]]; o[i] = (np.asarray(D[i]['x'], float), [(a[0], T[k], T[k + 1]) for k, a in enumerate(al)])
    return o
if __name__ == '__main__':
    A = sys.argv[1:]; out = (lambda i: (A.pop(i), A.pop(i))[1])(A.index('--json')) if '--json' in A else None; lo, hi = dict(man=(55, 260), woman=(90, 400))[A[0]]; J = json.load(open(out)) if out and os.path.exists(out) else {}; N = ('HNR', 'CPP', 'altT', 'altA', 'shim', 'jit')
    for d in A[1:]:
        n = d if d.startswith('rec:') else os.path.basename(d.rstrip('/'))
        if d.startswith('rec:'): R = recs(d[4:])
        else: I = json.load(open(d + '/info.json')); R = {i: ((lambda x, q: resample_poly(x, 1, q // fs) if q != fs else x)(*sf.read(f'{d}/{i}.wav')), q['phones']) for i, q in I.items()}
        J[n] = {i: one(*v, lo, hi) for i, v in R.items()}; v = np.array(list(J[n].values())); print('%-14s n %d ' % (n, len(v)), '  '.join('%s %.2f +- %.2f' % z for z in zip(N, np.nanmean(v, 0), np.nanstd(v, 0, ddof=1) / len(v) ** .5)), flush=True)
    if out: json.dump(J, open(out, 'w'))
