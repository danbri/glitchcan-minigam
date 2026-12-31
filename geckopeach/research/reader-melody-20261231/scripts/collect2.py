"""Pitch and level of a recording, for collect.py and arctic.py."""
import numpy as np, parselmouth
from scipy.signal import butter, sosfiltfilt
def pitch(x, fs):
    """semitones over 100 Hz, nan = no voice; the second run looks only near the middle pitch of the first"""
    s = parselmouth.Sound(x, fs); f = s.to_pitch_ac(.01, 60, very_accurate=False, octave_jump_cost=.5, voicing_threshold=.45, pitch_ceiling=500).selected_array['frequency']; v = f[f > 0]
    if len(v) < 20: return None
    q1, q3 = np.percentile(v, [25, 75]); p = s.to_pitch_ac(.01, max(50, .7 * q1), very_accurate=False, octave_jump_cost=.8, voiced_unvoiced_cost=.2, pitch_ceiling=min(700, 2.2 * q3)); f = p.selected_array['frequency']
    return p.xs()[0], np.where(f > 0, 12 * np.log2(np.maximum(f, 1) / 100), np.nan).astype(np.float16)
def level(x, sr, t0, n):
    """dB each 10 ms, 30 ms Hann window, 60 to 4000 Hz"""
    x = sosfiltfilt(butter(2, [60, 4000], 'bandpass', fs=sr, output='sos'), x); w = np.hanning(int(.03 * sr)); e = np.convolve(x ** 2, w / w.sum(), 'same'); i = np.clip(((t0 + .01 * np.arange(n)) * sr).astype(int), 0, len(x) - 1); return np.maximum(-120, 10 * np.log10(e[i] + 1e-12)).round().astype(np.int8)
