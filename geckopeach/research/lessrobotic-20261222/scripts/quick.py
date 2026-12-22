"""Fast source and pitch measures for tuning (Praat, whole sentences, voiced frames; not the men study's vowel-only values).  python3 -I quick.py <root> <name> ..."""
import glob, sys
import numpy as np, parselmouth, soundfile as sf
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt, resample_poly
for n in sys.argv[2:]:
    R = []
    for f in sorted(glob.glob(f'{sys.argv[1]}/{n}/*.wav')):
        x, fs = sf.read(f); x = resample_poly(x, 1, 3) if fs == 48000 else x; s = parselmouth.Sound(x, 16000)
        pit = s.to_pitch_cc(0.005, 60, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, 300); pp = call([s, pit], 'To PointProcess (cc)')
        hb = parselmouth.Sound(sosfiltfilt(butter(4, [2000, 5000], 'bandpass', fs=16000, output='sos'), x), 16000).to_harmonicity_cc(0.01, 60, 0.1, 1.0).values[0]
        st = np.log2(pit.selected_array['frequency'][pit.selected_array['frequency'] > 0]) * 12; k = len(st) // 3
        R.append([100 * call(pp, 'Get jitter (local)', 0, 0, .0033, .0167, 1.3), 100 * call([s, pp], 'Get shimmer (local)', 0, 0, .0033, .0167, 1.3, 1.6), np.median(hb[hb > -100]), np.median(st[:k]) - np.median(st[-k:]), np.percentile(st, 95) - np.percentile(st, 5)])
    print(n, 'jitter %.2f shimmer %.2f hnrhf %.1f fall %.2f range %.1f' % tuple(np.median(R, 0)), flush=True)
