"""Fixed filter that gives the legal LF pulse the mean spectrum of another pulse (minimum phase, 512 taps at 48 kHz).   python3 match.py <folder with *.pulse.f32: wanted> <folder: LF> <out.json>"""
import sys, glob, json, os, numpy as np
A, B, out = sys.argv[1:]; N = 2048; w = np.hanning(N); P = np.zeros((2, N // 2 + 1)); f = np.fft.rfftfreq(N, 1 / 48000)
for p in sorted(glob.glob(A + '/*.pulse.f32')):
    a, b = np.fromfile(p, np.float32), np.fromfile(p.replace(A, B), np.float32); e = np.array([np.mean(a[i:i + N] ** 2) for i in range(0, len(a) - N, 512)]); th = np.percentile(e, 90) * .02
    for i, v in zip(range(0, len(a) - N, 512), e):
        if v > th: P[0] += np.abs(np.fft.rfft(a[i:i + N] * w)) ** 2 / v; P[1] += np.abs(np.fft.rfft(b[i:i + N] * w)) ** 2 / v
x = np.minimum(1, 2595 * np.log10(1 + f / 700) / (2595 * np.log10(1 + 8000 / 700))); m = (f > 70) & (f < 8000); K = 14; C = np.cos(np.pi * np.arange(K)[None] * x[:, None]); y = .5 * np.log(P[0] / P[1]); W = np.sqrt(np.gradient(x)) * m; c = np.linalg.lstsq(C * W[:, None], y * W, rcond=None)[0]; g = C @ c; print('filter, dB at', [(int(q), round(8.686 * g[np.argmin(abs(f - q))], 1)) for q in (100, 200, 400, 800, 1500, 2500, 4000, 6000, 8000)], 'error of the fit dB', round(8.686 * np.sqrt(np.mean((g - y)[m] ** 2)), 2))
M = 8192; ff = np.fft.rfftfreq(M, 1 / 48000); xx = np.minimum(1, 2595 * np.log10(1 + ff / 700) / (2595 * np.log10(1 + 8000 / 700))); G = np.cos(np.pi * np.arange(K)[None] * xx[:, None]) @ c; cep = np.fft.irfft(G); cep[1:M // 2] *= 2; cep[M // 2 + 1:] = 0; h = np.fft.irfft(np.exp(np.fft.rfft(cep)))[:512]; json.dump([float('%.6g' % v) for v in h], open(out, 'w'))
