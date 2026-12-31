"""How large is the change against a change that is only another noise?   python3 heardiff.py <folder s> <present> <new> <noise 1> <noise 2>
Levels in 24 bands (ERB scale, 0.1 to 7 kHz), windows of 20 ms, within 40 dB of the loudest. Value: middle and 90 % of the size of the level difference, dB: new against present with the same noise; present against present with another noise."""
import glob, os, sys, numpy as np, soundfile as sf
d, a, b, n1, n2 = sys.argv[1:]; e = np.linspace(21.4 * np.log10(1 + .1 * 4.37), 21.4 * np.log10(1 + 7 * 4.37), 25); hz = (10 ** (e / 21.4) - 1) / 4.37 * 1000; fr = np.fft.rfftfreq(1024, 1 / 16000)
def lev(f, win): x = sf.read(f)[0]; F = np.lib.stride_tricks.sliding_window_view(np.pad(x, 512), win)[::80] * np.hanning(win); P = np.abs(np.fft.rfft(F, 1024, axis=1)) ** 2; return 10 * np.log10(np.stack([P[:, (fr >= u) & (fr < v)].sum(1) for u, v in zip(hz, hz[1:])], 1) + 1e-9)
def out(A, B): n = min(len(A), len(B)); A, B = A[:n], B[:n]; on = A > A.max() - 40; D = np.abs(A - B); return [D[:, k][on[:, k]] for k in (slice(0, 9), slice(9, 16), slice(16, 24))]
for win in (320, 640):
    for lab, f, g in (('new - present, same noise', (a, n1), (b, n1)), ('present, other noise', (a, n1), (a, n2)), ('new, other noise', (b, n1), (b, n2))):
        R = [out(lev(p, win), lev(f'{d}/{g[0]}/{g[1]}/{os.path.basename(p)}', win)) for p in sorted(glob.glob(f'{d}/{f[0]}/{f[1]}/*.wav'))]; print(win, '%-26s' % lab, ' | '.join('%.0f to %.0f Hz: %.2f, %.2f' % (hz[i], hz[j], *np.percentile(np.concatenate([r[k] for r in R]), [50, 90])) for k, (i, j) in enumerate(((0, 9), (9, 16), (16, 24)))))
