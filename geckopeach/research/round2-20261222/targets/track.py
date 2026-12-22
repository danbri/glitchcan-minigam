"""Formant tracks F1 F2 F3 of one 16 kHz signal in given runs of time (vowels and /l r w y/).
Burg LPC (order 15) at three ceilings; in each run the best path through all ordered triples of poles by dynamic programming.
The costs were set on engine sound and on a harder synthetic voice, both with known formants (tune.py, synth.py); they know nothing about the phone or the speaker."""
import numpy as np
from scipy.signal import resample_poly
FS = 16000; HOP = .004
CEIL = ((4500, 9, 16), (5000, 5, 8), (5500, 11, 16))
PAR = dict(win=.020, bw=1., sb=1500., ref=.15, jump=60., skip=2., order=15)
REF = np.log([500., 1450., 2500.])
from itertools import combinations


def burg(X, p):
    """Burg LPC of each row of X. Returns the polynomials (n, p + 1)."""
    f = X[:, 1:].copy(); b = X[:, :-1].copy(); a = np.zeros((len(X), p + 1)); a[:, 0] = 1
    for m in range(1, p + 1):
        k = -2 * (f * b).sum(1) / ((f * f).sum(1) + (b * b).sum(1) + 1e-20)
        a[:, 1:m + 1] = a[:, 1:m + 1] + k[:, None] * a[:, m - 1::-1][:, :m]
        f, b = (f + k[:, None] * b)[:, 1:], (b + k[:, None] * f)[:, :-1]
    return a


def poles(x, t, win, p):
    """For each ceiling: frequency and bandwidth of up to 6 poles for each time (nan = none)."""
    out = []
    for c, up, dn in CEIL:
        fs = 2 * c; y = resample_poly(x, up, dn); y = np.append(y[:1], y[1:] - np.exp(-2 * np.pi * 50 / fs) * y[:-1])
        n = int(round(2 * win * fs)); u = (np.arange(n) - (n - 1) / 2) / (n / 2); w = (np.exp(-12 * u * u) - np.exp(-12)) / (1 - np.exp(-12))  # Gaussian, effective length win (as Praat)
        y = np.pad(y, n); i = np.round(np.asarray(t) * fs).astype(int) + n - n // 2; i = np.clip(i, 0, len(y) - n)
        A = burg(y[i[:, None] + np.arange(n)] * w, p); M = np.zeros((len(A), p, p)); M[:, 0] = -A[:, 1:]; M[:, np.arange(1, p), np.arange(p - 1)] = 1
        z = np.linalg.eigvals(M); F = np.angle(z) * fs / 2 / np.pi; B = -np.log(np.abs(z) + 1e-12) * fs / np.pi; bad = (F < 120) | (F > c - 50) | (B > 1200)
        F = np.where(bad, np.inf, F); j = np.argsort(F, 1)[:, :6]; F = np.take_along_axis(F, j, 1); B = np.take_along_axis(B, j, 1)
        if F.shape[1] < 6: F = np.pad(F, ((0, 0), (0, 6 - F.shape[1])), constant_values=np.inf); B = np.pad(B, ((0, 0), (0, 6 - B.shape[1])))
        out.append((F, B))
    return out


TRI = np.array(list(combinations(range(5), 3)))


def path(P, par):
    """P: poles of the frames of one run. Returns (n, 3) in Hz."""
    S, C = [], []
    for F, B in P:
        f = F[:, TRI]; b = B[:, TRI]; ok = np.isfinite(f).all(2) & (f[:, :, 0] < 1100) & (f[:, :, 1] < 2900) & (f[:, :, 1] > 450) & (f[:, :, 2] > 1100) & (f[:, :, 2] < 3900)
        L = np.log(np.where(np.isfinite(f), f, 1e4)); c = par['bw'] * np.minimum(b / 300, 4).sum(2) + par['ref'] * (((L - REF) / .3) ** 2).sum(2)
        for q in range(5):  # a narrow pole that the triple leaves out under its F3
            c = c + par['skip'] * ((TRI != q).all(1) & (q < TRI[:, 2])) * np.exp(-B[:, q:q + 1] / par['sb']) * np.isfinite(F[:, q:q + 1])
        S.append(L); C.append(np.where(ok, c, 1e3))
    S = np.concatenate(S, 1); C = np.concatenate(C, 1); n = len(S); D = C[0]; bk = np.zeros((n, S.shape[1]), int)
    for i in range(1, n):
        d = np.minimum(np.abs(S[i][:, None] - S[i - 1][None]), .35); T = D[None] + par['jump'] * (d * d * 4 + d * .05).sum(2); bk[i] = T.argmin(1); D = T.min(1) + C[i]
    j = int(D.argmin()); o = np.zeros((n, 3))
    for i in range(n - 1, -1, -1):
        o[i] = S[i, j]; o[i][C[i, j] >= 1e3] = np.nan; j = bk[i, j]
    return np.exp(o)


def track(x, runs, par=PAR):
    """runs: [(t0, t1), ...] s. Returns [(times, F (n, 3))] for each run."""
    ts = [np.arange(np.ceil(a / HOP), np.floor(b / HOP) + 1) * HOP for a, b in runs]
    if not ts: return []
    P = poles(x, np.concatenate(ts), par['win'], par['order']); o = []; k = 0
    for t in ts:
        s = slice(k, k + len(t)); k += len(t); o.append((t, path([(F[s], B[s]) for F, B in P], par) if len(t) else np.zeros((0, 3))))
    return o
