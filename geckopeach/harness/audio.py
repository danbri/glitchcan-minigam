"""Audio I/O for the harness: everything is float32 mono at 16 kHz (FS).
load16k(path) reads WAV (scipy) or any format soundfile reads, mixes to mono, resamples (polyphase).
save16k(path, x) writes 16-bit PCM WAV."""
from math import gcd
import numpy as np

FS = 16000

def to16k(x, fs):
    x = np.asarray(x, np.float32)
    if x.ndim > 1: x = x.mean(axis=1)
    if fs == FS: return x.astype(np.float32)
    from scipy.signal import resample_poly
    g = gcd(FS, int(fs))
    return resample_poly(x, FS // g, int(fs) // g).astype(np.float32)

def load16k(path):
    if str(path).lower().endswith('.wav'):
        from scipy.io import wavfile
        fs, x = wavfile.read(path)
        scale = {np.dtype('int16'): 32768.0, np.dtype('int32'): 2147483648.0, np.dtype('uint8'): 128.0}.get(x.dtype, 1.0)
        x = x.astype(np.float32)
        if scale == 128.0: x -= 128.0
        return to16k(x / scale, fs)
    import soundfile as sf
    x, fs = sf.read(path, dtype='float32', always_2d=False)
    return to16k(x, fs)

def save16k(path, x):
    from scipy.io import wavfile
    wavfile.write(path, FS, (np.clip(x, -1, 1) * 32767).astype(np.int16))
