"""How a voice dies away before a pause: the room of a recording.   python3 tail.py <out.json> name=<glob> ...        python3 tail.py table <out.json> <our names, a prefix>
Frames of 10 ms each 2.5 ms, bands 0.3 to 1 and 1 to 4 kHz. A fall: a frame over -10 dB (0 = 90 % level of the loud frames of the band) after which the level stays under -10 and goes under -25 dB for 100 ms or more.
T: 6 to 60 dB: from the line through the fall between -13 and -28 dB, s for 60 dB. L40, L80, L120: level at this time after the last frame over -10 dB. The noise of the recording (5 % level) is taken away. Of each number: the quickest fifth of the falls of the voice (20 % point).
Too much noise (5 % level over -38 dB): the band is not used."""
import glob, json, os, sys, numpy as np, soundfile as sf; from scipy.signal import resample_poly, butter, sosfilt
FS = 16000; B = {'low': butter(4, [300, 1000], 'band', fs=FS, output='sos'), 'high': butter(4, [1000, 4000], 'band', fs=FS, output='sos')}; HOP = 40; K = ['T', 'L40', 'L80', 'L120']
def read(f): x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = np.gcd(FS, fs); return resample_poly(x, FS // g, fs // g) if fs != FS else x
def falls(x, sos):
    e = np.convolve(sosfilt(sos, x) ** 2, np.hanning(160) / 80, 'same')[::HOP] + 1e-12; noise = np.percentile(e, 5); top = np.percentile(e[e > e.max() * 1e-3], 90); clean = np.maximum(e - noise, top * 1e-6); L = 10 * np.log10(clean / top); o = []
    if 10 * np.log10(noise / top) > -38: return o, False
    up = np.flatnonzero(L > -10)
    for a, b in zip(up, np.r_[up[1:], len(L)]):
        s = L[a:b]
        if len(s) < 60 or a + 56 > len(L): continue
        low = np.flatnonzero(s < -28)
        if not len(low) or (s[low[0]:low[0] + 30] > -25).any() or low[0] > 160: continue
        k = np.flatnonzero(s < -13)[0]; n = low[0] - k
        T = 60 / max(1e-3, -np.polyfit(np.arange(n + 1) * .0025, s[k:low[0] + 1], 1)[0]) if n > 1 else 60 / ((s[k] - s[low[0]]) / .0025) if n else .01
        o.append([T, *(max(-45, s[int(t / 2.5)]) for t in (40, 80, 120))])
    return o, True
def voice(files):
    r = {}
    for b, sos in B.items():
        q = [falls(read(f), sos) for f in files]; v = np.array([x for o, _ in q for x in o]); ok = np.mean([k for _, k in q]); r[b] = dict(n=len(v), quiet=round(float(ok), 2), **{k: round(float(np.percentile(v[:, j], 20)), 3) for j, k in enumerate(K)}) if len(v) >= 12 else dict(n=len(v), quiet=round(float(ok), 2))
    return r
if __name__ == '__main__':
    if sys.argv[1] == 'table':
        J = json.load(open(sys.argv[2])); P = tuple(sys.argv[3].split(',')); O = [n for n in J if n.startswith(P)]; N = [n for n in J if n not in O]; S = [n for n in N if n[0] in 'ahd' or n == 'l-lj']
        for b in B:
            for k in K:
                g = lambda Q: np.array([J[n][b][k] for n in Q if k in J[n][b]]); print('%-5s %-5s' % (b, k), ' | '.join('%s %d: ' % (t, len(g(Q))) + ' / '.join('%.2f' % v for v in np.percentile(g(Q), [0, 10, 50, 90, 100])) for t, Q in (('all', N), ('studio', S), ('home', [n for n in N if n not in S]))))
                print('            ', '  '.join('%s %s (%d over)' % (n, J[n][b].get(k), (g(N) > J[n][b].get(k, 99)).sum()) for n in O))
    else:
        out = sys.argv[1]; J = json.load(open(out)) if os.path.exists(out) else {}
        for a in sys.argv[2:]:
            n, g = a.split('=', 1); F = sorted(glob.glob(g)); J[n] = voice([F[int(i)] for i in np.linspace(0, len(F) - 1, min(60, len(F)))]); print(n, len(F), J[n], flush=True)
        json.dump(J, open(out, 'w'), indent=0)
