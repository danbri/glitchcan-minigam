"""G2: bad voices from the recordings of T20, made without the tools of the gate agent.  python3 badvoices.py <dir with wav> <ids> <out dir>"""
import sys, os, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly, stft, istft
src, ids, out = sys.argv[1:4]; FS = 16000
def psola(x, fn):
    s = parselmouth.Sound(x, FS); m = call(s, 'To Manipulation', .01, 60, 300); p = call(m, 'Extract pitch tier'); n = call(p, 'Get number of points')
    T = [(call(p, 'Get time from index', k + 1), call(p, 'Get value at index', k + 1)) for k in range(n)]; md = np.median([q[1] for q in T]); call(p, 'Remove points between', 0, s.duration)
    for t, f in T: call(p, 'Add point', t, float(fn(f, md)))
    call([p, m], 'Replace pitch tier'); return call(m, 'Get resynthesis (overlap-add)').values[0]
def ring(x, f): return x * np.sin(2 * np.pi * f * np.arange(len(x)) / FS)
def comb(x): y = x.copy(); y[80:] += .9 * x[:-80]; return y          # 5 ms: 200 Hz teeth, a metal pipe
def robot(x, P=160):  # each 10 ms: the spectrum of a frame with zero phase = one fixed period of 100 Hz, also in unvoiced sounds
    w = np.hanning(320); y = np.zeros(len(x) + 640)
    for k in range(0, len(x) - 320, P): y[k:k + 320] += np.fft.fftshift(np.fft.irfft(np.abs(np.fft.rfft(x[k:k + 320] * w)))) * w
    return y[:len(x)]
def horn(x): # formants 20 % lower, pitch and time kept
    s = parselmouth.Sound(x, FS); return call(s, 'Change gender', 60, 300, .8, 0, 1, 1).values[0]
def rev(x):  # five equal parts in reverse order (parts are not turned round)
    n = len(x) // 5; return np.concatenate([x[k * n:(k + 1) * n] for k in range(4, -1, -1)])
V = dict(ring15=lambda x: ring(x, 15), ring50=lambda x: ring(x, 50), ring80=lambda x: ring(x, 80), flatps=lambda x: psola(x, lambda f, m: m), halfps=lambda x: psola(x, lambda f, m: m * (f / m) ** .5), sameps=lambda x: psola(x, lambda f, m: f), comb=comb, robot=robot, horn=horn, clip=lambda x: np.clip(x / abs(x).max(), -.08, .08), parts=rev)
for i in open(ids).read().split():
    x, fs = sf.read(f'{src}/{i}.wav')
    for n, f in V.items(): y = f(x); os.makedirs(f'{out}/{n}', exist_ok=True); sf.write(f'{out}/{n}/{i}.wav', y / max(1, abs(y).max() / .95), FS)
