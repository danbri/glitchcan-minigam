"""Degradation conditions for intelligibility scoring (whisper-score.py), so tuning against the
automatic listener stays robust: a voice that only wins in clean, full-band audio is not intelligible.
All functions take and return float32 mono audio at 16 kHz. Deterministic (fixed seeds).
  clean    unchanged
  phone    telephone band: 4th-order Butterworth band-pass 300-3400 Hz (zero phase)
  lp4k     8th-order Butterworth low-pass at 4 kHz (zero phase)
  pink10   pink (1/f) noise at 10 dB SNR (signal power measured over samples above -40 dB of peak)
  babble10 6-talker babble at 10 dB SNR; needs real speech: set GECKO_BABBLE_DIR to a folder of WAVs
           (the 2026-12-15 runs used LibriSpeech dev-clean utterances 11-73 of hf-internal-testing/
           librispeech_asr_dummy, CC BY 4.0; utterances 1-10 are the real-speech test sample)
Use: python3 -I geckopeach/tools/degrade.py <in.wav> <condition> <out.wav>   (writes 16 kHz)
Method: the geckopeach skill, "Checks"."""
import glob, os, sys
import numpy as np
from scipy.signal import butter, sosfiltfilt

FS = 16000
CONDITIONS = ['clean', 'phone', 'lp4k', 'pink10', 'babble10']

def _power(x):
    a = np.abs(x)
    act = x[a > a.max() * 0.01] if a.max() > 0 else x   # -40 dB of peak: ignore the silence padding
    return float(np.mean(act ** 2)) + 1e-12

def _mix(x, n, snr_db):
    n = n[:len(x)]
    g = np.sqrt(_power(x) / (np.mean(n ** 2) + 1e-12) / 10 ** (snr_db / 10))
    y = x + g * n
    return (y / max(1.0, np.abs(y).max())).astype(np.float32)

def pink(n, seed=1):
    rng = np.random.default_rng(seed)
    f = np.fft.rfft(rng.standard_normal(n))
    k = np.arange(len(f)); k[0] = 1
    return np.fft.irfft(f / np.sqrt(k), n).astype(np.float32)

_babble = None
def babble(n, talkers=6, seed=2):
    global _babble
    if _babble is None:
        from scipy.io import wavfile
        d = os.environ.get('GECKO_BABBLE_DIR')
        if not d: raise SystemExit('babble10 needs GECKO_BABBLE_DIR (a folder of speech WAVs)')
        clips = []
        for p in sorted(glob.glob(os.path.join(d, '*.wav'))):
            fs, x = wavfile.read(p)
            x = x.astype(np.float32) / (32768.0 if x.dtype == np.int16 else 1.0)
            if fs != FS:
                from scipy.signal import resample_poly
                from math import gcd
                g = gcd(FS, fs); x = resample_poly(x, FS // g, fs // g)
            clips.append(x / (np.sqrt(np.mean(x ** 2)) + 1e-9))
        _babble = np.concatenate(clips).astype(np.float32)
    rng = np.random.default_rng(seed)
    out = np.zeros(n, np.float32)
    for _ in range(talkers):
        s = rng.integers(0, len(_babble) - n)
        out += _babble[s:s + n]
    return out

def apply(x, cond):
    if cond == 'clean': return x
    if cond == 'phone': return sosfiltfilt(butter(4, [300, 3400], 'bandpass', fs=FS, output='sos'), x).astype(np.float32)
    if cond == 'lp4k': return sosfiltfilt(butter(8, 4000, 'lowpass', fs=FS, output='sos'), x).astype(np.float32)
    if cond == 'pink10': return _mix(x, pink(len(x)), 10)
    if cond == 'babble10': return _mix(x, babble(len(x)), 10)
    raise ValueError('unknown condition ' + cond)

if __name__ == '__main__':
    from scipy.io import wavfile
    sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
    import importlib
    ws = importlib.import_module('whisper-score')
    y = apply(ws.load16k(sys.argv[1]), sys.argv[2])
    wavfile.write(sys.argv[3], FS, (np.clip(y, -1, 1) * 32767).astype(np.int16))
