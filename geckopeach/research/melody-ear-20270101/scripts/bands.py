"""Level and bands of each form, the six sentences of the page and all 20.   python3 bands.py <out of say.mjs> <id,id,id of the woman> <id,id,id of the man>     dB against 100 to 1000 Hz; power over all clips of a form"""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import welch
d, *six = sys.argv[1:]; B = ((1000, 2500), (2500, 5000), (5000, 7300), (7300, 9000), (9000, 11000), (11000, 14000))
for p, ids in zip('wm', six):
    for name, I in (('all 20', sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{d}/{p}T48/5/*.wav'))), ('page', ids.split(','))):
        for k in 'TMR':
            P = 0; L = []; top = 0
            for i in I: x, fs = sf.read(f'{d}/{p}{k}48/5/{i}.wav'); assert np.isfinite(x).all(); q, v = welch(x, fs, nperseg=2048); P = P + v; L.append(10 * np.log10(np.mean(x ** 2))); top = max(top, np.abs(x).max())
            b = lambda a, c: 10 * np.log10(P[(q >= a) & (q < c)].sum()); r = b(100, 1000); print(p, k, name, 'level %.1f dB, highest sample %.2f |' % (np.mean(L), top), ' '.join('%g-%g kHz %.1f' % (a / 1e3, c / 1e3, b(a, c) - r) for a, c in B))
