"""Controls of place and colour, 16 kHz.   python3 control.py <folder with forms>
sharpcol: `sharp`, each sentence through one still filter that gives it the mean spectrum of `both` (steps of 1/6 octave, 80 Hz to 7.5 kHz, linear phase). sharpmove, bothmove: each noise with a shift of 0 to 45 ms, drawn by lot, other for each form and sentence.
wstill: `wboth` through ONE filter for all texts, the five points of `womanclear`. wstops-c: `wstops` with the same filter (is the gain only for the corrected woman?). Prints the start of the speech of each form against the first one, ms."""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import fftconvolve, firwin2
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../natural-20261222/ear/scripts'); from norm import frames_db
d = sys.argv[1]; r = np.random.default_rng(5); FS = 16000; N = sorted(os.listdir(d + '/both'), key=int)
def put(n, s, i, x): os.makedirs(f'{d}/{n}/{s}', exist_ok=True); sf.write(f'{d}/{n}/{s}/{i}.wav', x, FS, subtype='PCM_16')
B = 80 * 2 ** (np.arange(0, 6.56, 1 / 6)); mid = np.sqrt(B[1:] * B[:-1])
def bands(X): P = np.mean([np.abs(np.fft.rfft(x, 1 << 17)) ** 2 for x in X], 0); f = np.fft.rfftfreq(1 << 17, 1 / FS); return 10 * np.log10([P[(f >= a) & (f < b)].sum() for a, b in zip(B, B[1:])])
def fir(hz, dB): f = np.r_[0, hz, 8000]; g = 10 ** (np.r_[dB[0], dB, dB[-1]] / 20); return firwin2(801, f, g, fs=FS)
still = fir(np.array([3150, 3600, 4000, 4450, 4700.]), np.array([0, 2, 4.5, 3, 0.])); I = sorted(os.path.basename(f)[:-4] for f in glob.glob(f'{d}/both/{N[0]}/*.wav')); rd = lambda n, s, i: sf.read(f'{d}/{n}/{s}/{i}.wav')[0]
for i in I:
    X, Y = [rd('sharp', s, i) for s in N], [rd('both', s, i) for s in N]; h = fir(mid, bands(Y) - bands(X))
    for s, x, y in zip(N, X, Y): put('sharpcol', s, i, fftconvolve(x, h, 'same')); put('sharpmove', s, i, np.r_[np.zeros(r.integers(0, 720)), x]); put('bothmove', s, i, np.r_[np.zeros(r.integers(0, 720)), y]); put('wstill', s, i, fftconvolve(rd('wboth', s, i), still, 'same')); put('wstops-c', s, i, fftconvolve(rd('wstops', s, i), still, 'same'))
def start(x): e = frames_db(x, 16); e = np.convolve(e, np.ones(5) / 5, 'same'); return np.flatnonzero(e > e.max() - 35)[0]
def lag(x, y): a, b = (np.maximum(frames_db(z, 16), -70) for z in (x, y)); n = min(len(a), len(b)); a, b = a[:n] - a[:n].mean(), b[:n] - b[:n].mean(); c = [np.sum(a[60:n - 60] * b[60 + k:n - 60 + k]) for k in range(-50, 51)]; return int(np.argmax(c)) - 50
for A, F in (('sharp', ('both', 'sharpcol')), ('wstops', ('wboth', 'wclear', 'wstill'))):
    for n in F: v = [lag(rd(A, N[0], i), rd(n, N[0], i)) for i in I]; q = [start(rd(n, N[0], i)) - start(rd(A, N[0], i)) for i in I]; print(n, 'against', A, ': later by', np.median(v), 'ms (middle), from', min(v), 'to', max(v), '| first sound later by', np.median(q), 'from', min(q), 'to', max(q))
