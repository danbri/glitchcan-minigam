"""python3 near.py <cache.pkl of read.py> <key.json>: A melody in the sound against the mean of the readers, B spread and words outside all readers, C times. 20 sentences and the 18 clips."""
import json, pickle, sys, numpy as np; from lib import TEN
O = pickle.load(open(sys.argv[1], 'rb')); Q = json.load(open(sys.argv[2]))['questions']; IDS = sorted({k[2] for k in O if k[0] == 'real'}); rms = lambda v: float(np.sqrt(np.nanmean(np.square(v)))); W = np.nanmedian
SEX = dict(w='clb eey ljm lnh slt'.split(), m='aew ahw bdl jmk rms'.split()); NORM = {}
for r in TEN: v = np.concatenate([O['real', r, i]['f0'][1] for i in IDS]); v = v[np.isfinite(v)]; m = np.median(v); v = v[np.abs(v - m) < 9]; NORM[r] = (m, v.std())
WIDE = {p: np.median([NORM[r][1] for r in SEX[p]]) for p in 'wm'}; print('spread of a usual reader', {p: round(float(v), 2) for p, v in WIDE.items()})
def let(o): k = [n for n, c in enumerate(o['s']) if c != '|']; return o['t'][k]
def curve(o, t, norm=None):
    a, f = o['f0']; k = np.clip(np.round(t / .005).astype(int), 0, len(f) - 1); y = f[k].copy(); 
    if norm: y = (y - norm[0]); y[np.abs(y) > 9] = np.nan; y = y / norm[1]
    return y
def words(o): s = o['s']; c = np.cumsum([x == '|' for x in s]); return [[n for n in range(len(s)) if c[n] == w and s[n] != '|'] for w in range(c[-1] + 1)]
def height(o, y, t): # mean pitch of each word over its letters, 30 ms more at each side
    return np.array([np.nanmean(v) if np.isfinite(v := y[(t >= o['t'][k[0]] - .03) & (t <= o['t'][k[-1]] + .06)]).sum() >= 4 else np.nan for k in words(o)])
def study(get, ids, p):
    R = {}
    for i in ids:
        o = get(i); tc = let(o); g = np.arange(tc[0], tc[-1] + .05, .01); y = curve(o, g); A = np.array([curve(O['real', r, i], np.interp(g, np.r_[tc, tc[-1] + .1], np.r_[let(O['real', r, i]), let(O['real', r, i])[-1] + .1]), NORM[r]) for r in TEN]); n = np.isfinite(A).sum(0); z = np.where(n >= 6, np.nanmean(A, 0), np.nan); u = np.linspace(0, 1, len(g)); h = height(o, y, g); H = np.array([height(o, a, g) for a in A]) * WIDE[p]
        s = [(v := let(O['real', r, i]), (v - v[0]) / (v[-1] - v[0]))[1] for r in TEN]; S = np.array(s) * (tc[-1] - tc[0]); R[i] = dict(y=y, z=z, A=A, u=u, h=h, H=H, t=tc - tc[0], S=S)
    return R
def show(name, R, p):
    ids = list(R); w = WIDE[p]; C = lambda f: np.array([np.nanmean(np.concatenate([f(q)[(q['u'] >= b / 12) & (q['u'] <= (b + 1) / 12)] for q in R.values()])) for b in range(12)]); ce = lambda y: y - np.nanmean(y)
    cy, cz = C(lambda q: ce(q['y'])), C(lambda q: ce(np.where(np.isfinite(q['y']), q['z'], np.nan))); x = (np.arange(12) + .5) / 12; a, b, c, e, D = [], [], [], [], []
    for q in R.values(): k = np.isfinite(q['y']) & np.isfinite(q['z']); y, z = ce(q['y'][k]), ce(q['z'][k]); a.append(np.corrcoef(y, z)[0, 1]); y2, z2 = ce(y - np.interp(q['u'][k], x, cy)), ce(z - np.interp(q['u'][k], x, cz)); b.append(np.corrcoef(y2, z2)[0, 1] if len(R) > 5 else np.nan); c.append(np.polyfit(z2, y2, 1)[0] / w if len(R) > 5 else np.nan); D.append(rms(y - z * w)); e.append(np.ptp(np.percentile(y, [5, 95])))
    h = np.concatenate([q['h'] - np.nanmean(q['h']) for q in R.values()]); H = np.concatenate([(q['H'] - np.nanmean(q['H'], 1, keepdims=True)) for q in R.values()], 1); ok = np.isfinite(h) & (np.isfinite(H).sum(0) >= 8); out = (h > np.nanmax(H, 0)) | (h < np.nanmin(H, 0)); lo = []
    for j in range(10): G = np.delete(H, j, 0); k2 = np.isfinite(H[j]) & (np.isfinite(G).sum(0) >= 8); lo.append(((H[j] > np.nanmax(G, 0)) | (H[j] < np.nanmin(G, 0)))[k2].mean())
    T = np.array([rms(q['t'] - q['S'].mean(0)) for q in R.values()]) * 1e3; L = np.array([rms(np.diff(q['t']) - np.diff(q['S'].mean(0))) for q in R.values()]) * 1e3; one = np.array([np.mean([rms(q['S'][j] - np.delete(q['S'], j, 0).mean(0)) for j in range(10)]) for q in R.values()]) * 1e3
    rr = np.mean([[np.ptp(np.nanpercentile(q['A'][j] * w, [5, 95])) for j in range(10)] for q in R.values()], 0)
    print(f'{name:9s} r {np.mean(a):.2f} ({np.std(a) / len(a) ** .5:.2f}) lowest {min(a):.2f} | without the common slide r {np.mean(b):.2f}, size against the mean x {np.mean(c):.2f} | RMS {np.mean(D):.2f} st | width 5-95 % {np.mean(e):.1f} st, readers {np.median(rr):.1f} ({rr.min():.1f} to {rr.max():.1f}) | words outside all ten {100 * out[ok].mean():.0f} % of {ok.sum()}, one reader outside the other nine {100 * np.mean(lo):.0f} % | letters RMS {T.mean():.0f} ms (one reader {one.mean():.0f}), steps {L.mean():.0f} ms'); return a, T
for p in 'wm':
    for k in 'TMR': show(p + ' ' + k + ' 20', study(lambda i: O[p, k, i], IDS, p), p)
# one real reader against the mean of the other nine, in the same way
E = {}
for q in Q:
    p = q['person'][0]; i = q['sentence']
    for k in 'TMR': a, t = show(f"q{q['question']} {k}", study(lambda i: O['clip', k, i], [i], p), p)
B = []
for r in TEN:
    for i in IDS:
        o = O['real', r, i]; tc = let(o); g = np.arange(tc[0], tc[-1] + .05, .01); y = curve(o, g, NORM[r]); A = np.array([curve(O['real', s, i], np.interp(g, tc, let(O['real', s, i])), NORM[s]) for s in TEN if s != r]); z = np.where(np.isfinite(A).sum(0) >= 6, np.nanmean(A, 0), np.nan); k = np.isfinite(y) & np.isfinite(z); B.append(np.corrcoef(y[k], z[k])[0, 1])
print('one real reader against the mean of the other nine: r %.2f' % np.mean(B), {r: round(float(np.mean(B[20 * n:20 * n + 20])), 2) for n, r in enumerate(TEN)})
