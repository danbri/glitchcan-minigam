"""dead.py <reference dir> <dir>...: vowels that lose their voice. Level at 90 to 600 Hz in each planned vowel against the same vowel of the reference (present voice), after equal clip level."""
import sys, json, os, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
def lev(d):
    o = {}
    for i, S in json.load(open(d + '/planned.json')).items():
        x, fs = sf.read(f'{d}/{i}.wav'); x = sosfiltfilt(butter(4, [90, 600], 'bandpass', fs=fs, output='sos'), x)
        for k, s in enumerate(S):
            if s['p'][-1].isdigit() or s['p'][:2] in 'IY IH EY EH AE AH ER AA AO OW UW UH AY AW OY AX'.split(): o[(i, k)] = 10 * np.log10(np.mean(x[int(s['t0'] * fs):int(s['t1'] * fs)] ** 2) + 1e-12)
    return o
R = lev(sys.argv[1])
for d in sys.argv[2:]:
    L = lev(d); k = [x for x in L if x in R]; q = np.array([L[x] - R[x] for x in k]); q -= np.median(q); print(os.path.basename(d), len(k), 'vowels; 10 dB or more too weak: %.1f %%' % (100 * np.mean(q < -10)), 'SD of the difference %.1f dB' % q.std())
