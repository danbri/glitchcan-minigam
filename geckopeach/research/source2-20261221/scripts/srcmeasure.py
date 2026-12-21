# Voice-source measures of a set of recordings or renders (Praat through parselmouth, numpy):
#   jitter local (%), shimmer local (%), HNR (dB, cc), HNR of the 2-5 kHz band, H1-H2 and H1-A3 (dB, uncorrected),
#   pitch-synchrony of the 2.5-6 kHz envelope (envelope autocorrelation at one period: pulsed noise = high),
#   and the slope of H1-H2 against frame level (dB per dB) and against position in the utterance.
#   python3 -I srcmeasure.py <label> <f0min> <f0max> file...   -> one JSON line on stdout
# Record: docs/geckopeach-source2-20261221.md.
import sys, json, numpy as np, parselmouth
from parselmouth.praat import call
from scipy.signal import butter, sosfiltfilt, hilbert, resample_poly
label, fmin, fmax = sys.argv[1], float(sys.argv[2]), float(sys.argv[3])
files = sys.argv[4:]
R = {k: [] for k in ['jit', 'shim', 'hnr', 'hnrhf', 'h1h2', 'h1a3', 'sync', 'slope_lev', 'slope_pos', 'f0sd_st', 'h1h2_first', 'h1h2_last']}
for f in files:
    snd = parselmouth.Sound(f)
    if snd.sampling_frequency != 16000: snd = snd.resample(16000)
    x = snd.values[0]; fs = 16000
    pitch = snd.to_pitch_cc(0.01, fmin, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, fmax)
    pp = call([snd, pitch], 'To PointProcess (cc)')
    R['jit'].append(100 * call(pp, 'Get jitter (local)', 0, 0, 1 / fmax, 1 / fmin, 1.3))
    R['shim'].append(100 * call([snd, pp], 'Get shimmer (local)', 0, 0, 1 / fmax, 1 / fmin, 1.3, 1.6))
    h = snd.to_harmonicity_cc(0.01, fmin, 0.1, 1.0)
    hv = h.values[0]; R['hnr'].append(float(np.mean(hv[hv > -100])))
    sos = butter(4, [2000, 5000], 'bandpass', fs=fs, output='sos')
    hb = parselmouth.Sound(sosfiltfilt(sos, x), fs).to_harmonicity_cc(0.01, fmin, 0.1, 1.0).values[0]
    R['hnrhf'].append(float(np.mean(hb[hb > -100])))
    # envelope of 2.5-6 kHz
    sos2 = butter(4, [2500, 6000], 'bandpass', fs=fs, output='sos')
    env = np.abs(hilbert(sosfiltfilt(sos2, x)))
    fmt = snd.to_formant_burg(0.01, 5, 5500 if fmin > 90 else 5000, 0.025, 50)
    inten = snd.to_intensity(fmin, 0.01)
    f0s = pitch.selected_array['frequency']; ts = pitch.xs()
    voiced = [(t, f0) for t, f0 in zip(ts, f0s) if f0 > 0]
    if not voiced: continue
    lv = np.array([inten.get_value(t) or 0 for t, _ in voiced])
    thr = np.median(lv)
    rows = []
    T = ts[-1] if len(ts) else 1
    vt = [t for t, _ in voiced]; t0, t1 = min(vt), max(vt)
    for (t, f0), L in zip(voiced, lv):
        if L < thr: continue
        n = int(0.04 * fs); c = int(t * fs)
        if c - n // 2 < 0 or c + n // 2 > len(x): continue
        seg = x[c - n // 2:c + n // 2] * np.hanning(n)
        N = 8192; S = 20 * np.log10(np.abs(np.fft.rfft(seg, N)) + 1e-9); fr = np.arange(len(S)) * fs / N
        def pk(fc, w): m = (fr > fc - w) & (fr < fc + w); return S[m].max()
        F3 = fmt.get_value_at_time(3, t)
        if not F3 or F3 != F3: continue
        h1, h2, a3 = pk(f0, 0.15 * f0), pk(2 * f0, 0.15 * f0), pk(F3, 150)
        lag = int(round(fs / f0)); e = env[c - n // 2:c + n // 2]; e = e - e.mean()
        sy = float(np.dot(e[:-lag], e[lag:]) / (np.sqrt(np.dot(e[:-lag], e[:-lag]) * np.dot(e[lag:], e[lag:])) + 1e-12))
        rows.append((h1 - h2, h1 - a3, sy, L, (t - t0) / max(1e-3, t1 - t0)))
    if len(rows) < 10: continue
    a = np.array(rows)
    R['h1h2'].append(float(np.median(a[:, 0]))); R['h1a3'].append(float(np.median(a[:, 1]))); R['sync'].append(float(np.median(a[:, 2])))
    R['slope_lev'].append(float(np.polyfit(a[:, 3], a[:, 0], 1)[0]))
    R['slope_pos'].append(float(np.polyfit(a[:, 4], a[:, 0], 1)[0]))
    R['h1h2_first'].append(float(np.median(a[a[:, 4] < 0.25, 0])) if (a[:, 4] < 0.25).sum() > 3 else np.nan)
    R['h1h2_last'].append(float(np.median(a[a[:, 4] > 0.75, 0])) if (a[:, 4] > 0.75).sum() > 3 else np.nan)
    st = 12 * np.log2(np.array([f for _, f in voiced]))
    # f0 micro-variation: SD of the residual after a 0.2 s moving median (semitones), frames in voiced runs
    from scipy.ndimage import median_filter
    R['f0sd_st'].append(float(np.std(st - median_filter(st, 21))))
out = {'label': label, 'n': len(files)}
for k, v in R.items():
    v = np.array(v, float); v = v[np.isfinite(v)]
    out[k] = [round(float(np.median(v)), 3), round(float(np.percentile(v, 25)), 3), round(float(np.percentile(v, 75)), 3)] if len(v) else None
print(json.dumps(out))
