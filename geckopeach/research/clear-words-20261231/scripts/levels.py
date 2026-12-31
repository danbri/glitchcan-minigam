"""Levels of the sounds at 48 kHz.   python3 levels.py <out.json> <folder of say.mjs> <teacher pkl of say.py,...:folder of its 24 kHz sounds> <name> ...
For each kind of sound and band: dB of the mean power against the level of the active parts (70 Hz to 7.2 kHz) of the sentence, mean over the sounds. The middle part of a sound (12 ms away from its borders, whole if short). `burst`: the strongest 10 ms in the last 50 ms of P T K and the first 20 ms after them, over 1 kHz.
Prints each name and then its difference to the teacher."""
import glob, json, os, pickle, sys, numpy as np, soundfile as sf; from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../natural-20261222/ear/scripts'); from norm import active, BAND; from scipy.signal import fftconvolve
out, d, te, *N = sys.argv[1:]; pk, s24 = te.split(':'); P = {}; [P.update(pickle.load(open(f, 'rb'))) for f in pk.split(',')]
E = [100, 1000, 2500, 5000, 7300, 10000, 12000, 14000]; BN = ['0.1-1', '1-2.5', '2.5-5', '5-7.3', '7.3-10', '10-12', '12-14', '2.5-7']
SORT = {**{p: 'hiss' for p in 'S SH F TH'.split()}, 'CH': 'CH', 'HH': 'HH', **{p: 'burst' for p in 'P T K'.split()}, **{p: 'voiced hiss' for p in 'V DH Z ZH'.split()}, **{p: 'nose' for p in 'M N NG'.split()}, **{p: 'L R W Y' for p in 'L R W Y'.split()}, 'B': 'B D G', 'D': 'B D G', 'G': 'B D G', 'JH': 'JH', 'DX': 'B D G'}
def powers(x, a, b):
    n = max(b - a, 480); a = max(0, (a + b - n) // 2); y = x[a:a + n]; y = y * np.hanning(len(y)) * np.sqrt(8 / 3); X = np.abs(np.fft.rfft(y, 8192 if n < 8192 else None)) ** 2; f = np.fft.rfftfreq(max(8192, len(y)) if n < 8192 else len(y), 1 / 48000); g = 2 / (len(f) * 2 - 2) / len(y); return [g * X[(f >= u) & (f < v)].sum() + 1e-12 for u, v in [*zip(E, E[1:]), (2500, 7000)]]
def one(x, fs, seg):
    if fs != 48000: x = resample_poly(x, 48000 // fs, 1)
    y = fftconvolve(resample_poly(x, 1, 3), BAND, 'same'); r = active(y)[1]; x = x / r; o = {}
    for k, (p, t0, t1) in enumerate(seg):
        s = SORT.get(p, 'vowel'); a, b = int(t0 * 48000), int(t1 * 48000)
        if s == 'burst':
            best = max(([powers(x, q, q + 480) for q in range(max(0, b - 2400), min(b + 960, len(x) - 480), 240)] or [[1e-12] * 8]), key=lambda v: sum(v[1:5])); o.setdefault('burst', []).append(best); o.setdefault('burst ' + p, []).append(best); continue
        m = min(576, (b - a) // 4); v = powers(x, a + m, b - m); o.setdefault(s, []).append(v)
        if s == 'hiss': o.setdefault(p, []).append(v)
    return o
R = {}
for n in ['teacher', *N]:
    A = {}
    for i in P:
        if n == 'teacher': x, fs = sf.read(f'{s24}/{i}.wav'); seg = list(zip(P[i]['p'], P[i]['t0'], P[i]['t1']))
        else:
            f = f'{d}/{n}48/{i}.wav'
            if not os.path.exists(f): continue
            x, fs = sf.read(f); seg = [s[:3] for s in json.load(open(f'{d}/times/{i}.json'))]
        for k, v in one(x, fs, seg).items(): A.setdefault(k, []).extend(v)
    R[n] = {k: [round(float(v), 2) for v in (10 * np.log10(np.array(A[k]))).mean(0)] + [len(A[k])] for k in sorted(A)}
json.dump(R, open(out, 'w'), indent=0)
for n in R:
    print(f'\n{n}' + (' minus teacher' if n != 'teacher' else ', dB') + '\n| sounds | ' + ' | '.join(BN) + ' | number |\n|' + '---|' * 10)
    for k, v in R[n].items(): print(f'| {k} | ' + ' | '.join('%+.1f' % (v[b] - (R['teacher'][k][b] if n != 'teacher' else 0)) for b in range(8)) + f' | {v[8]} |')
