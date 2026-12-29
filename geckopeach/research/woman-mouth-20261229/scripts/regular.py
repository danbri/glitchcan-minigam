"""How regular is the voice? Praat: harmonics to noise (dB, middle of the frames with voice) and the mean change from period to period (jitter, %).   python3 regular.py <folder with one folder of wav files for each voice> <voices ...>"""
import glob, sys, numpy as np, parselmouth as pm
from parselmouth.praat import call
for n in sys.argv[2:]:
    H, J = [], []
    for f in sorted(glob.glob(f'{sys.argv[1]}/{n}/*.wav')):
        s = pm.Sound(f).resample(16000); h = s.to_harmonicity_cc(.01, 100., .1, 1.).values.ravel(); H.append(h[h > -100]); p = call(s, 'To PointProcess (periodic, cc)', 100, 400); J.append(100 * call(p, 'Get jitter (local)', 0, 0, .0001, .02, 1.3))
    print('%-10s harmonics to noise %.1f dB, change of the period %.2f %%' % (n, np.median(np.concatenate(H)), np.mean(J)), flush=True)
