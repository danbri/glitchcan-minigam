"""One fault at a time in a 16 kHz signal. FAULTS: for real speech (and for ours as cheap changes). World based faults must be read against `world`."""
import subprocess
import numpy as np, pyworld as pw
from scipy.ndimage import convolve1d
from scipy.signal import firwin, fftconvolve, stft, istft
from scipy.optimize import brentq
FS = 16000
_C = {}
def an(x):
    x = np.ascontiguousarray(x, np.float64); k = hash(x.tobytes())
    if k not in _C: _C.clear(); _C[k] = _an(x)
    return tuple(a.copy() for a in _C[k])
def _an(x):
    f, t = pw.harvest(x, FS, 60, 400, 5.0); f = pw.stonemask(x, f, t, FS); return f, pw.cheaptrick(x, f, t, FS), pw.d4c(x, f, t, FS)
def syn(f, sp, ap): return pw.synthesize(np.ascontiguousarray(f), np.ascontiguousarray(sp), np.ascontiguousarray(ap), FS, 5.0)
def smooth(a, ms, axis=0): n = int(ms / 5) | 1; w = np.hanning(n + 2)[1:-1]; return convolve1d(a, w / w.sum(), axis=axis, mode='nearest')
def world(x, r): return syn(*an(x))
def f0flat(x, r): f, s, a = an(x); f[f > 0] = np.median(f[f > 0]); return syn(f, s, a)
def f0smooth(x, r):
    f, s, a = an(x); v = f > 0; g = np.interp(np.arange(len(f)), np.flatnonzero(v), np.log(f[v])); return syn(np.where(v, np.exp(smooth(g, 150)), 0), s, a)
def pulse(x, r): f, s, a = an(x); a[f > 0] = 1e-6; return syn(f, s, a)
def buzz(x, r): f, s, a = an(x); a[f > 0] *= .3; return syn(f, s, a)
def envbroad(x, r):
    f, s, a = an(x); c = np.fft.irfft(np.log(s), axis=1); n = c.shape[1]; w = np.zeros(n); k = 18; w[:k] = 1; w[-k + 1:] = 1; return syn(f, np.exp(np.fft.rfft(c * w, axis=1).real), a)
def envslow(x, r): f, s, a = an(x); return syn(f, np.exp(smooth(np.log(s), 100)), a)
def envsteps(x, r):
    f, s, a = an(x); n = len(f); k = 16; i = np.minimum((np.arange(n) // k) * k + k // 2, n - 1); return syn(f, np.exp(smooth(np.log(s)[i], 10)), a)
def lf_pulse(n, tp=.42, te=.57, ta=.02):
    w = np.pi / tp; e = brentq(lambda e: e * ta - 1 + np.exp(-e * (1 - te)), 1, 1e4); t = np.arange(n) / n
    def E(al):
        o = np.exp(al * t) * np.sin(w * t); o = o / -(np.exp(al * te) * np.sin(w * te)); r = -(np.exp(-e * (t - te)) - np.exp(-e * (1 - te))) / (e * ta); return np.where(t < te, o, r)
    return E(brentq(lambda a: E(a).mean(), -20, 60))
LF = lf_pulse(4096)
def lfsrc(x, r):
    """Our kind of source (LF pulses, regular, no breath noise in voicing) with the real envelope and f0."""
    f, s, a = an(x); v = np.interp(np.arange(len(x)) / 80, np.arange(len(f)), (f > 0) * 1.); g = f > 0
    F = np.exp(np.interp(np.arange(len(x)) / 80, np.flatnonzero(g), np.log(f[g]))); p = np.cumsum(F / FS) % 1; q = np.cumsum(np.repeat(F, 4) / FS / 4) % 1
    e = fftconvolve(LF[(q * 4096).astype(int)], firwin(129, .23), 'same')[::4]; e = e / e.std(); e = e * (v > .5) + r.standard_normal(len(x)) * (v <= .5)
    e = e + 1e-4 * r.standard_normal(len(x)); fe, te = f, np.arange(len(f)) * .005; se = pw.cheaptrick(e, f, te, FS)
    _, _, Z = stft(e, FS, nperseg=400, noverlap=320, nfft=1024); n = min(Z.shape[1], len(f)); H = np.sqrt(s[:n] / se[:n]).T; Z = Z[:, :n] * H; return istft(Z, FS, nperseg=400, noverlap=320, nfft=1024)[1]
def hiss(x, r, db=12):
    f, s, a = an(x); g = smooth((f == 0) * 1., 25); return x * 10 ** (db * np.interp(np.arange(len(x)) / 80, np.arange(len(f)), g) / 20)
def lp3500(x, r): return fftconvolve(x, firwin(301, 3500, fs=FS), 'same')
def lp2000(x, r): return fftconvolve(x, firwin(301, 2000, fs=FS), 'same')
def phone(x, r): return fftconvolve(x, firwin(301, [300, 3400], pass_zero=False, fs=FS), 'same')
def _noise(x, r, snr):
    n = r.standard_normal(len(x)); N = np.fft.rfft(n); f = np.arange(len(N)) + 1; n = np.fft.irfft(N / np.sqrt(f), len(x)); e = np.sort((x[:len(x) // 160 * 160].reshape(-1, 160) ** 2).mean(1)); return x + n / n.std() * np.sqrt(e[len(e) // 2:].mean()) * 10 ** (-snr / 20)
def noise20(x, r): return _noise(x, r, 20)
def noise10(x, r): return _noise(x, r, 10)
def tempo(x, k): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-f', 'f32le', '-ar', '16000', '-ac', '1', '-i', '-', '-af', f'atempo={k}', '-f', 'f32le', '-'], input=np.asarray(x, np.float32).tobytes(), stdout=subprocess.PIPE, check=True).stdout, np.float32).astype(np.float64)
def slow(x, r): return tempo(x, .8)
def fast(x, r): return tempo(x, 1.25)
def room(x, r):
    n = int(.35 * FS); h = r.standard_normal(n) * 10 ** (-3 * np.arange(n) / n); h *= .7 / np.sqrt((h ** 2).sum()); h[0] = 1; return fftconvolve(x, h)[:len(x)]
FAULTS = ['world', 'f0flat', 'f0smooth', 'pulse', 'buzz', 'lfsrc', 'envbroad', 'envslow', 'envsteps', 'hiss', 'phone', 'noise20', 'slow']
CHEATS = ['lp3500', 'lp2000', 'noise20', 'noise10', 'slow', 'fast', 'room', 'world']
