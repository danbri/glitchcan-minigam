"""Release instants of the stops and affricates.   python3 releases.py <data-r.pkl> <out.pkl> <table.json>
In the data: from the recording (burst.py: rise of 12 dB or more over 1.5 kHz) -> d['rel'] = [[closed from, release, voiced]]; three more features (release()). The table for text: phone x class of the next phone -> [share with a release, a, b], release = a + b * length after the start of the phone; from the training sentences only."""
import sys, json, pickle, numpy as np
STOPS = 'P T K B D G CH JH DX'.split(); VOICEDST = 'B D G JH DX'.split()
def nextclass(p):
    if p == '_': return '_'
    return 'S' if p in STOPS else 'N' if p in ('M', 'N', 'NG') else 'G' if p in ('L', 'R', 'W', 'Y') else 'F' if p in 'F V TH DH S Z SH ZH HH'.split() else 'V'
def from_table(al, tab, dur):
    """al: [[phone, [t0 ..], ref]] in order; -> [[closed from, release, voiced]]"""
    o = []
    for k, a in enumerate(al):
        p = 'D' if a[0] == 'DX' else a[0]
        if p not in tab: continue
        t0 = a[1][0]; t1 = al[k + 1][1][0] if k + 1 < len(al) else min(dur, a[1][3]); q = tab[p][nextclass(al[k + 1][0]) if k + 1 < len(al) else '_']
        if q[0] >= .5: d = t1 - t0; o.append([t0, t0 + min(max(q[1] + q[2] * d, .012), max(.012, d - .002)), float(p in VOICEDST)])
    return o
def release(rel, n):
    """three features at 100 Hz: before a release in its closure, after a release (30 ms decay), this closure has a release"""
    t = np.arange(n) * .01; f = np.zeros((n, 3), np.float32)
    for a, r, _ in rel: m = (t >= a) & (t < r); f[m, 0] = np.exp(-(r - t[m]) / .03); f[m, 2] = 1; m = t >= r; f[m, 1] = np.exp(-(t[m] - r) / .03)
    return f
if __name__ == '__main__':
    import burst as b
    D = b.D; assert sys.argv[1].endswith('data-r.pkl'); U = json.load(open('/home/user/wt-diff-dl/ctrl/usable.json')); te = open('/home/user/wt-diff-dl/t20.txt').read().split(); va = [i for i in U if i in D and i not in te][-20:]; R = {}; n = m = 0
    for i, d in D.items():
        x = d['x'].astype(float); e = b.env(x); al = d['al']; rel = []
        for k, (p, t, _) in enumerate(al):
            if p not in STOPS: continue
            z = b.rel(e, t[0], t[3], 5); t1 = al[k + 1][1][0] if k + 1 < len(al) else t[3]; ok = z is not None and z[0] >= 12 and z[1] / 1000 - t[0] > .008; m += 1; n += ok
            if ok: rel.append([t[0], z[1] / 1000, float(p in VOICEDST)])
            if i not in te and i not in va: R.setdefault('D' if p == 'DX' else p, {}).setdefault(nextclass(al[k + 1][0]) if k + 1 < len(al) else '_', []).append((ok, t1 - t[0], z[1] / 1000 - t[0] if z else 0))
        D[i] = {**d, 'rel': rel, 'flt': np.concatenate([d['flt'], release(rel, len(d['idx']))], 1)}
    T = {}; res = []
    for p, q in R.items():
        T[p] = {}; al_ = np.array([v for z in q.values() for v in z if v[0]], float); fit = lambda a, w: np.linalg.lstsq(np.c_[np.ones(len(a)), a[:, 1]] , a[:, 2], rcond=None)[0]; g = fit(al_, 1)
        for c in 'VGNFS_':
            a = np.array(q.get(c, []), float).reshape(-1, 3); s = (a[:, 0].sum() + 3 * np.mean([v[0] for z in q.values() for v in z])) / (len(a) + 3); r = a[a[:, 0] > 0]
            if len(r) >= 25: g_ = fit(r, 1)
            else: g_ = g + [np.median(r[:, 2] - g[0] - g[1] * r[:, 1]) * len(r) / (len(r) + 5) if len(r) else 0, 0]
            T[p][c] = [round(float(s), 3), round(float(g_[0]), 4), round(float(g_[1]), 4)]; res += list(np.abs(r[:, 2] - g_[0] - g_[1] * r[:, 1])) if len(r) else []
    print('stops', m, 'with a release', n, '; table: median error of the place %.0f ms, 80 %% under %.0f ms' % (1000 * np.median(res), 1000 * np.percentile(res, 80))); json.dump(T, open(sys.argv[3], 'w')); pickle.dump(D, open(sys.argv[2], 'wb')); print(json.dumps(T['T']))
