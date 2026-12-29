"""The spectrum of one kind of sound in steps of 500 Hz, 5 to 13 kHz, dB against the mean power of the vowels (middle value over all sounds of the kind): is there a hole or a peak?
  python3 fine.py <sounds, S,SH,...> <name>=<folder of wav and json> ...      (af_heart and am_michael: name "teacher...", else 11 ms late)"""
import glob, json, sys, numpy as np, soundfile as sf
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); E = np.arange(5000, 13001, 500)
for k in sys.argv[1].split(','):
    print(k, E[:-1])
    for s in sys.argv[2:]:
        n, d = s.split('='); late = 0. if n.startswith('teacher') else .011; A, r = [], []
        for f in glob.glob(d + '/*.wav'):
            x, fs = sf.read(f); P = json.load(open(f[:-3] + 'json')); c = lambda q: x[int((q['t0'] + late) * fs):int((q['t1'] + late) * fs)]; r += [c(q) ** 2 for q in P if q['p'] in V]
            for q in P:
                if (q['p'] == k or k == 'V' and q['p'] in V) and len(y := c(q)) > 1000: w = np.hanning(len(y)); p = np.abs(np.fft.rfft(y * w, 8192 if len(y) <= 8192 else 16384)) ** 2; p = p / (w ** 2).sum() / (2 * (len(p) - 1)) * 2; h = np.fft.rfftfreq(2 * (len(p) - 1), 1 / fs); A.append([10 * np.log10(p[(h >= a) & (h < a + 500)].sum() + 1e-14) for a in E[:-1]])
        print('%-14s' % n, (np.median(A, 0) - 10 * np.log10(np.concatenate(r).mean())).round(0).astype(int).tolist(), len(A))
