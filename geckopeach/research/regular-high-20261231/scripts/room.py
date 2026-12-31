"""How much less regular do a small room and the noise of a recording make our voice?   python3 room.py <m|w> <glob of our sounds>
room: a direct sound and a tail of noise that falls by 60 dB in RT s, `d` dB under the direct sound in all (early part from 3 ms on). noise: pink noise, `d` dB under the voice at 1 to 2.5 kHz."""
import glob, sys, numpy as np, soundfile as sf, depth; from multiprocessing import Pool; from scipy.signal import fftconvolve, butter, sosfiltfilt
sex, g = sys.argv[1:]; F = sorted(glob.glob(g)); X = [sf.read(f)[0] for f in F]; pool = Pool(2); r = np.random.default_rng(1)
def show(n, Y): R = depth.many(Y, sex == 'm', pool); q = R[:, depth.COL.index('loud')] > -10; print('%-34s' % n, *('%5.1f' % v for v in np.median(depth.D(R)[q], 0)[:3]), flush=True)
def room(rt, d): n = int(rt * 16000); h = r.normal(size=n) * 10 ** (-3 * np.arange(n) / n); h[:48] = 0; h *= 10 ** (-d / 20) / np.sqrt((h ** 2).sum()); h[0] = 1; return h
def pink(n): z = np.fft.rfft(r.normal(size=n)); return np.fft.irfft(z / np.sqrt(np.maximum(1, np.arange(len(z)))), n)
B = butter(4, [1000, 2500], 'band', fs=16000, output='sos'); show('our voice', X)
for rt, d in ((.2, 15), (.2, 10), (.3, 10), (.3, 5)): h = room(rt, d); show(f'room {rt} s, tail {d} dB down', [fftconvolve(x, h)[:len(x)] for x in X])
for d in (40, 30, 25, 20):
    Y = []
    for x in X: v = pink(len(x)); e = sosfiltfilt(B, x) ** 2; Y.append(x + v * np.sqrt(e[e > e.max() * .01].mean() / np.mean(sosfiltfilt(B, v) ** 2)) * 10 ** (-d / 20))
    show(f'noise {d} dB under the voice', Y)
