"""Size, phase and cover of each period exchanged between two sounds, and a natural pair as the control of the dose (../check.md, tests D and E).
  hybrid(x, y, marks, how): x (n samples, 16 kHz) with one part of y in frames of two periods at the marks (s): size, phase, cover (24 slow curves of the size over the scale of the ear), slowcover (the same through a mean over 70 ms), fine (size without the cover), dose:k (as exchange.py)
  python3 parts2.py pair <work folder of groups> <out folder> <voice[:part]>     the 24 sentences of am_michael with equal times, pitch and energy and the timbre of another voice (part: 0 to 1) -> <out>/<voice>.pkl
  python3 parts2.py ours <work folder of groups> <out.json> <ids>                 tests E and the dose with four noises of ours
  python3 parts2.py natural <work folder of groups> <out.json> <ids> <pair.pkl>    the same exchanges, and the exchange of kinds of sounds, between the two natural voices
  python3 parts2.py table <out.json> <natural.json> ..."""
import json, os, pickle, sys; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); import numpy as np
def ear(f): return 21.4 * np.log10(1 + .00437 * f)
def frames(g, n): g = np.r_[-.01, g[g > 0], g[-1] + .008 * np.arange(1, 400)]; g = np.round(g[g < n / 16000 + .02] * 16000).astype(int) + 800; return [(a, c, b) for a, c, b in zip(g[:-2], g[1:-1], g[2:]) if b - a >= 8 and b < n + 1600]
_P = {}
def project(m):
    """matrix that keeps the 24 slow curves of a spectrum of a frame of m samples"""
    if m not in _P: f = np.fft.rfftfreq(m, 1 / 16000); e = ear(f) / ear(8000); B = np.cos(np.pi * np.arange(24) * e[:, None]); w = 1 / (24.7 * (1 + .00437 * f)); _P[m] = B, np.linalg.solve((B * w[:, None]).T @ B + 1e-3 * w.sum() * np.diag(np.r_[1e-3, np.ones(23)]), (B * w[:, None]).T)
    return _P[m]
def hybrid(x, y, g, how):
    n = len(x); X, Y = np.pad(x, 800), np.pad(y, 800); o, u = np.zeros(len(X)), np.zeros(len(X)); F = [q for q in frames(g, n) if q[2] < len(X)]; S = []
    for a, c, b in F:
        i = np.arange(a, b); w = np.where(i < c, .5 - .5 * np.cos(np.pi * (i - a) / max(c - a, 1)), .5 + .5 * np.cos(np.pi * (i - c) / max(b - c, 1))); h = np.sqrt(w); A, B = np.fft.rfft(X[a:b] * h), np.fft.rfft(Y[a:b] * h); f = 1e-4 * np.sqrt(b - a); S.append((w, h, A, B, np.log(np.abs(A) + f), np.log(np.abs(B) + f)))
    if 'cover' in how or how == 'fine': K = np.stack([project(b - a)[1] @ (s[5] - s[4]) for (a, _, b), s in zip(F, S)]); t = np.array([c for _, c, _ in F]) / 16000
    if how == 'slowcover': K = np.stack([K[np.abs(t - q) <= .035].mean(0) for q in t])
    for j, ((a, c, b), (w, h, A, B, l, m)) in enumerate(zip(F, S)):
        pa, pb = np.angle(A), np.angle(B); v = project(b - a)[0] @ K[j] if 'cover' in how or how == 'fine' else 0
        if how == 'size': Z = np.exp(m + 1j * pa)
        elif how == 'phase': Z = np.exp(l + 1j * pb)
        elif how in ('cover', 'slowcover'): Z = np.exp(l + v + 1j * pa)
        elif how == 'fine': Z = np.exp(m - v + 1j * pa)
        else: k = float(how.split(':')[1]); Z = np.exp((1 - k) * l + k * m + 1j * (pa + k * np.angle(B * np.conj(A))))
        o[a:b] += np.fft.irfft(Z, b - a) * h; u[a:b] += w
    return np.where(u > .01, o / np.maximum(u, .01), X)[800:-800]
HOW = ('size', 'phase', 'cover', 'slowcover', 'fine')
def load(W): from exchange import delay; J, P = json.load(open(f'{W}/in-man/in.json')), pickle.load(open(f'{W}/say/am_michael.pkl', 'rb')); return J, P, delay([f'{W}/s-man/1/{i}.wav' for i in J], [P[i]['x'] for i in J])
def judged(out, i, C, S, near=False):
    R = json.load(open(out)) if os.path.exists(out) else {}; global J_
    if 'J_' not in globals(): sys.path.insert(0, H); import judges; J_ = judges.Utmos(), judges.Nisqa()
    r = R.setdefault(i, {}); n = [c for c in C if c not in r]; X = [S.end(C[c]) for c in n]
    if n: u, q = J_[0](X), J_[1](X); r.update({c: [round(float(a), 4), round(float(b), 4)] for c, a, b in zip(n, u, q)}); json.dump(R, open(out, 'w'))
    print(i, len(n), flush=True)
