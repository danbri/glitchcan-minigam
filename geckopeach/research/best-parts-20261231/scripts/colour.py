"""Mean spectrum in bands, and the level of the hisses, of forms against one form, dB.   python3 colour.py <texts' times.json or -> <first form's folder with 48 kHz wavs> <other folders ...>
Each sound first gets the same level of its active parts (70 Hz to 7.2 kHz, as ear/scripts/norm.py). Mean of the power over all sentences; error = standard error over the sentences of the difference in dB. The hisses: S SH F TH, 2.5 to 7 kHz, mean power."""
import glob, json, os, sys, numpy as np, soundfile as sf; from scipy.signal import resample_poly, fftconvolve
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ear/scripts'); from norm import active, BAND
B = [70, 300, 700, 1000, 1700, 2500, 3500, 5000, 7300, 9300, 11200, 14000]; times, *F = sys.argv[1:]; T = json.load(open(times)) if times != '-' else {}; R, HS = {}, {}
for d in F:
    P, H = {}, {}
    for f in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(f)[:-4]; x, fs = sf.read(f); y = x if fs == 16000 else resample_poly(x, 1, fs // 16000); x = x / active(fftconvolve(y, BAND, 'same'))[1]
        X = np.abs(np.fft.rfft(x)) ** 2; q = np.fft.rfftfreq(len(x), 1 / fs); P[i] = [X[(q >= a) & (q < b)].sum() / len(x) ** 2 for a, b in zip(B, B[1:])]
        for p, a, b in T.get(i, []):
            if p in ('S', 'SH', 'F', 'TH'):
                z = x[int(a * fs):int(b * fs)]
                if len(z) > .03 * fs: Z = np.abs(np.fft.rfft(z * np.hanning(len(z)))) ** 2; h = np.fft.rfftfreq(len(z), 1 / fs); H.setdefault(p, []).append(Z[(h > 2500) & (h < 7000)].sum() / len(z) ** 2)
    R[d], HS[d] = P, H
print('band Hz      ', *['%11s' % f'{a}-{b}' for a, b in zip(B, B[1:])]); A = R[F[0]]
for d in F[1:]:
    I = sorted(set(A) & set(R[d])); a, b = np.array([A[i] for i in I]), np.array([R[d][i] for i in I]); D = 10 * np.log10(b + 1e-15) - 10 * np.log10(a + 1e-15); print('%-13s' % d[-13:], *['%+6.1f (%.1f)' % (10 * np.log10(q / p), s) for p, q, s in zip(a.sum(0), b.sum(0), D.std(0, ddof=1) / len(I) ** .5)], '| hisses', *['%s %+.1f' % (p, 10 * np.log10(np.mean(HS[d][p]) / np.mean(HS[F[0]][p]))) for p in HS[d]], 'all %+.1f' % (10 * np.log10(np.mean(sum(HS[d].values(), [])) / np.mean(sum(HS[F[0]].values(), [])))) if HS[d] else '')
