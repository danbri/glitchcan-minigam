"""Clicks and values that are not finite.   python3 clicks.py <folders of wav and json of say.mjs, heart.py ...>
A click: 1 ms over 4 kHz in the middle of a vowel (15 ms from its ends) that is 20 dB over the middle value of the 40 ms round it, and at least 45 dB under full voice or louder. Also the largest step from sample to sample against the largest sample."""
import glob, json, sys, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
from scipy.ndimage import median_filter
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
for d in sys.argv[1:]:
    late = 0. if 'heart' in d else .011; n = bad = 0; top = []; st = []
    for f in sorted(glob.glob(d + '/*.wav')):
        x, fs = sf.read(f); bad += int((~np.isfinite(x)).sum()); h = sosfiltfilt(butter(6, 4000, 'hp', fs=fs, output='sos'), x); m = fs // 1000; e = (h[:len(h) // m * m].reshape(-1, m) ** 2).mean(1) + 1e-14; r = 10 * np.log10(e / median_filter(e, 41)); full = 10 * np.log10(np.percentile(x ** 2, 99)); st.append(np.abs(np.diff(x)).max() / np.abs(x).max())
        for q in json.load(open(f[:-3] + 'json')):
            if q['p'] in V and q['t1'] - q['t0'] > .05:
                s = slice(int((q['t0'] + late + .015) * 1000), int((q['t1'] + late - .015) * 1000)); k = r[s]; l = 10 * np.log10(e[s]) - full; n += int(((k > 20) & (l > -45)).sum()); top.append(k.max() if len(k) else 0)
    print('%-10s clicks %d, not finite %d, largest burst: 99 %% of the vowels %.1f dB, all %.1f; largest step %.2f of the largest sample' % (d.rstrip('/').split('/')[-1], n, bad, np.percentile(top, 99), max(top), max(st)))
