"""The inside values of Kokoro (steps for each symbol, pitch, energy) -> labels for each of our phones.   label(u, phrases, dur, f0, n)
Time of a phone = the steps of its own symbols + a stress mark before it (it belongs to the vowel). The space between two words and the marks have their own steps: see `gap`.
gap: after the last phone of a word: the steps of the space / mark. The part of them where the energy is under SIL is a pause (if it is PAUSE or longer), the rest belongs to the phone before.
Fields: p, t0, t1 (s; no gaps except pauses), pause after each word (s), hz (12.5 ms; 0 = no voice), en (ln), words."""
import numpy as np
STEP, HALF = .025, .0125; SIL = -1.; PAUSE = .05; VOICED = 40.
def label(u, phr, dur, f0, n):
    e = np.r_[0, np.cumsum(dur)] * STEP; P = [q[0] for a in phr for w in a['words'] for q in w['phones']]; W = [i for i, w in enumerate(w for a in phr for w in a['words']) for _ in w['phones']]; m = len(P); t0 = np.full(m, 1e9); t1 = np.zeros(m); g0 = np.full(m, np.nan); g1 = np.full(m, np.nan); ft = (np.arange(len(n)) + .5) * HALF
    for j, (_, kind, k) in enumerate(u):
        if kind in ('phone', 'stress'): t0[k] = min(t0[k], e[j]); t1[k] = max(t1[k], e[j + 1])
        elif kind in ('space', 'mark'): g0[k] = np.nanmin([g0[k], e[j]]); g1[k] = np.nanmax([g1[k], e[j + 1]])
    pause = [0.] * (W[-1] + 1)
    for k in range(m):
        if np.isnan(g0[k]): continue
        last = k == m - 1; a, b = g0[k], g1[k]; i = np.where((ft > t0[k]) & (ft < b))[0]; q = i[n[i] < SIL]  # the silence can also be in the last symbol
        # the longest quiet run that reaches near the end of the gap
        run = 0; best = (0, 0)
        for z in i:
            run = run + 1 if n[z] < SIL else 0
            if run > best[0]: best = (run, z)
        s1 = ft[best[1]] + HALF / 2; s0 = s1 - best[0] * HALF
        if last: t1[k] = min(b, max(t0[k] + STEP, s0 if best[0] * HALF >= PAUSE else b)); continue
        if best[0] * HALF >= PAUSE and s1 > a: t1[k] = max(t0[k] + STEP, s0); pause[W[k]] = float(max(0., t0[k + 1] - t1[k]))
        else: t1[k] = b
        if pause[W[k]] < PAUSE: pause[W[k]] = 0.; t1[k] = t0[k + 1]
    hz = np.where(f0 > VOICED, f0, 0.); med = np.median(hz[hz > 0]) if (hz > 0).any() else 0; hz = np.where(hz > .55 * med, hz, 0.)
    return dict(steps=int(dur.sum()), p=P, w=W, t0=[round(float(v), 4) for v in t0], t1=[round(float(v), 4) for v in t1], pause=[round(v, 4) for v in pause], hz=[round(float(v), 1) for v in hz], en=[round(float(v), 2) for v in n], sym=[[k, int(d)] for (_, _, k), d in zip(u, dur)])
