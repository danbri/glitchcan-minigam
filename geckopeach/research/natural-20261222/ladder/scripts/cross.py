"""Exchange of the envelope and the excitation between a recording and the engine (16 kHz).
Two stages for EVERY step, also for the control: (1) excitation = signal through the minimum-phase inverse of its own envelope (WORLD
CheapTrick, 5 ms), (2) excitation through the minimum-phase filter of the wanted envelope. Same envelope in both stages = the control: it must sound as the input."""
import json, sys
import numpy as np, pyworld as pw, soundfile as sf, parselmouth
from scipy.signal import resample_poly, butter, sosfiltfilt
FS, HOP, NF = 16000, 80, 1024

def rd(p):
    x, fs = sf.read(p, dtype='float64')
    if fs == 48000: x = resample_poly(x, 1, 3)
    return x - x.mean()

def pitch(x):
    """f0 every 5 ms from t = 0 (0 = unvoiced): Praat autocorrelation."""
    s = parselmouth.Sound(x, FS); p = s.to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=300, very_accurate=True, voicing_threshold=.4, octave_jump_cost=.6)
    n = len(x) // HOP + 1; t = np.arange(n) * HOP / FS; f = p.selected_array['frequency']; i = np.round((t - p.xs()[0]) / .005).astype(int)
    o = np.where((i >= 0) & (i < len(f)), f[np.clip(i, 0, len(f) - 1)], 0.)
    j = 0; med = np.median(o[o > 0]) if (o > 0).any() else 100
    o[(o > med * 1.68) | (o < med / 1.68)] = 0
    while j < n:
        k = j
        while k < n and o[k] > 0: k += 1
        if 0 < k - j < 6: o[j:k] = 0
        j = max(k, j + 1)
    return o

def env(x, f0):
    """log power envelope, frames x 513, floor 70 dB under the loudest frame."""
    t = np.arange(len(f0)) * HOP / FS
    E = 10 * np.log10(pw.cheaptrick(x + 1e-7 * np.random.default_rng(0).standard_normal(len(x)), f0.astype(float), t, FS, fft_size=NF) + 1e-16)
    E = np.maximum(E, E.max() - 80); P = np.pad(E, ((1, 1), (0, 0)), 'edge')
    return .25 * P[:-2] + .5 * E + .25 * P[2:]  # 3 frames: without it a stop release came out up to 6 dB too high

