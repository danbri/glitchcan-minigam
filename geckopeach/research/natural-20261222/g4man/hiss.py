"""Level of S and SH/CH against the vowels, by band up to 14 kHz (the judges hear only up to 8 kHz).  python3 hiss.py <folder with info.json of join/say.mjs> ...   dB against the mean level of the vowels, 200 to 4000 Hz"""
import sys, glob, json, numpy as np, soundfile as sf
B = ((1000, 3000), (3000, 5000), (5000, 6500), (6500, 7800), (7800, 9000), (9000, 11000), (11000, 14000), (14000, 20000)); print('%-26s' % '', ' '.join('%6.1f' % (b / 1000) for _, b in B), ' all')
VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
for d in sys.argv[1:]:
    J = json.load(open(d + '/info.json')); P = {'S': [], 'SH': [], 'v': []}
    for i, r in J.items():
        x, fs = sf.read(f'{d}/{i}.wav'); n = 1024; w = np.hanning(n)
        for p, a, b in r['phones']:
            k = 'S' if p in 'SZ' else 'SH' if p in ('SH', 'CH', 'JH', 'ZH') else 'v' if p in VO else None
            if k: P[k] += [np.abs(np.fft.rfft(x[j:j + n] * w)) ** 2 for j in range(int(a * fs), int(b * fs) - n // 2, 480) if j + n <= len(x)]
    F = np.fft.rfftfreq(n, 1 / fs); q = lambda k, a, b: np.mean(P[k], 0)[(F >= a) & (F < b)].sum(); r = q('v', 200, 4000)
    for k in ('S', 'SH'): print('%-26s' % (d.split('/')[-1][:22] + ' ' + k), ' '.join('%6.1f' % (10 * np.log10(q(k, a, b) / r)) for a, b in B), '%6.1f' % (10 * np.log10(q(k, 500, 20000) / r)))
