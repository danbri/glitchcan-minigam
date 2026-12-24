"""The inside values of Kokoro (steps for each symbol, pitch, energy) -> lengths, pauses, pitch and energy of each of our phones.   label(u, phrases, dur, f0, n)
THE LAG: pitch and energy lie in the true time (3 to 5 ms late), the symbols do not. While the steps of one symbol run, the sound is already that of the NEXT phone: the sound of a phone starts about where the symbol of the phone before it starts.
So a phone starts at: start of the last symbol of the phone before + a small correction from the steps round it and the two phones (onset.json, a straight line fitted by onset.py on 160 other sentences).
A pause: a quiet run in the energy (true time) between the middle of the last phone of a word and the middle of the next one, longer than PAUSE + the closed mouth of a stop.
Fields: p, w (word), t0, t1 (s), pause after each word (s), hz (12.5 ms; 0 = no voice), en (ln), sym (phone, steps), kind of each symbol."""
import json, os, numpy as np
STEP, HALF = .025, .0125; SIL = -1.; PAUSE = .05; CLOSED = .06; VOICED = 40.; LATE = .004
KINDS = ('vowel', 'stop', 'fricative', 'nasal', 'glide'); SET = {**{p: 0 for p in 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split()}, **{p: 1 for p in 'P B T D K G CH JH DX'.split()}, **{p: 2 for p in 'F V TH DH S Z SH ZH HH'.split()}, 'M': 3, 'N': 3, 'NG': 3, 'L': 4, 'R': 4, 'W': 4, 'Y': 4}; NAMES = sorted(SET)
_f = os.path.dirname(os.path.abspath(__file__)) + '/onset.json'; ONSET = json.load(open(_f)) if os.path.exists(_f) else None
def places(u):
    """for each phone: first and last own symbol, and the steps of the marks between the phone before and this one"""
    a = {}; b = {}
    for j, (_, kind, k) in enumerate(u):
        if kind == 'phone': a.setdefault(k, j); b[k] = j
    return a, b
def onset_rows(u, dur, P, W):
    """base time (s) and features of the start of each phone but the first"""
    e = np.r_[0, np.cumsum(dur)] * STEP; a, b = places(u); X = []; B = []
    for k in range(1, len(P)):
        i, j = b[k - 1], a[k]; mid = dur[i + 1:j].sum(); new = W[k] != W[k - 1]; x = np.zeros(14 + 2 * len(NAMES)); x[:6] = [min(dur[i], 12), min(mid, 12) * new, min(mid, 12) * (not new), min(dur[j], 12), min(dur[i - 1], 12), new]; x[6] = min(dur[i], 12) * new; x[7] = min(dur[i], 12) * (SET[P[k - 1]] == 0); x[8] = min(dur[j], 12) * (SET[P[k]] == 0); x[9] = min(dur[i], 12) ** 2 / 10; x[10] = (SET[P[k]] == 0) * (SET[P[k - 1]] == 0); x[11] = new * (SET[P[k]] == 0); x[12] = new * (SET[P[k]] == 1); x[13] = 1; x[14 + NAMES.index(P[k])] = 1; x[14 + len(NAMES) + NAMES.index(P[k - 1])] = 1; X.append(x); B.append(e[i])
    return np.array(B), np.array(X)
def label(u, phr, dur, f0, n):
    dur = np.asarray(dur); e = np.r_[0, np.cumsum(dur)] * STEP; P = [q[0] for a in phr for w in a['words'] for q in w['phones']]; W = [i for i, w in enumerate(w for a in phr for w in a['words']) for _ in w['phones']]; m = len(P); ft = (np.arange(len(n)) + .5) * HALF - LATE; quiet = n < SIL
    B, X = onset_rows(u, dur, P, W); a, _ = places(u); t = np.zeros(m); t[1:] = B + X @ np.array(ONSET['w']); loud = np.where(~quiet)[0]; t[0] = max(ft[loud[0]] - HALF / 2, e[a[0]] - .15) if len(loud) else e[a[0]]
    t[0] = min(t[0], t[1] - STEP) if m > 1 else t[0]
    for k in range(1, m): t[k] = max(t[k], t[k - 1] + .015)
    t0 = t.copy(); t1 = np.r_[t[1:], max(ft[loud[-1]] + HALF / 2, t[-1] + STEP) if len(loud) else e[-1]]; pause = [0.] * (W[-1] + 1)
    for k in range(m - 1):
        if W[k] == W[k + 1]: continue
        # before a pause Kokoro holds the symbol of the last phone, so the line puts the start of the next phone too early: look as far as the phone after it
        q = np.where((ft > t0[k] + .03) & (ft < max(t1[k + 1], t0[k + 1] + .05)))[0]; run = 0; best = (0, 0)
        for z in q:
            run = run + 1 if quiet[z] else 0
            if run > best[0]: best = (run, z)
        s1 = ft[best[1]] + HALF / 2; s0 = s1 - best[0] * HALF; need = CLOSED * ((SET[P[k + 1]] == 1) + (SET[P[k]] == 1))
        if best[0] * HALF - need >= PAUSE:
            t1[k] = max(t0[k] + .02, s0 + CLOSED * (SET[P[k]] == 1)); t0[k + 1] = max(t1[k] + PAUSE, s1 - CLOSED * (SET[P[k + 1]] == 1)); t1[k + 1] = max(t1[k + 1], t0[k + 1] + .02); pause[W[k]] = float(t0[k + 1] - t1[k])
    hz = np.where(f0 > VOICED, f0, 0.); med = np.median(hz[hz > 0]) if (hz > 0).any() else 0; hz = np.where(hz > .55 * med, hz, 0.)
    return dict(steps=int(dur.sum()), p=P, w=W, t0=[round(float(v), 4) for v in t0], t1=[round(float(v), 4) for v in t1], pause=[round(v, 4) for v in pause], hz=[round(float(v), 1) for v in hz], en=[round(float(v), 2) for v in n], sym=[[k, int(d)] for (_, _, k), d in zip(u, dur)])
