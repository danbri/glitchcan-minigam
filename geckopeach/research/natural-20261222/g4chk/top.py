"""Level of the vowels in high bands against 0 to 1 kHz, dB, minus the first folder, paired by text.   python3 top.py <folder of join/say.mjs> ..."""
import json, sys, numpy as np, soundfile as sf
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); w = np.hanning(1024); f = np.fft.rfftfreq(1024, 1 / 48000); B = ((2500, 4000), (5000, 6500), (8000, 10000), (11000, 14000), (11000, 16000), (16000, 23000))
def lev(d):
    o = {}
    for i, q in json.load(open(d + '/info.json')).items():
        x, fs = sf.read(f'{d}/{i}.wav'); A = [np.abs(np.fft.rfft(x[j:j + 1024] * w)) ** 2 for p, a, b in q['phones'] if p in VOW and b - a > .05 for j in range(int((a + .02) * fs), int((b - .02) * fs) - 1024, 480)]; A = np.mean(A, 0); g = lambda a, b: A[(f >= a) & (f < b)].sum(); o[i] = np.array([10 * np.log10(g(a, b) / g(0, 1000)) for a, b in B])
    return o
print('kHz', *('%g-%g' % (a / 1e3, b / 1e3) for a, b in B)); R = lev(sys.argv[1])
for d in sys.argv[1:]: v = lev(d); k = sorted(set(v) & set(R)); D = np.array([v[i] - R[i] for i in k]); print('%-12s n %d' % (d.split('/')[-1], len(k)), ' '.join('%.1f' % x for x in np.mean([v[i] for i in k], 0)), '| minus the first', ' '.join('%+.1f(%.1f)' % z for z in zip(D.mean(0), D.std(0, ddof=1) / len(k) ** .5)))
