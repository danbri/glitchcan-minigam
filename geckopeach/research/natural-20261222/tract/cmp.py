"""Any renders of the ten sentences against the copy: 48 kHz wav -> 16 kHz wav in <out>/<name>/, and the band distance (other noise samples: about 2 dB is the floor).  python3 cmp.py <copy dir> <out dir> name=dir ..."""
import glob, os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts'); import measure as D
for a in sys.argv[3:]:
    n, d = a.split('='); os.makedirs(f'{sys.argv[2]}/{n}', exist_ok=True); R = []
    for f in sorted(glob.glob(d + '/*.wav')):
        z, fs = sf.read(f); z = resample_poly(z, 1, fs // 16000) if fs != 16000 else z; y, _ = sf.read(f'{sys.argv[1]}/{os.path.basename(f)}'); z = z[:len(y)]; z = np.pad(z, (0, len(y) - len(z))); sf.write(f'{sys.argv[2]}/{n}/{os.path.basename(f)}', np.clip(z, -1, 1), 16000, subtype='FLOAT')
        X, Z = D.lm(y), D.lm(z); fl = X.max() - 60; X, Z = np.maximum(X, fl), np.maximum(Z, fl); v = X.max(1) > X.max() - 40; e = (Z - X)[v]; R.append([np.sqrt((e ** 2).mean(1)).mean()] + [e[:, (D.mid >= a) & (D.mid < b)].mean() for a, b in D.GR.values()])
    print(n, 'n=%d' % len(R), 'RMS %.2f dB; bias by band' % np.mean(R, 0)[0], np.round(np.mean(R, 0)[1:], 2))
