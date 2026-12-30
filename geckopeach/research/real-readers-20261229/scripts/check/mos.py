"""UTMOS22 of our forms and of readers, middle value.   python3 mos.py <out.json> <name>=<pattern> ..."""
import glob, json, os, sys, numpy as np, soundfile as sf; from math import gcd; from scipy.signal import resample_poly
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../../../'); from harness import mos; M = mos.get('utmos22'); R = {}
for a in sys.argv[2:]:
    n, p = a.split('=', 1); v = []
    for f in sorted(glob.glob(p))[:40]: x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = gcd(fs, 16000); v.append(float(M.score(resample_poly(x, 16000 // g, fs // g))))
    R[n] = [round(float(np.mean(v)), 3), round(float(np.std(v) / len(v) ** .5), 3), len(v)]; print(n, R[n], flush=True); json.dump(R, open(sys.argv[1], 'w'))
