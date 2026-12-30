"""Is the voice too regular? Middle values over the sentences of a person: peak of the cepstrum (CPPS), change of the period (jitter), of the loudness (shimmer), harmonics to noise. All sounds to 16 kHz, 75 Hz high-pass.   python3 voice.py <out.json> <name>=<pattern of files> ..."""
import glob, json, sys, numpy as np, parselmouth, soundfile as sf; from scipy.signal import butter, sosfiltfilt, resample_poly; from math import gcd; C = parselmouth.praat.call
def one(f):
    x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = gcd(fs, 16000); x = resample_poly(x, 16000 // g, fs // g); x = sosfiltfilt(butter(4, 75, 'hp', fs=16000, output='sos'), x); s = parselmouth.Sound(x, 16000)
    p = C(s, 'To PointProcess (periodic, cc)', 70, 420); h = s.to_harmonicity_cc(.01, 70).values; return C(C(s, 'To PowerCepstrogram', 60, .005, 5000, 50), 'Get CPPS', 'yes', .02, .0005, 60, 330, .05, 'Parabolic', .001, 0, 'Exponential decay', 'Robust'), 100 * C(p, 'Get jitter (local)', 0, 0, .0001, .02, 1.3), 100 * C([s, p], 'Get shimmer (local)', 0, 0, .0001, .02, 1.3, 1.6), float(np.median(h[h > -100])), C(s.to_pitch_ac(pitch_floor=60, pitch_ceiling=420), 'Get quantile', 0, 0, .5, 'Hertz')
if __name__ == '__main__':
    J = {}
    for a in sys.argv[2:]:
        n, p = a.split('=', 1); v = np.array([one(f) for f in sorted(glob.glob(p))[:24]]); J[n] = np.nanmedian(v, 0).round(2).tolist(); print('%-16s %3d  CPPS %5.1f  jitter %4.2f %%  shimmer %4.1f %%  harmonics to noise %4.1f dB  pitch %3.0f Hz' % (n, len(v), *J[n]), flush=True)
    json.dump(J, open(sys.argv[1], 'w'))
