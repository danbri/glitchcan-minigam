"""Regular against irregular sound without pulse instants: the highest normalised correlation of 30 ms with the sound one period earlier (70 to 200 Hz), in two bands; r -> 10 log10((1 - r) / r). Median of the louder half of the voiced frames (r over 0.6 in the low band).
  python3 hnr.py <folder of clips.py> name ..."""
import glob, sys
import numpy as np, scipy.signal as ss, soundfile as sf
def one(f):
    x, fs = sf.read(f); lo, hi = [ss.sosfiltfilt(ss.butter(4, b, 'band', fs=fs, output='sos'), x) for b in ((100, 1000), (1000, 3000))]; o = []; e = np.convolve(lo ** 2, np.ones(480) / 480, 'same')
    for t in range(1000, len(x) - 1000, 160):
        a = lo[t:t + 480]; L = np.arange(fs // 200, fs // 70); L = L[L <= t]; B = np.lib.stride_tricks.sliding_window_view(lo[t - L[-1]:t - L[0] + 480], 480)[::-1]; c = B @ a / np.sqrt((B ** 2).sum(1) * (a ** 2).sum() + 1e-20); k = c.argmax(); h, g = hi[t:t + 480], hi[t - L[k]:t - L[k] + 480]; o.append([e[t + 240], c[k], h @ g / np.sqrt((h @ h) * (g @ g) + 1e-20)])
    o = np.array(o); o = o[o[:, 1] > .6]; return o[o[:, 0] > np.median(o[:, 0])][:, 1:]
for n in sys.argv[2:]:
    R = np.concatenate([one(f) for f in sorted(glob.glob(f'{sys.argv[1]}/wav/{n}-*.wav'))]).clip(.02, .9999); q = 10 * np.log10((1 - R) / R); print('%-9s irregular over regular: 0.1 to 1 kHz %.1f dB, 1 to 3 kHz %.1f dB (%d frames)' % (n, *np.median(q, 0), len(q)))
