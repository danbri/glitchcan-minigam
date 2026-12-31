"""The end of a sentence from the sound, my own code: WORLD Harvest. ends(x, fs, woman) -> dict or None"""
import numpy as np, pyworld as pw
from scipy.signal import resample_poly, medfilt
def track(x, fs, woman):
    x = np.asarray(x, float)
    if fs != 16000: x = resample_poly(x, 16000, fs)
    lo, hi = (100, 600) if woman else (55, 380)
    f, t = pw.harvest(x, 16000, f0_floor=lo, f0_ceil=hi, frame_period=5.0); f = pw.stonemask(x, f, t, 16000)
    # a frame counts as voice only with some level: 32 dB under the loud parts
    n = 160; e = np.array([np.sqrt(np.mean(x[max(0, int(a * 16000) - n):int(a * 16000) + n] ** 2) + 1e-12) for a in t]); v = (f > 0) & (e > np.percentile(e, 95) * 10 ** (-32 / 20))
    return t, np.where(v, 12 * np.log2(np.maximum(f, 1) / 100), np.nan)
def ends(x, fs, woman):
    t, y = track(x, fs, woman); k = np.flatnonzero(np.isfinite(y))
    if len(k) < 30: return None
    v = medfilt(y[k], 5); mid = np.median(v); last = np.median(v[-12:]); w = v[-100:]; m = np.array([np.median(w[i:i + 8]) for i in range(max(1, len(w) - 7))]); low = int(np.argmin(m))
    s = v[-40:]; slope = np.polyfit(np.arange(len(s)) * .005, s, 1)[0]
    tk = t[k][-120:]; q = v[-120:]; quick = max([abs(q[i + 10] - q[i]) for i in range(len(q) - 10) if tk[i + 10] - tk[i] < .056] or [0])
    return dict(up=float(last - m.min()), end=float(last - mid), slope=float(slope), low=float((len(w) - low) * .005), quick=float(quick), top=float(np.median(np.sort(v[-60:])[-8:]) - mid), mid=float(mid))
