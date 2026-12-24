"""Size or phase? In voiced speech each pitch-synchronous frame (Hann over two periods, centre at the instant) gets the magnitude of one sound and the phase of the other.   python3 phaseswap.py <folder of our V, recorded times>
Unvoiced parts stay those of the base. Four parts of ear x 100, paired."""
from irrswap import *
def frames(x, y, d, mag, ph, lo=0, hi=9000, both=False):
    """base x; voiced frames: |.| from x or y ('x', 'y'), phase from x or y or 'min' (minimum phase of the smooth spectrum), between lo and hi Hz (else base)"""
    g, v = d['gci'], d['vo'] > 0; o = np.zeros(len(x) + 2048); w0 = np.zeros(len(x) + 2048); F = np.fft.rfftfreq(1024, 1 / 16000)
    for k in range(1, len(g) - 1):
        if not (v[k - 1] and v[k] and v[k + 1]): continue
        a, b = int(np.ceil(g[k - 1] * 16000)), int(np.floor(g[k + 1] * 16000)); c = int(round(g[k] * 16000)); t = np.arange(a, b + 1) / 16000 - g[k]
        if b - a > 1000 or b + 1 >= len(x): continue
        w = np.where(t < 0, .5 + .5 * np.cos(np.pi * t / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * t / (g[k + 1] - g[k]))); f = lambda s: np.fft.rfft(np.roll(np.pad(s[a:b + 1] * w, (0, 1024 - (b + 1 - a))), a - c)); X, Y = f(x), f(y); S = dict(x=X, y=Y); m = np.abs(S[mag])
        if ph == 'min': L = np.log(m + 1e-7); cep = np.fft.irfft(L); h = np.zeros(1024); h[0] = 1; h[1:512] = 2; h[512] = 1; p = np.fft.rfft(cep * h).imag
        else: p = np.angle(S[ph])
        Z = m * np.exp(1j * p); Z = np.where((F >= lo) & (F < hi), Z, X); z = np.roll(np.fft.irfft(Z), 512); s = c - 512
        i0, i1 = max(0, s), min(len(o), s + 1024); o[i0:i1] += z[i0 - s:i1 - s]; w0[a:b + 1] += w
    w0 = np.clip(w0[:len(x)], 0, 1); return x * (1 - w0) + o[:len(x)]
if __name__ == '__main__':
    O.clear()
    for f in sorted(glob.glob(sys.argv[1] + '/*.wav'))[:12]:
        i = os.path.basename(f)[:-4]; d = D[i]; x = d['x'].astype(float); y = sf.read(f)[0]; n = min(len(x), len(y)); x, y = x[:n], y[:n]; a = np.convolve(x ** 2, np.ones(400), 'same'); m = a > a.max() * .003; y = y * np.sqrt((x[m] ** 2).sum() / (y[m] ** 2).sum()); fr = lambda *q, **k: frames(x, y, d, *q, **k); fo = lambda *q, **k: frames(y, x, d, *q, **k)
        for k, z in {'recording': x, 'recording, cut and added again': fr('x', 'x'), 'recording, OUR phase': fr('x', 'y'), 'recording, minimum phase': fr('x', 'min'), 'recording, OUR magnitude': fr('y', 'x'), 'recording, all voiced frames ours': fr('y', 'y'), 'ours': y, 'ours, phase of the recording': fo('x', 'y'), 'ours, magnitude of the recording': fo('y', 'x'), 'ours, all voiced frames of the recording': fo('y', 'y'), 'ours, minimum phase': fo('x', 'min')}.items(): O.setdefault(k, []).append(sc(z))
    show()
