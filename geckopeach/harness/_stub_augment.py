"""Stand-in for harness/augment.py until it lands. Chains of steps joined by '+', applied left to right, 16 kHz:
clean; phone (300-3400 Hz); lp4k; pink:SNR, white:SNR (dB); reverb:T60 (s, exponential-decay noise impulse
response); stretch:F (duration x F, by resampling, so the pitch moves too: crude); pitch:+S (semitones, by
resampling, so the duration moves too: crude)."""
import re
import numpy as np
from scipy.signal import butter, sosfiltfilt, fftconvolve, resample_poly
from fractions import Fraction

FS = 16000
_SOS = {'phone': butter(4, [300, 3400], btype='bandpass', fs=FS, output='sos'),
        'lp4k': butter(8, 4000, btype='lowpass', fs=FS, output='sos')}


def _power(x):
    a = np.abs(x)
    act = x[a > a.max() * 0.01] if a.max() > 0 else x
    return float(np.mean(act ** 2)) + 1e-12


def _noise(x, kind, snr, rng):
    n = rng.standard_normal(len(x))
    if kind == 'pink':
        f = np.fft.rfft(n); k = np.arange(len(f)); k[0] = 1
        n = np.fft.irfft(f / np.sqrt(k), len(x))
    return x + n * np.sqrt(_power(x) / (np.mean(n ** 2) + 1e-12) / 10 ** (snr / 10))


def _resample(x, ratio):
    fr = Fraction(ratio).limit_denominator(100)
    return resample_poly(x, fr.numerator, fr.denominator)


def step(x, s, rng):
    op, _, arg = s.partition(':')
    if op == 'clean':
        return x
    if op in _SOS:
        return sosfiltfilt(_SOS[op], x)
    if op in ('pink', 'white'):
        return _noise(x, op, float(arg), rng)
    if op == 'reverb':
        t60 = float(arg); n = int(FS * t60)
        ir = rng.standard_normal(n) * np.exp(-6.9 * np.arange(n) / n); ir[0] = 1.0 / 0.3
        y = fftconvolve(x, ir * 0.3)[:len(x) + n]
        return y * np.sqrt(_power(x) / _power(y))
    if op == 'stretch':
        return _resample(x, float(arg))
    if op == 'pitch':
        return _resample(x, 2 ** (-float(arg) / 12))
    raise ValueError(f'unknown augment step {s!r}')


def apply(chain, audio16k, rng):
    x = np.asarray(audio16k, np.float64)
    for s in re.split(r'\+(?=[a-z])', chain):  # 'pitch:+0.5': a '+' before a digit is a sign
        x = step(x, s.strip(), rng)
    m = np.abs(x).max()
    return (x / m * 0.9 if m > 1 else x).astype(np.float32)
