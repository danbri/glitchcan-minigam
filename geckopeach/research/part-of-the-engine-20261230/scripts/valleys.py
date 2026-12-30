"""Is the error at the harmonics or between them? 64 ms windows, voiced vowels and L R W Y M N NG, dB, minus the same number for our own sound with another noise.
  python3 valleys.py <person.pkl> <folder <arm>/<noise>/<id>.wav> <arm,arm> <id,id>"""
import pickle, sys, numpy as np, soundfile as sf
from scipy.ndimage import maximum_filter1d
P, W, ARMS, IDS = sys.argv[1:]; D = pickle.load(open(P, 'rb'))['D']; SET = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW L R W Y M N NG'.split()); B = [0, 300, 600, 1000, 1700, 2700, 4000, 7000]; w = np.hanning(1025)[:-1]; hz = np.arange(513) * 15.625
def spec(y, n): y = np.pad(y, (512, 2048))[: n + 1536]; j = np.arange(0, n - 1024, 160); return 20 * np.log10(np.abs(np.fft.rfft(y[j[:, None] + 512 + np.arange(1024)] * w, axis=1)) + 1e-3), (j + 512) / 16000
O = {}
for i in IDS.split(','):
    d = D[i]; n = int(d['dur'] * 16000); X, t = spec(-d['x'], n); t0 = np.array([a[1][0] for a in d['al']]); k = np.array([a[0] in SET for a in d['al']])[np.clip(np.searchsorted(t0, t, side='right') - 1, 0, len(t0) - 1)]; g, v = d['gci'], d['vo'] > 0; q = np.clip(np.searchsorted(g, t), 1, len(g) - 1); ok = k & v[q] & (np.diff(g)[q - 1] < .016)
    def add(arm, who, Y, Z):
        E = Y - Z; f0 = 1 / np.diff(g)[q - 1]; r = maximum_filter1d(Z, 9, axis=1); peak = Z > r - 6; valley = Z < r - 12
        for m, part in ((peak, 'at'), (valley, 'between')):
            for b in range(7): c = (hz >= B[b]) & (hz < B[b + 1]); z = m[ok][:, c]; e = E[ok][:, c][z]; o = O.setdefault((arm, who, part), np.zeros((7, 4))); o[b] += [np.abs(e).sum(), e.sum(), z.sum(), z.size]
    for a in ARMS.split(','):
        own = spec(sf.read(f'{W}/{a}/7/{i}.wav')[0], n)[0]
        for s in (99, 1, 2, 3): Y = spec(sf.read(f'{W}/{a}/{s}/{i}.wav')[0], n)[0]; add(a, 'teacher', Y, X); add(a, 'own', Y, own)
print('kHz', [f'{a / 1000:g}-{b / 1000:g}' for a, b in zip(B, B[1:])]); print('part of the points: at', (O[ARMS.split(',')[0], 'teacher', 'at'][:, 2] / O[ARMS.split(',')[0], 'teacher', 'at'][:, 3]).round(2), 'between', (O[ARMS.split(',')[0], 'teacher', 'between'][:, 2] / O[ARMS.split(',')[0], 'teacher', 'between'][:, 3]).round(2))
for a in ARMS.split(','):
    for p in ('at', 'between'): t, o = O[a, 'teacher', p], O[a, 'own', p]; print('%-4s %-8s' % (a, p), 'distance', (t[:, 0] / t[:, 2]).round(1), 'own noise', (o[:, 0] / o[:, 2]).round(1), 'signed', (t[:, 1] / t[:, 2]).round(1))
