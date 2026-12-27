"""How sharp are the voice pulses in high bands? In vowels: energy in windows of 1 ms, the peak over the median of the 17 ms round it (dB), one value for each 20 ms.
python3 crest.py <folder of wav + info.json> ...      the first folder is the recording. Bands over 8 kHz have no recording (16 kHz). Median, 90 % and the share over 15 dB (the 'click' limit of ../join2chk/faults.py)."""
import sys, json, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); B = ((1500, 2500), (2500, 4000), (4000, 6000), (6000, 7600), (8500, 11000), (11000, 16000)); db = lambda e: 10 * np.log10(np.maximum(e, 1e-14))
def one(p, ph):
    x, fs = sf.read(p); n = fs // 1000; o = []
    for lo, hi in B:
        if hi > fs * .49: o.append(None); continue
        y = sosfiltfilt(butter(4, (lo, hi), 'band', fs=fs, output='sos'), x); a = db((y[:len(y) // n * n].reshape(-1, n) ** 2).mean(1)); v = []
        for z, t0, t1 in ph:
            if z in VOW: v += [a[k:k + 17].max() - np.median(a[k:k + 17]) for k in range(int(t0 * 1e3) + 15, int(t1 * 1e3) - 32, 20) if k + 17 <= len(a)]
        o.append(v)
    return o
print('%-22s' % 'median 90% share>15', ' | '.join('%5.1f-%-4.1f kHz ' % (a / 1e3, b / 1e3) for a, b in B))
for d in sys.argv[1:]:
    I = json.load(open(d + '/info.json')); R = [one(f'{d}/{i}.wav', q['phones']) for i, q in I.items()]; s = []
    for j in range(len(B)): v = np.concatenate([r[j] for r in R]) if R[0][j] is not None else None; s.append('      -        ' if v is None else '%4.1f %4.1f %3.0f%% ' % (np.median(v), np.percentile(v, 90), 100 * (v > 15).mean()))
    print('%-22s' % d[-22:], ' | '.join(s), flush=True)
