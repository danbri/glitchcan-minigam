"""groups.py <dir> <tag> ...: level and pitch fall in each breath group (sentence) and the inhalations of lungs.mjs output, with the measures of breath.py but at known times."""
import sys, json, glob, numpy as np, parselmouth
from breath import load, db, FS, BANDS
def one(f):
    x = load(f); H = 160; n = len(x) // H; e = db(np.array([np.mean(x[max(0, i * H - 80):i * H + 240] ** 2) for i in range(n)])); p = parselmouth.Sound(np.ascontiguousarray(x), FS).to_pitch_ac(0.01, 60, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, 350)
    f0 = np.nan_to_num(np.array([p.get_value_at_time((i + .5) * .01) or 0 for i in range(n)])); v = (f0 > 0) & (e > np.percentile(e, 95) - 25); sp = db(np.mean(10 ** (e[v] / 10))); B = json.load(open(f[:-4] + '.body.json')); G, I = [], []
    for a, b in B['speech']:
        i = np.arange(round(a * 100), min(n, round(b * 100))); i = i[v[i]]; k = len(i) // 3
        if k >= 20: L = lambda j: np.percentile(e[j], 75); F = lambda j: 12 * np.log2(np.median(f0[j])); G.append((L(i[:k]) - L(i[-k:]), F(i[:k]) - F(i[-k:]), b - a))
    for a, b in B['inhale']:
        w = x[int((a + .08) * FS):int((b - .08) * FS)]; S = np.abs(np.fft.rfft(w * np.hanning(len(w)))) ** 2; q = np.fft.rfftfreq(len(w), 1 / FS); T = S[(q > 150) & (q < 7600)].sum(); I.append([db(np.mean(w ** 2)) - sp, b - a] + [db(S[(q >= i) & (q < j)].sum() / T) for i, j in BANDS])
    return G, I
for t in sys.argv[2:]:
    R = [one(f) for f in sorted(glob.glob(f'{sys.argv[1]}/{t}[0-9]*.wav'))]; G = np.array([g for r in R for g in r[0]]); I = np.array([g for r in R for g in r[1]]); rg = np.random.default_rng(1); se = lambda a: np.std([np.median(a[rg.integers(0, len(a), len(a))]) for _ in range(400)])
    print(t, len(G), 'groups  level fall %.2f +- %.2f dB  pitch fall %.2f +- %.2f st  length %.1f s' % (np.median(G[:, 0]), se(G[:, 0]), np.median(G[:, 1]), se(G[:, 1]), np.median(G[:, 2])), '| inhalations', len(I), np.round(np.median(I, 0), 1) if len(I) else '')