def pair(W, out, voice):
    sys.path.insert(0, H + '/../../natural-20261222/kokoro'); import scipy.signal as ss; from kok import Kokoro; v, _, k = voice.partition(':'); k = float(k or 1); P = pickle.load(open(f'{W}/say/am_michael.pkl', 'rb')); K = Kokoro('am_michael', threads=2); V = Kokoro(v).pack; own = K.pack; O = {}
    for i, d in P.items():
        u = K.units(d['phrases']); K.pack = own; dur, f, e = K.front(u); y0 = K.sound(u, dur, f, e); K.pack = (1 - k) * own + k * V; y = K.sound(u, dur, f, e); x0 = ss.resample_poly(y0, 2, 3); assert np.abs(x0 - d['x'][:len(x0)].astype(float)).max() < .01, 'the teacher is not the same'; O[i] = ss.resample_poly(y, 2, 3).astype(np.float32)
    pickle.dump(O, open(f'{out}/{voice.replace(":", "-")}.pkl', 'wb')); print(voice, len(O))
def aligned(P, Q):
    """sign and delay of the second voice, equal for all sentences"""
    from exchange import band; C = []
    for i in P: a, b = band(P[i]['x'].astype(float)), band(Q[i].astype(float)); n = min(len(a), len(b)); s = np.sqrt((a[:n] ** 2).sum() * (b[:n] ** 2).sum()); C.append([(a[80:n - 80] * b[80 + k:n - 80 + k]).sum() / s for k in range(-80, 81)])
    m = np.mean(C, 0); k = int(np.argmax(np.abs(m))); print('natural pair: delay %d samples, likeness %+.2f' % (k - 80, m[k])); return k - 80, np.sign(m[k]), abs(m[k])
def ours(W, out, ids):
    from exchange import everything; J, P, late = load(W)
    for i in ids.split(','):
        S = everything(J[i], P[i]['x'], f'{W}/s-man', i, late); g = S.g; C = {'T': S.T}
        for k in (1, 2, 3, 4):
            O = S.O[k]; C[f'O/{k}'] = O
            for h in HOW: C[f'A-{h}/{k}'] = hybrid(O, S.T, g, h); C[f'B-{h}/{k}'] = hybrid(S.T, O, g, h)
            for q in ('.5', '.75'): C[f'A-dose:{q}/{k}'] = hybrid(O, S.T, g, 'dose:' + q)
            C[f'C-size/{k}'] = hybrid(O, S.O[1 + k % 4], g, 'size'); C[f'C-phase/{k}'] = hybrid(O, S.O[1 + k % 4], g, 'phase')
        judged(out, i, C, S)
def natural(W, out, ids, f):
    from exchange import everything, band, active; J, P, late = load(W); Q = pickle.load(open(f, 'rb')); d, s, _ = aligned(P, Q)
    for i in ids.split(','):
        S = everything(J[i], P[i]['x'], f'{W}/s-man', i, late, (1,)); n = S.n; y = np.pad(s * band(Q[i].astype(float)), (100, n + 200))[100 + d:][:n]; y /= active(y)[1]; g = S.g; C = {'T': S.T, 'O/1': y}; rng = np.random.default_rng([int(i[1:]), 5])
        for h in HOW + ('dose:.25', 'dose:.5', 'dose:.75'): C[f'A-{h}/1'] = hybrid(y, S.T, g, h); C[f'B-{h}/1'] = hybrid(S.T, y, g, h) if 'dose' not in h else S.T
        C['A-plain/1'] = (S.T + y) / 2
        for q in ('strong', 'weak', 'nasal', 'change'):
            m, r = S.M[q], S.moved(S.M[q], rng)
            for a, b, w in (('A', y, S.T), ('B', S.T, y)): C[f'{a}-{q}/1'] = S.mix(b, w, m)[0]; C[f'{a}~{q}/1'] = S.mix(b, w, r)[0]
        judged(out, i, {c: v for c, v in C.items() if not (c.startswith('B-dose'))}, S)
def table(*files):
    for f in files:
        R = json.load(open(f)); ids = sorted(R); names = sorted({c.split('/')[0] for c in R[ids[0]]} - {'T'}); v = lambda c, m: np.array([np.mean([x[m] for k, x in R[i].items() if k.split('/')[0] == c]) for i in ids]); se = lambda d: d.std(ddof=1) / len(d) ** .5; T = [v('T', m) for m in (0, 1)]; O = [v('O', m) for m in (0, 1)]; print('\n%s: %d sentences; first voice %.3f %.3f, second %.3f %.3f; loss UTMOS22 %.3f (%.3f) NISQA %.3f (%.3f)' % (os.path.basename(f), len(ids), T[0].mean(), T[1].mean(), O[0].mean(), O[1].mean(), *[q for m in (0, 1) for q in ((T[m] - O[m]).mean(), se(T[m] - O[m]))]))
        for c in names: print('  %-16s' % c, *['%s %+.3f (%.3f), %+4.0f %% of the loss, to the mean of both ends %+.3f (%.3f);' % (n, (v(c, m) - b).mean(), se(v(c, m) - b), 100 * (v(c, m) - b).mean() / (T[m] - O[m]).mean() * (-1 if c[0] == 'B' else 1), (v(c, m) - (T[m] + O[m]) / 2).mean(), se(v(c, m) - (T[m] + O[m]) / 2)) for m, n in enumerate(('UTMOS22', 'NISQA')) for b in [T[m] if c[0] == 'B' else O[m]]])
if __name__ == '__main__': dict(pair=pair, ours=ours, natural=natural, table=table)[sys.argv[1]](*sys.argv[2:])
