"""The examples as they go to the loudspeaker (user.mjs): loudness (BS.1770, frames within 20 dB), end over the middle (Praat); of the last sentence.   python3 tape.py <folder>"""
import sys, numpy as np, soundfile as sf; from ours import loud; from sound import ends; from scipy.signal import resample_poly
N = ['Ready?', 'Water?', 'Yes?', 'On foot?', '... Honestly?', 'statement']; R = {}
for p in ('womanask2', 'womanask', 'manask2'):
    for i in range(6):
        x, fs = sf.read(f'{sys.argv[1]}/{p}-{i}.wav'); on = np.flatnonzero(abs(x) > .01)
        if i == 4: k = on[np.diff(on).argmax() + 1]; x = x[k - 480:]
        else: x = x[max(0, on[0] - 480):]
        x = x[:np.flatnonzero(abs(x) > .003)[-1] + 2400]; R[p, i] = (loud(x, fs), abs(x).max(), *(ends(resample_poly(x, 1, 3), 16000, p[0] == 'w') or (np.nan, np.nan)))
for i in range(6): print(f'{N[i]:15s}', ' | '.join('%s: %.1f LUFS, peak %.2f, up %.1f, end %.1f' % (p, *R[p, i]) for p in ('womanask2', 'womanask', 'manask2')), '| new less live %+.1f dB, end %+.1f' % (R['womanask2', i][0] - R['womanask', i][0], R['womanask2', i][3] - R['womanask', i][3]))
