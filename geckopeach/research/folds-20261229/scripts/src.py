"""Inverse filtering with the known closures (quasi-closed phase, Airaksinen, Raitio, Story, Alku 2014), and the measures of each pulse. Used by the other scripts."""
import json, os, pickle, numpy as np, soundfile as sf
from scipy.signal import resample_poly, lfilter, butter, sosfiltfilt
from scipy.linalg import solve_toeplitz
W = '/home/user/wt-diff-dl/folds/'; L2 = '/home/user/wt-diff-dl/ladder2/'; FS = 16000
IDS = ['bdl-b0126', 'bdl-b0143', 'bdl-b0146', 'bdl-b0147', 'bdl-b0017', 'bdl-b0019', 'bdl-b0048', 'bdl-b0070']
VOWEL = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); VOICED = VOWEL | set('L R W Y M N NG'.split())
D = None
def data():
    global D
    if D is None: D = pickle.load(open('/home/user/wt-diff-dl/signal/data-rel2.pkl', 'rb'))
    return D
HP = butter(2, 50, 'high', fs=FS, output='sos')
def wav(p):
    y, fs = sf.read(p); return sosfiltfilt(HP, resample_poly(y, 1, fs // FS) if fs != FS else y)
def qcp(x, g, order=18, win=.030, hop=.005, dq=.7, pq=.05, ramp=7, d=1e-3):
    """dU: derivative of the flow of the folds. Weights: small from a little before each closure of g until 30 % of the period after it is NOT small: only the closed part counts."""
    n = len(x); w = np.full(n, 1.)
    for a, b in zip(g[:-1], g[1:]):
        T = b - a
        if T > .025: continue
        s, e = a + pq * T, a + (pq + dq * .75) * T; i, j = int(s * FS), int(e * FS)
        if i < 1 or int(b * FS) >= n: continue
        w[int(a * FS):int(b * FS)] = d; w[i:j] = 1; r = min(ramp, max(1, (j - i) // 3)); w[i:i + r] = np.linspace(d, 1, r); w[j - r:j] = np.linspace(1, d, r)
    N = int(win * FS); H = int(hop * FS); h = np.hanning(N + 2)[1:-1]; pe = lfilter([1, -.97], 1, x); o = np.zeros(n + N); ov = np.zeros(n + N); hs = np.hanning(2 * H + 2)[1:-1]
    Xp = np.pad(pe, (order + N, N)); wp = np.pad(w, (order + N, N), constant_values=1.); X = np.pad(x, (order + N, N)); A = np.zeros((n // H + 1, order))
    for k in range(n // H + 1):
        c = k * H + order + N; s = c - N // 2; idx = np.arange(s, s + N); F = np.stack([Xp[idx - m] for m in range(1, order + 1)], 1); q = wp[idx] * h; R = (F * q[:, None]).T @ F; R[np.diag_indices(order)] += 1e-7 * np.trace(R) / order + 1e-12; a = np.linalg.solve(R, (F * q[:, None]).T @ Xp[idx]); 
        ro = np.roots(np.r_[1, -a]); ro = np.where(np.abs(ro) > .995, ro / np.abs(ro) ** 2, ro); ro = ro[~((np.abs(ro.imag) < 1e-6))] if (np.abs(ro.imag) < 1e-6).any() else ro  # real poles belong to the source, not to the tube
        a = np.r_[1, np.zeros(order)]; p = np.real(np.poly(ro)); a[:len(p)] = p
        j = np.arange(c - H, c + H); e = sum(a[m] * X[j - m] for m in range(order + 1)) / a.sum()
        t = j - order - N; ok = (t >= 0) & (t < n); o[t[ok]] += e[ok] * hs[ok]; ov[t[ok]] += hs[ok]
    return o[:n] / np.maximum(ov[:n], 1e-9)
def period(y, a, b, n=128):
    """one period closure to closure in n steps"""
    return np.interp((a + (b - a) * np.arange(n) / n) * FS, np.arange(len(y)), y)
def good(d):
    """periods k (between closures k and k + 1) that are voiced and even, with the phone; phrase = number of the unbroken voiced part"""
    g, v = d['gci'], d['vo'] > 0; T0 = np.array([a[1][0] for a in d['al']]); T1 = np.array([a[1][-1] for a in d['al']]); o = []
    for k in range(1, len(g) - 2):
        j = np.searchsorted(T0, g[k], side='right') - 1; p = d['al'][max(j, 0)][0]; T = g[k + 1] - g[k]
        if v[k] and v[k + 1] and p in VOICED and .003 < T < .02 and abs(np.log(T / (g[k] - g[k - 1]))) < .15: o.append((k, p, j, g[k] - T0[j], T1[j] - g[k]))
    return o
