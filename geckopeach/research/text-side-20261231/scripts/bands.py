"""Levels in bands at 48 kHz against the whole level, mean of texts and noises.   python3 bands.py <name>=<folder> ..."""
import os, sys, numpy as np, soundfile as sf
B = [70, 500, 1000, 2000, 4000, 6000, 7300, 9300, 11200, 14000]; print('Hz', *B)
R = {}
for a in sys.argv[1:]:
    n, d = a.split('='); O = []
    for s in sorted(os.listdir(d)):
        for f in sorted(os.listdir(f'{d}/{s}')):
            x, fs = sf.read(f'{d}/{s}/{f}'); assert fs == 48000; F = np.abs(np.fft.rfft(x)) ** 2; h = np.fft.rfftfreq(len(x), 1 / fs); O.append([10 * np.log10(F[(h >= p) & (h < q)].sum() / F.sum() + 1e-12) for p, q in zip(B, B[1:])])
    R[n] = np.mean(O, 0); print(n, R[n].round(2))
