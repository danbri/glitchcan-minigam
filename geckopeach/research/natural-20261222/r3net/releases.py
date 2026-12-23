"""Release instants of the stops and affricates.   python3 releases.py <data-r.pkl> <out.pkl> <table.json>
In the data: from the recording (burst.py: rise over 1.5 kHz) -> d['rel'] = [[closed from, release, voiced, depth dB]] (rise of 6 dB or more); three more features (release()). The table for text: phone -> class (key(): phone before, phone after, stress, first of a word; or only the phone after) -> [depth in dB, a, b], release = a + b * length after the start of the phone; depth = median rise of the class; from the training sentences only."""
import sys, json, pickle, numpy as np
STOPS = 'P T K B D G CH JH DX'.split(); VOICEDST = 'B D G JH DX'.split()
def nextclass(p):
    if p == '_': return '_'
    return 'S' if p in STOPS else 'N' if p in ('M', 'N', 'NG') else 'G' if p in ('L', 'R', 'W', 'Y') else 'F' if p in 'F V TH DH S Z SH ZH HH'.split() else 'V'
def prevclass(p): return 'V' if p in ('R', 'W', 'Y') else nextclass(p)  # a tap comes after a vowel or R
# Class of a stop: phone before, phone after, stress of its syllable, first phone of a word. Only from text: src/net-voice.js releases() has the same.
def key(al, k, st, ini): return prevclass(al[k - 1][0] if k else '_') + nextclass(al[k + 1][0] if k + 1 < len(al) else '_') + str(int(st)) + str(int(ini))
def release(rel, n):
    """three features at 100 Hz: before a release in its closure, after a release (30 ms decay), depth of this closure / 40 dB"""
    t = np.arange(n) * .01; f = np.zeros((n, 3), np.float32)
    for a, r, _, h in rel: m = (t >= a) & (t < r); f[m, 0] = np.exp(-(r - t[m]) / .03); f[m, 2] = h / 40; m = t >= r; f[m, 1] = np.exp(-(t[m] - r) / .03)
    return f
if __name__ == '__main__':
    import burst as b
    D = b.D; assert sys.argv[1].endswith('data-r.pkl'); U = json.load(open('/home/user/wt-diff-dl/ctrl/usable.json')); te = open('/home/user/wt-diff-dl/t20.txt').read().split(); va = [i for i in U if i in D and i not in te][-20:]; R = {}; n = m = 0
    for i, d in D.items():
        x = d['x'].astype(float); e = b.env(x); al = d['al']; rel = []
        for k, (p, t, _) in enumerate(al):
            if p not in STOPS: continue
            z = b.rel(e, t[0], t[3], 5); t1 = al[k + 1][1][0] if k + 1 < len(al) else t[3]; ok = z is not None and z[0] >= 6 and z[1] / 1000 - t[0] > .008; m += 1; n += ok
            if ok: rel.append([t[0], z[1] / 1000, float(p in VOICEDST), round(float(min(z[0], 40)), 1)])
            if i not in te and i not in va: F = d['flt'][min(len(d['idx']) - 1, int((t[0] + t1) / 2 * 100))]; R.setdefault('D' if p == 'DX' else p, []).append((key(al, k, F[15], F[17]), ok and z[0] >= 12, t1 - t[0], z[1] / 1000 - t[0] if z else 0, min(z[0], 40) if z else 0))
        D[i] = {**d, 'rel': rel, 'flt': np.concatenate([d['flt'], release(rel, len(d['idx']))], 1)}
    T = {}; res = []; dep = []
    for p, v in R.items():
        K = np.array([q[0] for q in v]); A = np.array([q[1:] for q in v], float); T[p] = {}
        def est(m, up, w):  # shrunk to the wider class: depth = median; place = its line
            n = m.sum(); r = m & (A[:, 0] > 0); h = (np.median(A[m, 3]) * n + w * up[0]) / (n + w); c = np.linalg.lstsq(np.c_[np.ones(r.sum()), A[r, 1]], A[r, 2], rcond=None)[0] if r.sum() >= 25 else np.array(up[1:]) + ([np.median(A[r, 2] - up[1] - up[2] * A[r, 1]) * r.sum() / (r.sum() + 5), 0] if r.any() else 0); return [h, *c]
        al_ = est(np.ones(len(v), bool), [0, 0, .5], 0); nx = np.array([q[1] for q in K]); N = {c: est(nx == c, al_, 5) if (nx == c).any() else al_ for c in 'VGNFS_'}; T[p] = {c: q for c, q in N.items()}
        for k in sorted(set(K)):
            if (K == k).sum() >= 6: T[p][k] = est(K == k, N[k[1]], 5)
        for k, a in zip(K, A):
            q = T[p].get(k, T[p][k[1]]); dep.append(abs(a[3] - q[0]))
            if a[0] and q[0] >= 6: res.append(abs(a[2] - q[1] - q[2] * a[1]))
        T[p] = {k: [round(float(q[0]), 1), round(float(q[1]), 4), round(float(q[2]), 4)] for k, q in T[p].items()}
    print('stops', m, 'with a release', n, '; table: median error of the place %.0f ms, 80 %% under %.0f ms; of the depth %.0f dB, 80 %% under %.0f dB; classes %d' % (1000 * np.median(res), 1000 * np.percentile(res, 80), np.median(dep), np.percentile(dep, 80), sum(len(v) for v in T.values()))); json.dump(T, open(sys.argv[3], 'w'), separators=(',', ':')); pickle.dump(D, open(sys.argv[2], 'wb')); print(json.dumps(T['D']))
