"""Voiced sounds -> tube (envelope) and source (mean form P, change C, noise N) -> sound again, with parts exchanged. Method and names: ../README.md, sections 3 and 4.
  cut(x, g, v)                      -> parts of a sound (g: closings of the folds, s; v: voiced or not)
  sound(x, parts, P=, C=, N=, at=)  -> sound with these parts, the rest as it was
FORMS(t, o, voice, sounds, seed)    -> all forms of a sentence: t, o = parts of the teacher and of ours"""
import os; os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, pyworld; from scipy.signal import butter, sosfiltfilt
FS, NF = 16000, 1024; W = 2 * np.pi * np.arange(NF // 2 + 1) / NF; HZ = np.arange(NF // 2 + 1) * FS / NF; REACH, WIDE = 3, 1.2; SURE = True; FAR, TURNS, HOLD = 24, 4, .02
erb = lambda f: 21.4 * np.log10(1 + .00437 * f); inv = lambda e: (10 ** (e / 21.4) - 1) / .00437
BEAT = ((100, 800), (800, 1500), (1500, 2500), (2500, 3500), (3500, 5000), (5000, 7200))
def triangles(c): return np.stack([np.interp(HZ, c, np.eye(len(c))[k]) for k in range(len(c))])
B24 = triangles(inv(np.linspace(erb(120), erb(7300), 24)))
def bands_of(hz):
    """centres of the bands of the change: 3 ERB apart, at least 2.5 harmonics"""
    c = [1.2 * hz]
    while c[-1] < 6500: c.append(c[-1] + max(2.5 * hz, inv(erb(c[-1]) + 3) - c[-1]))
    return triangles(c)
def minimum(logabs):
    c = np.fft.irfft(logabs, axis=-1); w = np.zeros(NF); w[0] = w[NF // 2] = 1; w[1:NF // 2] = 2; return np.exp(np.fft.rfft(c * w, axis=-1))
def near(run, own=False):
    """weights [k, j] of the neighbours in the same run"""
    k = np.arange(len(run)); d = k[:, None] - k[None]; w = np.exp(-.5 * (d / WIDE) ** 2) * (np.abs(d) <= REACH) * (run[:, None] == run[None])
    if not own: w = w * (d != 0)
    return w / np.maximum(w.sum(1, keepdims=True), 1e-9)
def line(t, run):
    """a smooth line through the times of the pulses: parabola through 6 neighbours on each side"""
    o = t.copy()
    for r in np.unique(run):
        i = np.flatnonzero(run == r)
        for k in i:
            j = i[np.abs(i - k) <= 6]; d = (j - k).astype(float); w = np.exp(-.5 * (d / 2.5) ** 2); q = min(2, len(j) - 1); o[k] = np.polyfit(d, t[j] - t[k], q, w=np.sqrt(w))[-1] + t[k]
    return o
def cut(x, g, v, like=None):
    """like: use the pulses (indices) of these other parts"""
    n = len(x); K, run, r = [], [], 0
    for k in range(1, len(g) - 1):
        T0, T1 = g[k] - g[k - 1], g[k + 1] - g[k]; ok = v[k - 1:k + 2].all() and (T0 + T1) * FS < NF - 24 and g[k - 1] > .002 and (g[k + 1] + .002) * FS < n and .6 < T1 / T0 < 1.67
        if ok: r += bool(K) and K[-1] != k - 1; K.append(k); run.append(r)
    K, run = np.array(K, int), np.array(run, int)
    if like is not None: K, run = like['k'], like['run']
    else: keep = np.array([(run == q).sum() >= 5 for q in run], bool); K, run = K[keep], run[keep]
    m = len(K); T = (g[K + 1] - g[K - 1]) / 2; S = np.zeros((m, NF // 2 + 1), complex); wide = np.zeros((m, 2)); power = np.zeros(m); w0 = np.zeros(n + NF)
    for j, k in enumerate(K):
        a, b, c = int(np.ceil(g[k - 1] * FS)), int(np.floor(g[k + 1] * FS)), int(round(g[k] * FS)); t = np.arange(a, b + 1) / FS - g[k]; w = np.where(t < 0, .5 + .5 * np.cos(np.pi * t / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * t / (g[k + 1] - g[k])))
        S[j] = np.fft.rfft(np.roll(np.pad(x[a:b + 1] * w, (0, NF - (b + 1 - a))), a - c)) * np.exp(1j * W * (g[k] * FS - c)); w0[a:b + 1] += w; power[j] = (w ** 2).sum()
    E = np.log(pyworld.cheaptrick(x.astype(np.float64), 1 / T, g[K], FS, q1=-.15, fft_size=NF) + 1e-14) / 2; q = np.eye(m) * .5
    for j in range(m):
        for i in (j - 1, j + 1): q[j, i if 0 <= i < m and run[i] == run[j] else j] += .25
    H = minimum(q @ E); R = S / H; at = g[K].copy(); no = near(run); f = np.interp(HZ, (0, 80, 3000, 4500), (0, 1, 1, 0)); cap = np.interp(HZ, (60, 100, 4500, 5500), (0, 1, 1, 0)); D = np.arange(-FAR, FAR + 1) / FS / 4 # FAR 24 = +- 0.375 ms, steps of 16 us
    late = np.zeros(m)
    for _ in range(TURNS):
        Z = R * np.exp(1j * W * FS * late[:, None]); M = no @ Z
        if SURE and m: like_ = np.abs(((np.conj(M) * Z).sum(0) @ B24.T)) / np.sqrt(((np.abs(M) ** 2).sum(0) @ B24.T) * ((np.abs(Z) ** 2).sum(0) @ B24.T)); like_ = np.clip(like_, 0, .98) ** 2; f = ((like_ / (1 - like_)) / (((np.abs(Z) ** 2).sum(0) @ B24.T) / B24.sum(1))) @ B24 * cap # bands that are the same from pulse to pulse count more
        U = np.exp(1j * W[None] * FS * D[:, None]) * f; s = np.real((np.conj(M) * R) @ U.T) - 0; s = s / (np.abs(s).max(1, keepdims=True) + 1e-9) - HOLD * (D * 1000 / .3) ** 2; i = s.argmax(1); late = D[i] * .999
        late -= (no + np.eye(m)) @ late / 2
    R = R * np.exp(1j * W * FS * late[:, None]); at = at + late; M = no @ R; hz = float(np.median(1 / T)) if m else 150.; B = bands_of(hz) if like is None else like['B']
    G = ((np.conj(M) * R) @ B.T) / ((np.abs(M) ** 2) @ B.T + 1e-9); own = near(run, True); mean = own @ G; C = np.where(np.abs(mean) > .3, G / np.where(np.abs(mean) > .3, mean, 1), 1); C = np.where(np.abs(C - 1) > 2, 1, C); P = (mean @ B) * M
    return dict(k=K, run=run, T=T, H=H, R=R, P=P, C=C, N=R - (C @ B) * P, at=at, line=line(at, run), w0=np.clip(w0[:n], 0, 1), power=power, B=B, hz=hz, late=late, own=own, g=g)
def sound(x, p, P=None, C=None, N=None, at=None, hold=True, R=None):
    P, C, N, at = p['P'] if P is None else P, p['C'] if C is None else C, p['N'] if N is None else N, p['at'] if at is None else at; R = (C @ p['B']) * P + N if R is None else R; n = len(x); o = np.zeros(n + 2 * NF)
    if hold: e = lambda q: p['own'] @ ((np.abs(q * p['H']) ** 2) @ B24.T) + 1e-14; dB = np.clip(10 * np.log10(e(p['R']) / e(R)), -6, 6); R = R * 10 ** (dB @ B24 / 20)
    c = np.round(at * FS).astype(int); Y = np.roll(np.fft.irfft(R * p['H'] * np.exp(-1j * W * (at * FS - c)[:, None])), NF // 2, axis=1)
    for j in range(len(Y)): o[c[j] - NF // 2 + NF:c[j] + NF // 2 + NF] += Y[j]
    return x * (1 - p['w0']) + o[NF:NF + n]
def strength(p, C=None): C = p['C'] if C is None else C; a = np.abs(p['P'] * p['H']) ** 2; return np.sqrt((np.abs((C @ p['B'])) ** 2 * a).sum(1) / (a.sum(1) + 1e-20))
def place(p, n):
    """part of the period at each sample, 0 = closing"""
    t = np.arange(n) / FS; j = np.clip(np.searchsorted(p['at'], t) - 1, 0, max(0, len(p['at']) - 2)); a, b = p['at'][j], p['at'][j + 1]; ok = (t >= a) & (t < b) & (b - a < 1.5 * p['T'][j]) & (b > a); return np.where(ok, (t - a) / np.maximum(b - a, 1e-6), np.nan)
def noise(p, n):
    """the noise of the source as a sound"""
    o = np.zeros(n + 2 * NF); c = np.round(p['at'] * FS).astype(int); Y = np.roll(np.fft.irfft(p['N'] * np.exp(-1j * W * (p['at'] * FS - c)[:, None])), NF // 2, axis=1)
    for j in range(len(Y)): o[c[j] - NF // 2 + NF:c[j] + NF // 2 + NF] += Y[j]
    return o[NF:NF + n]
SOS = [butter(3, q, 'band', fs=FS, output='sos') for q in BEAT]
def beat(p, n):
    """sums of the power of the noise in 20 parts of the period and 6 bands, each period with its own mean 1; number of samples"""
    u = noise(p, n); q = place(p, n); ok = np.isfinite(q); i = np.minimum((q[ok] * 20).astype(int), 19); o = []
    j = np.clip(np.searchsorted(p['at'], np.arange(n)[ok] / FS) - 1, 0, None)
    for s in SOS: e = sosfiltfilt(s, u)[ok] ** 2; m = np.bincount(j, e) / np.maximum(np.bincount(j), 1); e = e / (m[j] + 1e-20); o.append(np.bincount(i, np.minimum(e, 12), 20))
    return np.array(o), np.bincount(i, minlength=20)
def voice(L):
    """what is one for the whole voice: mean form, form of the noise in the period. L: [(length of the sound, parts)]"""
    A = np.concatenate([p['P'] for _, p in L]); b = [beat(p, n) for n, p in L]; m = sum(q[0] for q in b) / sum(q[1] for q in b); return dict(form=np.abs(A).mean(0) * np.exp(1j * np.angle(A.mean(0))), beat=m / m.mean(1, keepdims=True))
def made(p, n, how, rng):
    """noise with the power of N in 24 bands. how: None = constant in the period; [6, 20] = its form in the period; 'open' = only when the folds are open"""
    e = rng.standard_normal(n)
    if how is not None:
        q = np.nan_to_num(place(p, n), nan=.75); x = np.arange(22) / 20 - .025; form = lambda m: np.interp(q, x, np.sqrt(np.r_[m[-1], m, m[0]]))
        if isinstance(how, str): m = np.clip((np.arange(20) / 20 + .025 - .4) / .15, .05, 1); m = np.where(np.arange(20) >= 19, .5, m); e = e * form(m / m.mean())
        else: e = sum(sosfiltfilt(s, e) * form(m) for s, m in zip(SOS, how)) + sosfiltfilt(butter(3, 7200, 'high', fs=FS, output='sos'), e)
    F = np.zeros_like(p['N']); g = p['g']
    for j, k in enumerate(p['k']):
        a, b, c = int(np.ceil(g[k - 1] * FS)), int(np.floor(g[k + 1] * FS)), int(round(p['at'][j] * FS)); t = np.arange(a, b + 1) / FS - g[k]; w = np.where(t < 0, .5 + .5 * np.cos(np.pi * t / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * t / (g[k + 1] - g[k]))); F[j] = np.fft.rfft(np.roll(np.pad(e[a:b + 1] * w, (0, NF - (b + 1 - a))), a - c)) * np.exp(1j * W * (p['at'][j] * FS - c))
    e = lambda q: p['own'] @ ((np.abs(q) ** 2) @ B24.T) + 1e-14; return F * np.sqrt((e(p['N']) / e(F)) @ (B24 / np.maximum(B24.sum(0), 1e-9)))
def FORMS(x, t, y, o, V, sounds, seed, only=None):
    """x, t: teacher and parts; y, o: ours or None; V: voice(); sounds: [[a, b], ...] times of the voiced sounds"""
    rng = np.random.default_rng(seed); n = len(x); m = len(t['k']); s = strength(t)[:, None]; dev = t['at'] - t['line']; O = {}
    def other(lo=2, hi=5):
        j = np.arange(m)
        for k in range(m): c = [q for q in range(max(0, k - hi), min(m, k + hi + 1)) if abs(q - k) >= lo and t['run'][q] == t['run'][k]]; j[k] = rng.choice(c) if c else k
        return j
    def later(d=4):
        """the pulse d places later in the same run, in order (at the end of a run: earlier ones, backwards)"""
        j = np.arange(m)
        for r in np.unique(t['run']): i = np.flatnonzero(t['run'] == r); a = np.arange(len(i)) + d; a = np.where(a < len(i), a, 2 * (len(i) - 1) - a); j[i] = i[np.clip(a, 0, len(i) - 1)]
        return j
    def per_sound():
        P = t['P'].copy(); j = np.full(m, -1)
        for q, (a, b) in enumerate(sounds): j[(t['at'] >= a) & (t['at'] < b)] = q
        for q in np.unique(j[j >= 0]): i = j == q; P[i] = np.abs(P[i]).mean(0) * np.exp(1j * np.angle(P[i].mean(0)))
        return P
    one = np.ones_like(t['C']); k = other(); size = np.abs(t['P'])
    F = dict(true=dict(), chance=dict(C=t['C'][k], at=t['line'] + dev[k]), othernoise=dict(N=t['N'][other()]), soundform=dict(P=per_sound()), oneform=dict(P=np.repeat(V['form'][None], m, 0)), eventime=dict(at=t['line']), evenstrength=dict(C=t['C'] / s), evenform=dict(C=one * s), evenall=dict(C=one, at=t['line']), nonoise=dict(N=0 * t['N']), flatnoise=dict(N=made(t, n, None, rng)), beatnoise=dict(N=made(t, n, V['beat'], rng)), opennoise=dict(N=made(t, n, 'open', rng)), minphase=dict(P=size + 0j), laterchance=dict(C=t['C'][later()], at=t['line'] + dev[later()]), laternoise=dict(N=t['N'][later()]))
    lo, hi = np.interp(HZ, (900, 1100), (1, 0)), np.interp(HZ, (3300, 3700), (0, 1)); part = dict(low=lo, mid=1 - lo - hi, high=hi)
    for q, w in part.items(): F['flat' + q] = dict(N=t['N'] * (1 - w) + F['flatnoise']['N'] * w)
    if o is not None:
        Ro = o['R'] * np.exp(-1j * W * FS * (o['at'] - t['at'])[:, None])
        for q, w in part.items(): F['ours' + q] = dict(R=t['R'] * (1 - w) + Ro * w); F['true' + q] = dict(R=Ro * (1 - w) + t['R'] * w)
        so, ph = np.abs(o['P']), lambda p: np.exp(1j * np.angle(p['P'])); F['ourphase'] = dict(P=size * ph(o))
        for c in range(1, 16): a = [(c >> q) & 1 for q in (3, 2, 1, 0)]; F['mix' + ''.join('to'[q] for q in a)] = dict(P=(so if a[0] else size) * ph(o if a[1] else t), C=o['C'] if a[2] else t['C'], at=o['at'] if a[2] else t['at'], N=o['N'] if a[3] else t['N'])
        F.pop('ourphase')
    for q, a in F.items():
        if only is None or q in only: O[q] = sound(x, t, **a)
    return O
