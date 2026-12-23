"""onset.py <dir>...: how fast the voice starts and stops. Level at 90 to 600 Hz; time from the planned start of the vowel to 6 dB under its maximum, ms; by the sound before. Also the level in
voiced and in voiceless closures against the vowel (dB)."""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
VOW = set('IY IH EY EH AE AH ER AA AO OW UW UH AY AW OY'.split()); CL = {'voiceless stop': 'P T K CH'.split(), 'voiceless fricative': 'F TH S SH HH'.split(), 'voiced stop': 'B D G JH'.split(), 'sonorant': 'M N NG L R W Y'.split()}
for d in sys.argv[1:]:
    A = {k: [] for k in CL}; C = {'voiced stop': [], 'voiceless stop': []}; P = json.load(open(d + '/planned.json'))
    for i, S in P.items():
        x, fs = sf.read(f'{d}/{i}.wav'); x = sosfiltfilt(butter(4, [90, 600], 'bandpass', fs=fs, output='sos'), x) ** 2; h = int(.004 * fs); w = int(.008 * fs); c = np.r_[0, np.cumsum(x)]; L = lambda t: 10 * np.log10((c[min(len(x), int(t * fs) + w)] - c[max(0, int(t * fs) - w)]) / (2 * w) + 1e-12)
        name = lambda s: ''.join(q for q in s['p'] if not q.isdigit())
        for a, b in zip(S[:-1], S[1:]):
            if name(b) not in VOW: continue
            for k, v in CL.items():
                if name(a) in v:
                    T = np.arange(b['t0'] - .06, b['t1'], .004); l = np.array([L(t) for t in T]); m = np.percentile(l[T > b['t0']], 90); A[k].append(1000 * (T[np.argmax(l > m - 6)] - b['t0']))
                    if k in C: C[k].append(min(L(t) for t in np.arange(a['t0'], a['t1'], .004)) - m)
    print(d.split('/')[-1], {k: f'{np.median(v):.0f} ({np.percentile(v, 90):.0f}) n{len(v)}' for k, v in A.items()}, {k: round(float(np.median(v)), 1) for k, v in C.items()})
