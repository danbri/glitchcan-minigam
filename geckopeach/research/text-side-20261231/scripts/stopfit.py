"""The stops from the picture that the network T makes: when the mouth opens and how hard it was shut.
  python3 stopfit.py <out.json> <net.npz of T> <pitch shift> <folder of parts.py pics> [first file for the test, default the last quarter]
The goal: the stops of the teacher's sound with our lengths (pics-*.stops.json). The start: the table of the same rows. Then two straight lines (least squares with a small penalty), for sounds with and without voice.
Numbers of a stop, from the level of the bands over 1.5 kHz in the picture (dB, straight lines between the frames, each 2.5 ms): where it rises most in 12.5 ms, and how much; the level at that place; the length; the table."""
import glob, json, sys; import os; H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../text-20261229/scripts', H + '/../../natural-20261222/speakers']
import numpy as np; from tnet import load, pictures, inputs, MU, SD; from feat import loadpics; from mdata import table; from stops import guess
import synth
HZ = np.argmax(np.asarray(synth.melbank(512, 40)), 0) * 31.25 if np.asarray(synth.melbank(512, 40)).shape[1] == 40 else np.argmax(np.asarray(synth.melbank(512, 40)), 1) * 31.25; HI = HZ >= 1500; GRID, WIDE = .0025, 5
def seen(pic, t0, t1):
    """rise (dB) and its place (s after t0), level there (dB)"""
    e = 10 * np.log10((10 ** ((pic * SD + MU)[:, HI] / 10)).sum(1) + 1e-7); t = np.arange(t0 - .01, t1 + .02, GRID); v = np.interp(t / .01, np.arange(len(e)), e); g = v[WIDE:] - v[:-WIDE]; k = int(np.argmax(g)); s = max(1e-9, g[k])
    b = g[max(0, k - 2):k + 3]; w = np.maximum(b - .5 * s, 0); c = max(0, k - 2) + float((w * np.arange(len(b))).sum() / w.sum()) if w.sum() > 0 else k
    return g[k], t[0] + (c + WIDE / 2) * GRID - t0, v[k]
def numbers(T, r, s): o, z = guess(T, r[2], r[3], r[5]); return [1, o * 100, r[5] * 10, s[1] * 100, s[0] / 10, s[2] / 10, z / 10, np.clip(s[1] * 100, 0, r[5] * 100) * min(max(s[0] / 10, 0), 2), min(o, r[5]) * 100 * min(max(s[0] / 10, 0), 2)]
def fit(X, Y): A = X.T @ X + np.eye(X.shape[1]) * .3; return np.linalg.solve(A, X.T @ Y)
ABOUT = 'When the mouth opens after P T K B D G CH JH and how hard it was shut: a table and straight lines, made by geckopeach/research/text-side-20261231/scripts/stopfit.py from speech of Kokoro-82M (Apache-2.0), a synthetic voice. No sound of Kokoro is here.'
if __name__ == '__main__':
    out, net, sh, d, *z = sys.argv[1:]; P, ab = load(net); F = sorted(glob.glob(d + '/pics-*.xz')); cut = int(z[0]) if z else max(1, len(F) * 3 // 4); R, S = [], []
    for n, f in enumerate(F):
        D = loadpics(f); O = pictures(P, {i: inputs(q, q['dur'], float(sh))[:2] for i, q in D.items()}, ab)
        for r in json.load(open(f[:-3] + '.stops.json')):
            if r[0] in O: R.append(r + [n]); q = D[r[0]]; S.append(seen(O[r[0]].astype(float), q['t0'][r[1]], q['t1'][r[1]]))
    tr = np.array([r[-1] < cut for r in R]); T = table([(r[2], r[3], r[4] and r[7] >= 12, *r[5:8]) for r, t in zip(R, tr) if t]); J = json.load(open(os.environ['OLD']))['releases']; ok = np.array([r[4] for r in R]); a = np.array([r[6] for r in R]); h = np.array([r[7] for r in R]); X = np.array([numbers(T, r, s) for r, s in zip(R, S)]); vo = np.array([r[2] in ('B', 'D', 'G', 'JH') for r in R]); C = {}
    o1, z1 = np.array([guess(T, r[2], r[3], r[5]) for r in R]).T; o0, z0 = np.array([guess(J, r[2], r[3], r[5]) for r in R]).T; o2, z2 = np.zeros(len(R)), np.zeros(len(R))
    for v in (0, 1): m = vo == v; C['open' + str(v)] = fit(X[m & tr & ok], 100 * a[m & tr & ok]).round(4).tolist(); C['depth' + str(v)] = fit(X[m & tr], h[m & tr] / 10).round(4).tolist(); o2[m] = X[m] @ C['open' + str(v)] / 100; z2[m] = np.clip(10 * X[m] @ C['depth' + str(v)], 0, 40)
    L = np.array([r[5] for r in R]); o2 = np.clip(o2, .012, np.maximum(.012, L - .002)); te = ~tr
    for n, o, z in (('the page today', o0, z0), ('its table', o1, z1), ('with the picture', o2, z2)): m = te & ok; e = 1e3 * (o - a)[m]; print('%-18s stops %d  time: mean %+.1f, middle error %.1f, over 10 ms %.0f %%  depth: mean %+.1f, error %.1f dB' % (n, te.sum(), e.mean(), np.median(np.abs(e)), 100 * np.mean(np.abs(e) > 10), (z - h)[te].mean(), np.abs(z - h)[te].mean()))
    b = int(np.argmax(HI)); json.dump(dict(about=ABOUT, table=T, lines=C, band=b, mean=MU[b:].round(3).tolist(), spread=SD[b:].round(3).tolist()), open(out, 'w'), separators=(',', ':'))
