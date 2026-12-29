"""The FORM of the irregular voice, not only its amount. Always at the same loudness (dB under the loud part of the sentence).
  python3 form.py <out.json> <name>=<folder of wav and json> ... (name+= for our own voices, 11 ms late); slt and clb come from their recordings by themselves.
wild: share of the frames that are more irregular (1 to 4 kHz) than 95 % of the frames of the most irregular woman. cpp: peak of the pitch in the cepstrum, dB.
unvoiced: per 100 vowels, L, R, W, Y and nasals in the middle of a sentence: places of 50 ms or more without a pitch. tremble: melody (semitones) and loudness (dB) from 5 to 20 Hz inside voiced parts of 250 ms or more.
follow: correlation of the period changes (less the mean of 9) at 1 to 5 periods. A value under 0 at 1 and over 0 at 2 = short and long periods in turn (rough)."""
import glob, json, os, sys
os.environ.setdefault('OPENBLAS_NUM_THREADS', '1')
import numpy as np, scipy.signal as ss, soundfile as sf, parselmouth
from multiprocessing import Pool
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); import irregular as I
L = I.L; REF = '/home/user/wt-diff-dl/r3spk/'; BP = ss.butter(2, (5, 20), 'band', fs=200, output='sos')
def one(a):
    f, ph, late = a; tmp = None
    if ph is None: ph = json.load(open(f[:-3] + 'json'))
    ph = [q if isinstance(q, dict) else dict(p=q[0], t0=q[1], t1=q[2]) for q in ph]
    x, fs = sf.read(f); x = x.mean(1) if x.ndim > 1 else x; x = ss.resample_poly(x, 16000, fs) if fs != 16000 else x; x = x / abs(x).max()
    F, S, _, med = I.one((f, late)); ma = ss.sosfiltfilt(ss.butter(4, (80, 1500), 'band', fs=16000, output='sos'), x); e = np.convolve(ma ** 2, np.ones(320) / 320, 'same'); mx = np.percentile(e[::80][e[::80] > e.max() * 1e-3], 95); lev = 10 * np.log10(e / mx + 1e-9)
    fr = [(q[0][2], min(q[0][6], q[0][7])) for q in F]  # loudness, regular part in 1-2 and 2-4 kHz
    irr = [(l, 10 * np.log10(1 / np.clip(c, .02, .9999) - 1)) for l, c in fr]
    # cepstrum: 40 ms windows each 10 ms at voiced sounds
    C = []; w = np.hanning(640); V = [(p['t0'] + late, p['t1'] + late) for p in ph if p['p'] in I.VOICED]; last = max(b for _, b in V)
    for a_, b_ in V:
        for t in np.arange(a_ + .01, b_ - .01, .01):
            i = int(t * 16000)
            if i < 320 or i + 320 > len(x) or lev[i] < -24: continue
            P = 10 * np.log10(abs(np.fft.rfft(x[i - 320:i + 320] * w, 2048)) ** 2 + 1e-10)[:641]; P = np.r_[P, P[-2:0:-1]]; c = abs(np.fft.ifft(P))[:640]; k = np.arange(640) / 10000.
            m = (k >= 1 / 330) & (k <= 1 / 110); z = 20 * np.log10(c + 1e-9); r = (k > .001) & (k < .02); co = np.polyfit(k[r], z[r], 1); C.append((lev[i], float((z - np.polyval(co, k))[m].max())))
    p = parselmouth.Sound(x, 16000).to_pitch_ac(.005, 90., 15, False, .03, .4, .02, .35, .14, 450.); tp, fp = p.xs(), p.selected_array['frequency']
    un = 0; nv = 0
    for a_, b_ in V:
        if b_ > last - .25 or b_ - a_ < .05: continue
        nv += 1; z = fp[(tp >= a_ + .01) & (tp <= b_ - .01)] == 0; r = np.diff(np.flatnonzero(np.r_[True, ~z, True])) - 1; un += int(r.max() >= 10) if len(z) else 0
    T = []; j = np.flatnonzero(np.diff(np.r_[0, (fp > 0).astype(int), 0]))
    for a_, b_ in zip(j[::2], j[1::2]):
        if b_ - a_ < 50 or tp[b_ - 1] > last - .1: continue
        s = 12 * np.log2(fp[a_:b_] / 100)
        if abs(np.diff(s)).max() > 3: continue
        l = lev[np.clip((tp[a_:b_] * 16000).astype(int), 0, len(lev) - 1)]; cut = slice(6, -6); T.append((float(np.median(l)), *[float(np.sqrt(np.mean(ss.sosfiltfilt(BP, y - y.mean())[cut] ** 2))) for y in (s, l)], b_ - a_))
    G = []
    for s in S:
        if len(s) < 24: continue
        d = 100 * np.log(s[:, 0]); k = np.ones(9) / 9; d = (d - np.convolve(d, k, 'same'))[4:-4]; g = s[:, 2]; g = (g - np.convolve(g, k, 'same'))[4:-4]; ok = s[4:-4, 1] > .5; lv = s[4:-4, 4]
        if ok.mean() < .9: continue
        d = np.clip(d, -12, 12)
        for wk, sel in enumerate((lv > -8, lv <= -8)):
            for m in range(6):
                u = sel[m:] & sel[:len(sel) - m]; G.append((wk, m, float((d[m:] * d[:len(d) - m])[u].sum()), float((g[m:] * g[:len(g) - m])[u].sum()), int(u.sum())))
    return irr, C, (un, nv), T, G
