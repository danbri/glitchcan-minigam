"""Peaks, level, spikes and values that are not finite in the 48 kHz sounds.   python3 faults.py <folder> <person,person>"""
import glob, sys, numpy as np, soundfile as sf
for n in sys.argv[2].split(','):
    p = 0; s = 0; c = 0; e = []; bad = 0
    for f in glob.glob(f'{sys.argv[1]}/{n}48/*/*.wav'):
        x, fs = sf.read(f); bad += not np.isfinite(x).all(); p = max(p, abs(x).max()); s += len(x) / fs; e.append((x ** 2).sum()); d = np.abs(np.diff(x, 2)); w = int(.02 * fs); m = np.sqrt(np.convolve(d ** 2, np.ones(w) / w, 'same')) + 1e-5; h = np.flatnonzero((d > 9 * m) & (d > .01)); c += 0 if not len(h) else 1 + (np.diff(h) > .005 * fs).sum()
    print(f'{n}: {s:.0f} s, highest {p:.2f}, level {10 * np.log10(sum(e) / s / fs):.1f} dB, spikes each second {c / s:.3f}, not finite {bad}')
