"""Data of the network for several speakers: load.py, only sentences up to b0148, the releases of the stops (as ../r3net/releases.py), and the pitch feature relative to each speaker.
  python3 mdata.py      writes r3spk/rel.pkl {id: [[closed from, release, voiced, depth dB]]}, r3spk/spk-shift.json, tables/<speaker>.json and tables/all.json (releases from text; training sentences only)
  D, tr, va, te = mdata()     tr, va, te: {speaker: ids}. flt has 26 values; flt[:, 12] is moved so that each speaker's median is that of bdl."""
import sys, os, json, pickle, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../r3net']
from scipy.signal import butter, sosfiltfilt
from releases import STOPS, VOICEDST, key, release
from load import load
S_ = '/home/user/wt-diff-dl/r3spk/'; SPK = ['bdl', 'rms', 'slt', 'clb']; LAST = 'b0148'
SOS = butter(4, 1500, 'highpass', fs=16000, output='sos'); _w = np.hanning(50)[1:-1]; _w /= _w.sum()
def env(x): return 10 * np.log10(np.convolve(sosfiltfilt(SOS, x) ** 2, _w, 'same')[::16] + 1e-8)  # burst.py
def rise(e, t0, t1, lim=5):
    a, b = int(t0 * 1000), min(int(t1 * 1000) + lim, len(e) - 40); r = [(e[k:k + 5].mean() - e[max(0, k - 7):k - 1].mean(), k) for k in range(max(a + 5, 8), b)]; return max(r) if r else None
def rels(d):
    """releases of one sentence and the rows for the table"""
    e = env(d['x'].astype(float)); al = d['al']; rel, rows = [], []
    for k, (p, t, _) in enumerate(al):
        if p not in STOPS: continue
        z = rise(e, t[0], t[3]); t1 = al[k + 1][1][0] if k + 1 < len(al) else t[3]; ok = z is not None and z[0] >= 6 and z[1] / 1000 - t[0] > .008
        if ok: rel.append([t[0], z[1] / 1000, float(p in VOICEDST), round(float(min(z[0], 40)), 1)])
        F = d['flt'][min(len(d['idx']) - 1, int((t[0] + t1) / 2 * 100))]; rows.append(('D' if p == 'DX' else p, key(al, k, F[15], F[17]), ok and z[0] >= 12, t1 - t[0], z[1] / 1000 - t[0] if z else 0, min(z[0], 40) if z else 0))
    return rel, rows
def table(rows):
    """as in releases.py: phone -> class -> [depth dB, a, b]"""
    R = {}; [R.setdefault(p, []).append(q) for p, *q in rows]; T = {}
    for p, v in R.items():
        K = np.array([q[0] for q in v]); A = np.array([q[1:] for q in v], float)
        def est(m, up, w):
            n = m.sum(); r = m & (A[:, 0] > 0); h = (np.median(A[m, 3]) * n + w * up[0]) / (n + w); c = np.linalg.lstsq(np.c_[np.ones(r.sum()), A[r, 1]], A[r, 2], rcond=None)[0] if r.sum() >= 25 else np.array(up[1:]) + ([np.median(A[r, 2] - up[1] - up[2] * A[r, 1]) * r.sum() / (r.sum() + 5), 0] if r.any() else 0); return [h, *c]
        al_ = est(np.ones(len(v), bool), [0, 0, .5], 0); nx = np.array([q[1] for q in K]); N = {c: est(nx == c, al_, 5) if (nx == c).any() else al_ for c in 'VGNFS_'}; T[p] = dict(N)
        for k in sorted(set(K)):
            if (K == k).sum() >= 6: T[p][k] = est(K == k, N[k[1]], 5)
        T[p] = {k: [round(float(q[0]), 1), round(float(q[1]), 4), round(float(q[2]), 4)] for k, q in T[p].items()}
    return T
def mdata(spk=SPK):
    R = pickle.load(open(S_ + 'rel.pkl', 'rb')); sh = json.load(open(S_ + 'spk-shift.json')); D, tr, va, te = load(spk); D = {i: d for i, d in D.items() if i[4:] <= LAST}
    for i, d in D.items(): f = d['flt'].copy(); f[:, 12] -= sh[i[:3]]; d.update(rel=R[i], flt=np.concatenate([f, release(R[i], len(f))], 1).astype(np.float32)); d.pop('prw', 0); d.pop('gci0', 0)
    q = lambda w, s: [i for i in D if i[:3] == s and D[i]['split'] == w]; return D, {s: q('train', s) for s in spk}, {s: q('V', s) for s in spk}, {s: q('T20', s) for s in spk}
if __name__ == '__main__':
    R, med, rows = {}, {}, {}; os.makedirs(H + '/tables', exist_ok=True)
    for s in SPK:
        D, tr, va, te = load([s]); D = {i: d for i, d in D.items() if i[4:] <= LAST}; T = [i for i in D if D[i]['split'] == 'train']; rows[s] = []
        for i, d in D.items(): R[i], w = rels(d); rows[s] += w if D[i]['split'] == 'train' else []
        med[s] = float(np.median(np.concatenate([D[i]['flt'][:, 12] for i in T]))); json.dump(table(rows[s]), open(H + f'/tables/{s}.json', 'w'), separators=(',', ':')); A = np.array([q[5] for q in rows[s]]); print(s, len(T), 'training sentences, %.1f min' % (sum(D[i]['dur'] for i in T) / 60), 'pitch median %.1f Hz' % (120 * np.exp(.25 * med[s])), 'stops', len(A), 'with a release %.0f %%, median depth %.1f dB' % (100 * np.mean(A >= 6), np.median(A)), flush=True)
    json.dump({s: med[s] - med['bdl'] for s in SPK}, open(S_ + 'spk-shift.json', 'w')); json.dump(table(sum(rows.values(), [])), open(H + '/tables/all.json', 'w'), separators=(',', ':')); pickle.dump(R, open(S_ + 'rel.pkl', 'wb'))
    O = pickle.load(open('/home/user/wt-diff-dl/r3net/data-rel2.pkl', 'rb')); same = [np.shape(O[i]['rel']) == np.shape(R[i]) and np.allclose(O[i]['rel'], R[i]) for i in O if i in R]; print('bdl: releases equal to those of k8 in', sum(same), 'of', len(same))
