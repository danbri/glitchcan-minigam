"""Kokoro's sound with another rhythm (steps), and the vowel levels in a sound (levels, kinds, rel). Used by four.py, differ.py, rows.py, judge.py."""
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
from labels import STEP, HALF, VOICED, ONSET, places, onset_rows
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
def steps(u, own, P, W, t0, t1):
    """The reverse of labels.py: whole steps for each symbol, so that the SOUND of each phone starts at t0. Steps of the last symbol of phone k-1 begin where the sound of k begins (less the correction of onset.json);
    before a pause that symbol begins at the end of k-1 and lasts to 50 ms before the start of k. Returns steps, time of the first step, starts that the line expects (s, from the first step)."""
    m = len(P); a, b = places(u); t0, t1 = np.array(t0, float), np.array(t1, float); w = np.array(ONSET['w']); own = np.asarray(own); lead = int(own[0]); d = own.copy()
    first = 1; pa = np.array([k > 0 and t0[k] - t1[k - 1] >= .05 for k in range(m)]); corr = np.full(m, .02); at0 = lead * STEP; org = None
    for r in range(6):
        # goal (time from the first step) for the first step of each edge symbol
        if org is None: org = t0[0] - max(.05, at0 - .06)
        E = [(first, at0)]
        for k in range(1, m):
            if pa[k]: E += [(b[k - 1], t1[k - 1] - org - .015), (b[k - 1] + 1, t0[k] - org - .05)]
            else: E.append((b[k - 1], t0[k] - org - corr[k]))
        E.append((b[m - 1], t1[-1] - org - .03)); d[:] = own; at = lead
        E = sorted({j_: t for j_, t in E if j_ > first}.items()); prev = first
        for j_, t in E:
            J = list(range(prev, j_)); n = max(len(J), int(round(t / STEP)) - at); v = own[J].astype(float); q = np.ones(len(J), int)
            while q.sum() < n: q[np.argmax(v / v.sum() * n - q)] += 1
            d[J] = q; at += n; prev = j_
        B, X = onset_rows(u, d, P, W); corr[1:] = .5 * corr[1:] + .5 * np.clip(X @ w, -.05, .09)
    got = np.r_[t0[0] - org, B + X @ w]; got[pa] = (t0 - org)[pa]; return d, org, got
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
