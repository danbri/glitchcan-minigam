"""Voice and noise in vowels, by band and by place in the period (0 = closing). dB against the voice under 1 kHz.   python3 balance.py <folder of parts.mjs> [out.json]"""
import sys, json, glob, os, numpy as np
from scipy.signal import butter, sosfiltfilt
FS = 48000; LAG = 256 + 24; B = [(0, 1000), (1000, 2500), (2500, 4500), (4500, 7500)]; NP = 10
SOS = [butter(4, [max(a, 40), b], 'band', fs=FS, output='sos') for a, b in B]; VOWEL = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
O = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.json')):
    v, p, r, i = os.path.basename(f)[:-5].split('-'); q = json.load(open(f)); y = np.fromfile(f[:-4] + 'f32', np.float32).reshape(2, -1).astype(float); g = np.array(q['gci']); a = q['logA']; P = np.array([[x[1], x[2]] for x in q['phones'] if x[0] in VOWEL]); acc = O.setdefault((v, p, r), [])
    E = np.array([[sosfiltfilt(s, x) ** 2 for s in SOS] for x in y])  # row, band, time
    C = np.concatenate([np.zeros((2, 4, 1)), np.cumsum(E, 2)], 2)
    for k in range(len(g) - 1):
        T = g[k + 1] - g[k]
        if T > .022 or a[k] < -2 or not ((P[:, 0] < g[k]) & (P[:, 1] > g[k + 1])).any(): continue
        e = np.round((g[k] + T * (np.arange(NP + 1) - .5) / NP) * FS + LAG).astype(int)
        if e[-1] >= C.shape[2]: continue
        acc.append(np.diff(C[:, :, e], axis=2) / np.diff(e))
R = {}
for w in sorted(O):
    m = np.mean(O[w], 0); ref = m[0, 0].mean(); d = lambda x: 10 * np.log10(np.maximum(x, 1e-15) / ref); R['-'.join(w)] = dict(periods=len(O[w]), level=10 * np.log10(ref), voice=d(m[0]).round(1).tolist(), noise=d(m[1]).round(1).tolist())
    print('%-14s n %4d level %6.1f | voice mean' % ('-'.join(w), len(O[w]), 10 * np.log10(ref)), ' '.join('%6.1f' % x for x in d(m[0].mean(1))[1:]), '| noise mean', ' '.join('%6.1f' % x for x in d(m[1].mean(1))[1:]), '| voice at closing', ' '.join('%6.1f' % x for x in d(m[0][:, :2].max(1))[2:]), '| noise closing, middle', ' '.join('%6.1f %6.1f' % (d(m[1][b, 0]), d(m[1][b, 5:7].mean())) for b in (2, 3)))
if len(sys.argv) > 2: json.dump(R, open(sys.argv[2], 'w'), indent=1)
