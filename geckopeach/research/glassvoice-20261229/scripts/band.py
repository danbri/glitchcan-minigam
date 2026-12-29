"""Spectrum and pitch of folders of WAV files: level of bands against the band 0 to 1 kHz, the frequency under which 99 % of the power lies, median and spread of the pitch.
python3 -I band.py <out.json> <name>=<folder> ...
Pitch: Praat (parselmouth), 60 to 400 Hz, voiced frames of 10 ms."""
import json, sys, glob, os
import numpy as np
from scipy.io import wavfile
from scipy.signal import welch
import parselmouth
BANDS = [(0, 1000), (1000, 2000), (2000, 4000), (4000, 8000), (8000, 12000), (12000, 16000), (16000, 20000), (20000, 24000)]
def pitch(x):
    q = parselmouth.Sound(x, 48000).to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=400).selected_array['frequency']
    return q[q > 0]
res = {}
for s in sys.argv[2:]:
    name, d = s.split('='); P = 0; f0 = []; sec = 0
    for p in sorted(glob.glob(d + '/*.wav')):
        fs, x = wavfile.read(p); x = x.astype(float) / 32768; assert fs == 48000
        f, q = welch(x, fs, nperseg=4096); P = P + q / q.sum(); f0 += [pitch(x)]; sec += len(x) / fs
    f0 = np.concatenate(f0); c = np.cumsum(P) / P.sum()
    base = P[(f >= 0) & (f < 1000)].sum()
    res[name] = {'bands_dB_re_0_1k': {f'{a//1000}-{b//1000}k': round(10 * np.log10(P[(f >= a) & (f < b)].sum() / base), 1) for a, b in BANDS},
                 'f99_Hz': round(float(f[np.searchsorted(c, .99)])), 'pitch_median_Hz': round(float(np.median(f0)), 1),
                 'pitch_sd_semitones': round(float(np.std(12 * np.log2(f0 / np.median(f0)))), 2), 'seconds': round(sec, 1)}
    print(name, json.dumps(res[name]))
json.dump(res, open(sys.argv[1], 'w'), indent=1)
