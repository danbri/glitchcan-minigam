"""One fault at a time, in steps, in recordings (16 kHz). Each fault has its own step list; the step nearest to 1.0 of `k` is the least damage for pitch, len and level (share that stays).
  python3 damage.py <folder of wav> <out folder> <name,name,...|all> [n sentences]      -> <out>/<name>/<id>.wav"""
import sys, os, glob, zlib, numpy as np, soundfile as sf, parselmouth
from parselmouth.praat import call
from scipy.signal import resample_poly, stft, istft, firwin, fftconvolve
import direct as D
sys.path.insert(0, D.H + '/../../natural-20261222/ear/scripts'); import faults as F
FS = 16000
def tier(x, fn=None, dur=None):
    """Praat overlap-add (PSOLA): fn(f, median) -> new pitch;  dur = [(time, factor)]"""
    s = parselmouth.Sound(x, FS); _, f = D.f0(x); v = f[f > 0]; md = float(np.median(v)); m = call(s, 'To Manipulation', .005, max(50, .7 * np.percentile(v, 25)), min(600, 1.6 * np.percentile(v, 75)))
    if fn:
        p = call(m, 'Extract pitch tier'); T = [(call(p, 'Get time from index', k + 1), call(p, 'Get value at index', k + 1)) for k in range(call(p, 'Get number of points'))]; call(p, 'Remove points between', 0, s.duration)
        for t, q in T: call(p, 'Add point', t, float(fn(q, md)))
        call([p, m], 'Replace pitch tier')
    if dur:
        d = call(m, 'Extract duration tier')
        for t, q in dur: call(d, 'Add point', t, q)
        call([d, m], 'Replace duration tier')
    return call(m, 'Get resynthesis (overlap-add)').values[0]
def ps(k): return lambda x, r, ph: tier(x, lambda f, m: m * (f / m) ** k)
def wo(k):
    def g(x, r, ph): f, s, a = F.an(x); v = f > 0; m = np.median(f[v]); f[v] = m * (f[v] / m) ** k; return F.syn(f, s, a)
    return g
def noise(q):
    def g(x, r, ph): f, t, Z = stft(x, FS, nperseg=320); n = istft(np.abs(Z) * np.exp(2j * np.pi * r.random(Z.shape)), FS, nperseg=320)[1][:len(x)]; n = np.pad(n, (0, len(x) - len(n))); return x + n * np.sqrt((x ** 2).mean() / (n ** 2).mean()) * 10 ** (-q / 20)
    return g
def runs(x): t, f = D.f0(x); return D.marks(x, t, f)
def even(a):
    """each period moves towards the weighted mean of its 5 neighbours: the voice becomes more regular, pitch and level stay"""
    def g(x, r, ph):
        y = x.copy(); X = resample_poly(x, 8, 1); A = np.arange(len(X)); w = np.array([1, 4, 6, 4, 1]) / 16; w = np.convolve(w, w)
        for m in runs(x):
            P = np.array([np.interp(np.linspace(m[k], m[k + 1], 257)[:-1] * FS * 8, A, X) for k in range(len(m) - 1)]); e = np.sqrt((P ** 2).mean(1, keepdims=True)) + 1e-9; n = len(w) // 2; Q = np.pad(P / e, ((n, n), (0, 0)), 'edge'); d = (np.stack([(w[:, None] * Q[k:k + len(w)]).sum(0) for k in range(len(P))]) * e - P) * a
            i = np.arange(int(np.ceil(m[0] * FS)), int(m[-1] * FS)); t = i / FS; k = np.clip(np.searchsorted(m, t, side='right') - 1, 0, len(P) - 1); u = (t - m[k]) / (m[k + 1] - m[k]) * 256; j = np.minimum(u.astype(int), 255); z = u - j; y[i] += (d[k, j] * (1 - z) + d[k, (j + 1) % 256] * z) * np.minimum(1, np.minimum(t - m[0], m[-1] - t) / .01)
        return y
    return g
def ring(d, f=30): return lambda x, r, ph: x * (1 - d + d * np.sin(2 * np.pi * f * np.arange(len(x)) / FS))
def rough(q):
    """random level changes between 15 and 70 Hz, q dB rms"""
    def g(x, r, ph): n = fftconvolve(r.standard_normal(len(x) + 4000), firwin(4001, [15, 70], pass_zero=False, fs=FS), 'valid'); return x * 10 ** (q * n / n.std() / 20)
    return g
def jitter(p):
    def g(x, r, ph):
        a = [0.]; b = [0.]
        for m in runs(x): T = np.diff(m).mean(); a += list(m); b += list(r.standard_normal(len(m)) * p / 100 * T)
        o = np.argsort(a); t = np.arange(len(x)) / FS; X = resample_poly(x, 8, 1); return np.interp((t + np.interp(t, np.array(a)[o], np.array(b)[o])) * FS * 8, np.arange(len(X)), X)
    return g
def lens(k):
    def g(x, r, ph):
        pm = D.phone_means()['len']; e = np.array([np.log(max(b - a, .01)) - pm.get(p, 0) for p, a, b, _ in ph]); f = np.exp((e.mean() - e) * (1 - k)); d = []
        for (p, a, b, _), q in zip(ph, f): d += [(a + .001, float(q)), (b - .001, float(q))]
        return tier(x, None, [(max(.0005, t), q) for t, q in d])
    return g
def levels(k):
    def g(x, r, ph):
        pm = D.phone_means()['lev']; v = [((a + b) / 2, e - pm.get(p, 0)) for p, a, b, e in ph if e is not None]; t, e = map(np.array, zip(*v)); return x * 10 ** (np.interp(np.arange(len(x)) / FS, t, (e.mean() - e) * (1 - k)) / 20)
    return g
DOSE = dict(pitch={'ps1': ps(1), 'ps.75': ps(.75), 'ps.5': ps(.5), 'ps.25': ps(.25), 'ps0': ps(0)}, world={'wo1': wo(1), 'wo.5': wo(.5), 'wo0': wo(0)}, noise={'noise20': noise(20), 'noise15': noise(15), 'noise10': noise(10), 'noise5': noise(5)}, regular={'even.25': even(.25), 'even.5': even(.5), 'even.75': even(.75), 'even1': even(1)},
            ring={'ring10': ring(.1), 'ring25': ring(.25), 'ring50': ring(.5), 'ring100': ring(1)}, rough={'rough1': rough(1), 'rough2': rough(2), 'rough4': rough(4)}, jitter={'jit.5': jitter(.5), 'jit1': jitter(1), 'jit2': jitter(2), 'jit4': jitter(4)}, len={'len.75': lens(.75), 'len.5': lens(.5), 'len.25': lens(.25), 'len0': lens(0)}, level={'lev.5': levels(.5), 'lev0': levels(0)})
ALL = {n: f for d in DOSE.values() for n, f in d.items()}
if __name__ == '__main__':
    src, out, W = sys.argv[1:4]; N = int(sys.argv[4]) if len(sys.argv) > 4 else 99; W = list(ALL) if W == 'all' else W.split(','); R = D.folder(src)
    for i in sorted(R)[:N]:
        x, _ = sf.read(f'{src}/{i}.wav')
        for w in W:
            p = f'{out}/{w}/{i}.wav'
            if os.path.exists(p) or R[i]['ph'] is None and w[:3] in ('len', 'lev'): continue
            y = ALL[w](x, np.random.default_rng(zlib.crc32((w + i).encode())), R[i]['ph']); os.makedirs(os.path.dirname(p), exist_ok=True); sf.write(p, y / max(1, np.abs(y).max() / .95), FS, 'PCM_16')
