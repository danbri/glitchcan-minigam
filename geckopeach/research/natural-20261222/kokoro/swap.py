"""Kokoro's sound with another rhythm, and vowel levels in a sound.
steps(u, own, t0, t1): lengths of our phones -> whole steps for each symbol. The edges of the phones are rounded to the grid of 25 ms, so the error does not add up; a phone with its marks shares its steps as Kokoro did.
A pause goes to the mark or the space after the word."""
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
from labels import STEP, HALF, VOICED
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
def steps(u, own, t0, t1):
    m = len(t0); lead = int(own[0]); z = t0[0] - lead * STEP; G = [[j for j, q in enumerate(u) if q[2] == k and q[1] in ('phone', 'stress')] for k in range(m)]; S = [[j for j, q in enumerate(u) if q[2] == k and q[1] in ('space', 'mark')] for k in range(m)]; d = np.zeros(len(u), int); d[0] = lead; d[-1] = own[-1]; at = lead
    def share(J, n):
        w = np.array([own[j] for j in J], float); n = max(n, len(J)); x = np.ones(len(J), int)
        while x.sum() < n: x[np.argmax(w / w.sum() * n - x)] += 1
        for j, v in zip(J, x): d[j] = v
        return n
    for k in range(m):
        nxt = t0[k + 1] if k + 1 < m else t1[k]; quiet = k + 1 < m and nxt - t1[k] > .02; J = G[k] if quiet or k == m - 1 else G[k] + S[k]; at += share(J, int(round((t1[k] - z) / STEP)) - at)
        if quiet: at += share(S[k], int(round((nxt - z) / STEP)) - at)
        elif k == m - 1 and S[k]:
            for j in S[k]: d[j] = own[j]
    e = np.r_[0, np.cumsum(d)] * STEP; got = np.array([e[min(G[k])] for k in range(m)]); return d, z, got + z - np.array(t0)
def levels(x, fs, P, t0, t1):
    """dB of each vowel (middle 60 %, over 100 Hz); nan for the others"""
    y = sosfiltfilt(butter(2, 100, 'highpass', fs=fs, output='sos'), x); o = np.full(len(P), np.nan)
    for k, p in enumerate(P):
        if p in VOW: a, b = t0[k], t1[k]; q = y[int((a + .2 * (b - a)) * fs):int((b - .2 * (b - a)) * fs) + 1]; o[k] = 10 * np.log10(np.mean(q ** 2) + 1e-12) if len(q) else np.nan
    return o
def kinds(L, PP):
    """mean level of each vowel kind over sentences whose own mean was taken away (three rounds)"""
    K = {}
    for _ in range(4):
        r = {}
        for l, P in zip(L, PP):
            z = np.array([l[k] - K.get(p, 0) for k, p in enumerate(P)]); s = np.nanmean(z)
            for k, p in enumerate(P):
                if np.isfinite(l[k]): r.setdefault(p, []).append(l[k] - s)
        K = {p: float(np.mean(v)) for p, v in r.items()}
    m = np.mean(list(K.values())); return {p: v - m for p, v in K.items()}
def rel(l, P, K): z = np.array([l[k] - K.get(p, 0) for k, p in enumerate(P)]); return z - np.nanmean(z)
