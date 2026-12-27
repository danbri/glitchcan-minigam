"""Level of S and SH against the vowels (200 to 4000 Hz) up to 7.8 kHz, voices and recordings of ARCTIC, dB; over 8 kHz the live voices are the only comparison (no recording in our store goes there).   python3 hiss16.py <folder of say.mjs>[,<folder> ...] ..."""
import sys, json, pickle, numpy as np, soundfile as sf
B = ((1000, 3000), (3000, 5000), (5000, 6500), (6500, 7800), (500, 7800)); VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split()); print('%-22s' % '', ' '.join('%5.1f' % (b / 1000) for _, b in B[:4]), '  0.5 to 7.8')
def go(n, R):
    P = {'S': [], 'SH': [], 'v': []}
    for x, fs, ph in R:
        m = int(.0213 * fs); w = np.hanning(m) / np.sqrt(np.sum(np.hanning(m) ** 2) * fs)
        for p, a, b in ph:
            k = 'S' if p in 'SZ' else 'SH' if p in ('SH', 'CH', 'JH', 'ZH') else 'v' if p in VO else None
            if k: P[k] += [np.interp(np.arange(100, 7900, 50), np.fft.rfftfreq(m, 1 / fs), np.abs(np.fft.rfft(x[j:j + m] * w)) ** 2) for j in range(int(a * fs), int(b * fs) - m // 2, fs // 100) if j + m <= len(x)]
    F = np.arange(100, 7900, 50); q = lambda k, a, b: np.mean(P[k], 0)[(F >= a) & (F < b)].sum(); r = q('v', 200, 4000)
    for k in ('S', 'SH'): print('%-22s' % (n[:18] + ' ' + k), ' '.join('%5.1f' % (10 * np.log10(q(k, a, b) / r)) for a, b in B), ' n frames', len(P[k]))
for a in sys.argv[1:]: go(a.split(',')[0].split('/')[-1], [(*sf.read(f'{d}/{i}.wav'), q['phones']) for d in a.split(',') for i, q in json.load(open(d + '/info.json')).items()])
for s in ('bdl', 'rms', 'slt', 'clb'): D = pickle.load(open(f'/home/user/wt-diff-dl/r3spk/data/{s}.pkl', 'rb')); go('rec ' + s, [(d['x'].astype(float), 16000, [(p, t[0], t[-1]) for p, t, _ in d['al']]) for d in list(D.values())[:200] if d['split'] == 'train'])
