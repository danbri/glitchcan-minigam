"""clicks.py <dir>...: peak in 5 ms against the RMS of the 60 ms round it (dB), largest value of each clip: a click gives a large number."""
import sys, glob, numpy as np, soundfile as sf
for d in sys.argv[1:]:
    R = []
    for f in sorted(glob.glob(d + '/*.wav')):
        x, fs = sf.read(f); h = int(.005 * fs); n = len(x) // h; p = np.abs(x[:n * h]).reshape(n, h).max(1); R.append(20 * np.log10(p.max() / np.sqrt(np.mean(np.sort(p)[n // 2:] ** 2))))
    print(d, 'clips', len(R), 'highest 5 ms peak over the RMS of the 5 ms peaks: median %.1f, 90%% %.1f, max %.1f dB' % (np.median(R), np.percentile(R, 90), max(R)))