if __name__ == '__main__':
    out = sys.argv[1]; O = json.load(open(out)) if os.path.exists(out) else {}; J = {}
    for s in ('slt', 'clb'): R = json.load(open(REF + s + '/ref/ref.json'))[3::9]; J[s] = [(REF + s + '/wav/' + r['wav'], r['phones'], 0.) for r in R]
    for s in sys.argv[2:]: n, d = s.split('=', 1); J[n.rstrip('+')] = [(f, None, .011 if n.endswith('+') else 0.) for f in sorted(glob.glob(d + '/*.wav'))]
    with Pool(2) as pool: D = {n: pool.map(one, j) for n, j in J.items()}
    W = ['heart', 'slt', 'clb']; irr = {n: np.array([q for r in D[n] for q in r[0]]) for n in D}; at = lambda A, b: A[(A[:, 0] >= L[b][0]) & (A[:, 0] < L[b][1]), 1]; top = [max(np.percentile(at(irr[w], b), 95) for w in W) for b in range(4)]
    for n in D:
        C = np.array([q for r in D[n] for q in r[1]]); T = np.array([q for r in D[n] for q in r[3]]); G = [q for r in D[n] for q in r[4]]; o = O[n] = dict(texts=len(D[n]))
        o['wild'] = [round(float((at(irr[n], b) > top[b]).mean()), 3) for b in range(4)]; o['spread'] = [[round(float(v), 1) for v in np.percentile(at(irr[n], b), (10, 50, 90))] for b in range(4)]
        o['cpp'] = [round(float(np.median(at(C, b))), 2) for b in range(4)] + [round(float(np.median(C[(C[:, 0] < -18), 1])), 2)]
        u = np.sum([r[2] for r in D[n]], 0); o['unvoiced'] = [round(100 * float(u[0] / u[1]), 1), int(u[1])]
        o['tremble'] = {('loud', 'weak')[k]: [round(float(np.sqrt(np.average(T[m, i] ** 2, weights=T[m, 3]))), 3) if m.sum() > 4 else None for i in (1, 2)] + [int(m.sum())] for k, m in enumerate((T[:, 0] > np.median(T[:, 0]), T[:, 0] <= np.median(T[:, 0])))}
        for wk, nm in enumerate(('loud', 'weak')):
            for c, k in ((2, 'follow'), (3, 'follow_strength')):
                v = [sum(g[c] for g in G if g[:2] == (wk, m)) / max(1, sum(g[4] for g in G if g[:2] == (wk, m))) for m in range(6)]; o.setdefault(k, {})[nm] = [round(v[m] / v[0], 2) for m in range(1, 6)] + [round(v[0] ** .5, 2)]
        print('%-10s' % n, json.dumps(o), flush=True)
    json.dump(O, open(out, 'w'), indent=0)
