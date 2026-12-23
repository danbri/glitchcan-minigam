"""Times and pitch of the recordings as targets: for each sentence the length of each phone (s), the pause after each word (s), and four pitch values for each syllable (semitones over 100 Hz).
  python3 pdata.py   (in the scratch folder) -> targets.pkl      Input: ../ctrl/al.json, al.npz (align.py), feats.json (feats.mjs), breaks.json"""
import json, pickle, numpy as np
FR = (.04, .35, .65, .96); SON = 'M N NG L R'.split()
def times(al, br, wi):
    """-> t0, t1 of each phone without small gaps; a gap stays only where br says so"""
    P = [a for a in al if a[2] >= 0]; t = np.array([[a[1][0], a[1][3]] for a in P])
    for k in range(len(t) - 1):
        if not (wi[k] != wi[k + 1] and br[wi[k]]): m = (t[k, 1] + t[k + 1, 0]) / 2; t[k, 1] = t[k + 1, 0] = m
    return t
def rime(syl, ph, t):
    """the voiced part that carries the pitch: the vowel and the sonorants after it"""
    v = syl['v'] if syl['v'] >= 0 else syl['ph'][0]; e = v
    while e + 1 in syl['ph'] and ph[e + 1]['p'] in SON: e += 1
    return t[v, 0], t[e, 1]
def track(g, v):
    """voiced pitch (semitones over 100 Hz) at the middles of the periods, smoothed over 25 ms"""
    d = np.diff(g); k = (v[1:] & v[:-1]) > 0; t = ((g[1:] + g[:-1]) / 2)[k]; f = 12 * np.log2(1 / d[k] / 100); f = np.array([np.median(f[max(0, i - 2):i + 3]) if abs(f[i] - np.median(f[max(0, i - 2):i + 3])) > 1.5 else f[i] for i in range(len(f))])
    w = np.exp(-.5 * ((t[:, None] - t[None]) / .008) ** 2); return t, (w @ f) / w.sum(1), f
def anchors(a, b): return a + (b - a) * np.array(FR)
if __name__ == '__main__':
    A = json.load(open('../ctrl/al.json')); G = np.load('../ctrl/al.npz'); F = json.load(open('feats.json')); B = json.load(open('breaks.json')); o = {}; E = []
    for i, f in F.items():
        wi = [p['w'] for p in f['ph']]; t = times(A[i], B[i], wi); g, v = G[i + '|g'], G[i + '|v']; tt, ff, raw = track(g, v); y = np.zeros((len(f['syl']), 4)); ok = np.zeros((len(f['syl']), 4)); T = []
        for k, s in enumerate(f['syl']): q = anchors(*rime(s, f['ph'], t)); T.append(q); y[k] = np.interp(q, tt, ff); ok[k] = [np.abs(tt - z).min() < .02 for z in q]
        T = np.concatenate(T); c = np.interp(tt, T, y.reshape(-1)); E.append(ff - c); br = np.array([0.] * len(B[i]))
        for k in range(len(t) - 1):
            if wi[k] != wi[k + 1] and B[i][wi[k]]: br[wi[k]] = t[k + 1, 0] - t[k, 1]
        o[i] = dict(t=t, pause=br, y=y, ok=ok)
    E = np.concatenate(E); print(len(o), 'voiced pitch against lines through the four values: RMS error %.2f st, p90 |e| %.2f' % (np.sqrt(np.mean(E ** 2)), np.percentile(np.abs(E), 90)), 'share of pitch values with voice near: %.2f' % np.mean(np.concatenate([q['ok'].reshape(-1) for q in o.values()]))); pickle.dump(o, open('targets.pkl', 'wb'))
