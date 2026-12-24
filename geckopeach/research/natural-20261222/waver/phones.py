"""The same questions with phone labels (one aligner for people and machines: men-20261222/scripts/prep.py align), so that no choice of the program about "voiced" can favour a voice.
  python3 phones.py <folder with ref.json> ...
What is left after a parabola in short windows: 80 ms inside a vowel (p80, l80, e80, f80) and 150 ms inside vowels with M N NG L R W Y (p150, l150, e150). p = pitch (semitones), l = level (dB), e = mel spectrum without its level (dB), f = three formants (%).
All values are smoothed first (Gaussian, SD 7 ms). Mean over the windows; *90 = the worst tenth of the windows.
con: pitch in voiced consonants of the mouth (B D G V DH Z ZH JH) against the straight line between the vowels round them, RMS, semitones; con3 = share of these consonants that are more than 3 semitones off; dip = level there against the line, dB."""
import sys, os, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import waver as W, numpy as np, parselmouth
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); S = V | set('M N NG L R W Y'.split()); O = set('B D G V DH Z ZH JH'.split()); D = .005
def runs(x):
    return W.periods(x, .035, 4)
def para(y, n):
    """residual RMS of each window of n steps after a parabola"""
    t = np.linspace(-1, 1, n); A = np.stack([np.ones(n), t, t * t], 1); P = np.eye(n) - A @ np.linalg.pinv(A); y = y.reshape(len(y), -1); return [float(np.sqrt(np.mean((P @ y[a:a + n]) ** 2))) for a in range(0, len(y) - n + 1, 2)]
KEYS = 'p80 p80_90 p150 p150_90 l80 l80_90 l150 l150_90 e80 e80_90 e150 e150_90 f80 con con3 dip'.split()
def sentence(x, ph):
    q = {k: [] for k in 'p80 p150 l80 l150 e80 e150 f80 con dip'.split()}; R, m = runs(x); F = parselmouth.Sound(x, W.FS).to_formant_burg(D, 5, 5000, .0125, 50); C = []
    for r in R:
        t = np.arange(r[0, 0], r[-1, 0], D)
        if len(t) < 6: continue
        st = W.smooth(np.interp(t, r[:, 0], -12 * np.log2(r[:, 1] * 100)), .007); lv = W.smooth(np.interp(t, r[:, 0], r[:, 2]), .007); E = W.spectra(x, r); E = W.smooth(np.stack([np.interp(t, r[:, 0], E[:, k]) for k in range(E.shape[1])], 1), .007); C.append((t, st, lv))
        def go(a, b, n, s, form=False):
            i = (t >= a) & (t <= b)
            if i.sum() < n: return
            q['p' + s] += para(st[i], n); q['l' + s] += para(lv[i], n); q['e' + s] += para(E[i], n)
            if form:
                f = np.array([[F.get_value_at_time(k, z) for k in (1, 2, 3)] for z in t[i]])
                if np.isfinite(f).all(): q['f80'] += para(W.smooth(100 * np.log(f), .007), n)
        k = 0
        while k < len(ph):
            if ph[k]['p'] in V: go(ph[k]['t0'] + .01, ph[k]['t1'] - .01, 16, '80', True)
            if ph[k]['p'] in S:
                j = k
                while j + 1 < len(ph) and ph[j + 1]['p'] in S and ph[j + 1]['t0'] - ph[j]['t1'] < .01: j += 1
                if k == 0 or ph[k - 1]['p'] not in S or ph[k]['t0'] - ph[k - 1]['t1'] >= .01: go(ph[k]['t0'] + .01, ph[j]['t1'] - .01, 30, '150')
            k += 1
    if C:
        T, P, L = (np.concatenate([c[k] for c in C]) for k in range(3)); at = lambda a, b, y: np.median(y[(T >= a) & (T <= b)]) if ((T >= a) & (T <= b)).sum() > 1 else np.nan
        for a, c, b in zip(ph, ph[1:], ph[2:]):
            if c['p'] in O and a['p'] in S and b['p'] in S and b['t0'] - a['t1'] < .2:
                i = (T >= c['t0'] + .005) & (T <= c['t1'] - .005); u = [(at(a['t1'] - .035, a['t1'] - .01, y), at(b['t0'] + .01, b['t0'] + .035, y)) for y in (P, L)]
                if i.sum() < 3 or not np.isfinite(u).all(): continue
                w = np.clip((T[i] - a['t1']) / (b['t0'] - a['t1']), 0, 1); d = P[i] - (u[0][0] * (1 - w) + u[0][1] * w); q['con'].append(d[np.argmax(np.abs(d))]); q['dip'].append(np.min(L[i] - (u[1][0] * (1 - w) + u[1][1] * w)))
    return q
def table(d):
    J = json.load(open(d + '/ref.json')); return [sentence(W.load(f"{d}/{r['wav']}"), r['phones']) for r in J]
def line(Q):
    Z = {k: np.concatenate([np.array(q[k], float) for q in Q]) if Q else np.zeros(0) for k in Q[0]}; o = []
    for k in 'p80 p150 l80 l150 e80 e150'.split(): o += [Z[k].mean(), np.percentile(Z[k], 90)] if len(Z[k]) else [np.nan] * 2
    return np.array(o + [Z['f80'].mean(), np.sqrt(np.mean(Z['con'] ** 2)), np.mean(np.abs(Z['con']) > 3), Z['dip'].mean()]), len(Z['con'])
if __name__ == '__main__':
    rng = np.random.default_rng(0); print('%-10s %3s %4s ' % ('', 'n', 'cons') + ' '.join('%10s' % k for k in KEYS)); js = {}
    for d in sys.argv[1:]:
        Q = table(d.rstrip('/')); v, n = line(Q); B = np.array([line([Q[i] for i in rng.integers(0, len(Q), len(Q))])[0] for _ in range(200)]); js[os.path.basename(d.rstrip('/'))] = [v.tolist(), np.nanstd(B, 0).tolist()]
        print('%-10s %3d %4d ' % (os.path.basename(d.rstrip('/')), len(Q), n) + ' '.join('%5.2f+-%.2f' % p for p in zip(v, np.nanstd(B, 0))), flush=True)