def minph(Edb):
    """complex minimum-phase spectra (513 bins) of the log power envelopes."""
    L = Edb * np.log(10) / 20
    c = np.fft.irfft(L, NF, axis=1); c[:, 1:NF // 2] *= 2; c[:, NF // 2 + 1:] = 0
    return np.exp(np.fft.rfft(c, NF, axis=1))

def tv(x, H):
    """time-varying filter: 10 ms triangular windows, 5 ms hop, linear convolution."""
    n = len(x); y = np.zeros(n + 4 * NF); w = 1 - np.abs(np.arange(-HOP, HOP)) / HOP; xp = np.pad(x, (HOP, 2 * HOP))
    h = np.fft.irfft(H, NF, axis=1); h[:, NF // 2:] *= np.linspace(1, 0, NF // 2)
    F = np.fft.rfft(h, 2 * NF, axis=1)
    for k in range(min(len(H), n // HOP + 1)):
        s = xp[k * HOP:k * HOP + 2 * HOP]
        if len(s) < 2 * HOP: break
        y[k * HOP:k * HOP + 2 * NF] += np.fft.irfft(np.fft.rfft(s * w, 2 * NF) * F[k], 2 * NF)
    return y[HOP:HOP + n]

def gain(E, n):
    """sample-by-sample gain of the envelope (its log mean); the filters carry the shape only, so a loud frame does not colour the tail of a quiet one."""
    g = E.mean(axis=1) * np.log(10) / 20; return np.exp(np.interp(np.arange(n) / HOP, np.arange(len(g)), g))
def shape(E): return minph(E - E.mean(axis=1, keepdims=True))
def exc(x, E): return tv(x, 1 / shape(E)) / gain(E, len(x))
def colour(e, E): return tv(e * gain(E, len(e)), shape(E))
def fit(E, n): return E[np.minimum(np.arange(n), len(E) - 1)]
def level(E): return 10 * np.log10(np.mean(10 ** (E / 10), axis=1))
def smooth(v, hz):
    return sosfiltfilt(butter(2, hz / (FS / HOP / 2), output='sos'), v, padlen=min(len(v) - 1, 60))

def psola(x, xt, yt, f0):
    """x with its time axis moved (knots xt -> yt) and the pitch contour f0 = [(t_new, hz)] (Praat overlap-add; voiced parts)."""
    from parselmouth.praat import call
    s = parselmouth.Sound(x, FS); m = call(s, 'To Manipulation', .005, 60, 300); d = call('Create DurationTier', 'd', 0, s.xmax)
    for a, b, c, e in zip(xt, xt[1:], yt, yt[1:]):
        r = (e - c) / (b - a); g = min(1e-4, (b - a) / 10); call(d, 'Add point', a + g, r); call(d, 'Add point', b - g, r)
    p = call('Create PitchTier', 'p', 0, s.xmax)
    for t, f in f0:
        u = np.interp(t, yt, xt)
        call(p, 'Add point', float(u) + 1e-6 * t, float(f))
    call([m, d], 'Replace duration tier'); call([m, p], 'Replace pitch tier')
    return call(m, 'Get resynthesis (overlap-add)').values[0]

def noisy_fric(e, phones):
    """our glottal source has no turbulence of the mouth: in voiced fricatives the pulses keep the band under 1.5 kHz, noise is over it."""
    rng = np.random.default_rng(1); lo = butter(4, 1500, fs=FS, output='sos'); hi = butter(4, 1500, 'high', fs=FS, output='sos')
    m = np.zeros(len(e))
    for p in phones:
        if p['p'] in ('Z', 'ZH', 'V', 'DH', 'JH'): m[int(p['t0'] * FS):int(p['t1'] * FS)] = 1
    m = np.convolve(m, np.hanning(160) / np.hanning(160).sum(), 'same')
    r = np.sqrt(np.mean(e ** 2)); return e * (1 - m) + m * (sosfiltfilt(lo, e) + sosfiltfilt(hi, r * rng.standard_normal(len(e))))

SON = 'AA AE AH AX AO AW AY EH ER EY IH IY OW OY UH UW M N NG L R W Y'.split()
def fill(f, phones):
    """f0 with the holes inside vowels, nasals and /l r w y/ filled (as render.mjs does for the glottal source)."""
    t = np.arange(len(f)) * .005; v = f > 0; w = v.copy()
    for p in phones:
        if p['p'] in SON: w |= (t >= p['t0'] + .01) & (t < p['t1'] - .01)
    return np.where(w, np.interp(t, t[v], f[v]), 0)

def steps(d, r, segs, tf0):
    """all steps for sentence r (an entry of lref.json). Returns {name: signal}."""
    i = r['id']; R = rd(f'{d}/{i}.wav'); B = rd(f'{d}/B/{i}.wav'); T = rd(f'{d}/T/{i}.wav'); G = rd(f'{d}/G/{i}.wav')
    fR = pitch(R); n = len(R) // HOP + 1; N = len(R)
    pad = lambda x: np.pad(x, (0, max(0, N - len(x))))[:N]
    B, G = pad(B), pad(G); fB, fT, fG = pitch(B), pitch(T), fill(fR, r['phones'])
    ER, EB, ET = env(R, fG), env(B, fB), env(T, fT)  # f0 with the creaky holes filled: else the window is too short there and the level is wrong
    # our glottal source; white noise where the man is not voiced
    rng = np.random.default_rng(2); v = np.repeat(fG > 0, HOP)[:N]; v = np.pad(v, (0, N - len(v))).astype(float); v = np.convolve(v, np.hanning(80) / np.hanning(80).sum(), 'same')
    EG = env(G, fG); vi = np.flatnonzero(fG > 0); EG = EG[vi[np.abs(np.arange(n)[:, None] - vi[None]).argmin(1)]]  # unvoiced frames: the envelope of the nearest voiced one
    eG = exc(G, EG); s = np.sqrt(np.mean(exc(R, ER)[v > .5] ** 2)); eG *= s / np.sqrt(np.mean(eG[v > .5] ** 2))
    eG = noisy_fric(eG * v + (1 - v) * s * rng.standard_normal(N), r['phones'])
    eR, eB, eT = exc(R, ER), exc(B, EB), exc(T, ET)
    dl = level(ER) - level(EB); dl -= np.median(dl[level(ER) > level(ER).max() - 25]); g = np.clip(smooth(np.clip(dl, -15, 15), 8), -12, 12)
    o = {'rec': colour(eR, ER), 'src': colour(eG, ER), 'env': colour(eR, EB + g[:, None]), 'eng': colour(eB, EB), 'engL': colour(eB, EB + g[:, None]), 'live': colour(eT, ET),
         'raw-rec': R, 'raw-eng': B, 'raw-live': T}
    a = [0] + [x for p in r['phones'] for x in (p['t0'], p['t1'])] + [N / FS]; b = [x for p in segs for x in (p['t0'], p['t1'])]; b = [max(0, b[0] - (a[1] - 0))] + b + [b[-1] + a[-1] - a[-2]]
    xt, yt = [a[0]], [b[0]]
    for p, q in zip(a[1:], b[1:]):
        if p - xt[-1] > .004: xt.append(p); yt.append(max(q, yt[-1] + .002))
    yt = [y - yt[0] for y in yt]; off = b[0]
    P = psola(R, xt, yt, [(t - off, f) for t, f in tf0 if f > 0 and t >= off and t - off < yt[-1]]); fP = pitch(P); EP = env(P, fP)
    o['pros'] = colour(exc(P, EP), EP); o['raw-pros'] = P
    o['same-pros'] = psola(R, [0, N / FS], [0, N / FS], [(k * .005, f) for k, f in enumerate(fR) if f > 0])
    return o

# ---- more steps: smoothness and transitions of the envelope
def modfilt(E, G):
    """each cepstral track of the log envelope through the modulation gain G(f) (list over 0..100 Hz, 41 points), zero phase."""
    C = np.fft.irfft(E, NF, axis=1)[:, :NF // 2 + 1]; m = C.mean(0); P = 100; X = np.pad(C - m, ((P, P), (0, 0)), 'edge'); F = np.fft.rfft(X, axis=0)
    g = np.interp(np.fft.rfftfreq(len(X), .005), np.linspace(0, 100, 41), G); y = np.fft.irfft(F * g[:, None], len(X), axis=0)[P:-P] + m
    y = np.concatenate([y, y[:, -2:0:-1]], 1); return np.fft.rfft(y, NF, axis=1).real

def near(phones, n, ms=30):
    """1 within ms of a phone boundary, 0 elsewhere, 10 ms ramps."""
    t = np.arange(n) * .005; b = np.array(sorted({p['t0'] for p in phones} | {p['t1'] for p in phones})); d = np.abs(t[:, None] - b[None]).min(1)
    return np.clip((ms / 1000 + .005 - d) / .01, 0, 1)

def extra(d, r):
    """smo: the man's envelope with our amount of movement; var: our envelope with the man's amount of movement (same direction as ours);
    tran: our envelope, the man's within 30 ms of each phone boundary; cent: the reverse. All with the man's excitation, loudness contour of the target speaker."""
    G = json.load(open(os.path.join(os.path.dirname(d), 'modgain.json'))); i = r['id']; R = rd(f'{d}/{i}.wav'); N = len(R); B = rd(f'{d}/B/{i}.wav'); B = np.pad(B, (0, max(0, N - len(B))))[:N]
    fR = pitch(R); ER = env(R, fill(fR, r['phones'])); EB = env(B, pitch(B)); eR = exc(R, ER); lR, lB = level(ER), level(EB)
    dl = lR - lB; dl -= np.median(dl[lR > lR.max() - 25]); g = np.clip(smooth(np.clip(dl, -15, 15), 8), -12, 12); EBL = EB + g[:, None]
    off = np.median((lR - level(EBL))[lR > lR.max() - 25]); EBL = EBL + off; m = near(r['phones'], len(ER))[:, None]
    fix = lambda E, l: E - (level(E) - l)[:, None]
    return {'smo': colour(eR, fix(modfilt(ER, G['down']), lR)), 'var': colour(eR, fix(modfilt(EBL, G['up']), level(EBL))), 'tran': colour(eR, m * ER + (1 - m) * EBL), 'cent': colour(eR, (1 - m) * ER + m * EBL)}
import os
