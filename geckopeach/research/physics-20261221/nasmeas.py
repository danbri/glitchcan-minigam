"""Murmur spectra: median band level (dB re the utterance's vowel level) in the middle of /m/ and /n/, and /m/ minus /n/.
python3 nasmeas.py name=dir ...   (dirs with ref.json; bdl = the ceiling-ref.py directory)"""
import json, sys
import numpy as np, soundfile as sf
B = [(100, 400), (400, 700), (700, 1000), (1000, 1300), (1300, 1700), (1700, 2200), (2200, 3000), (3000, 4000)]
V = set('AA AE AH AO EH ER IH IY UH UW EY OW AY'.split())
def lev(x, fs, t):
    a = int((t - .016) * fs); w = x[max(a, 0):a + int(.032 * fs)]; w = w * np.hanning(len(w)); p = np.abs(np.fft.rfft(w, 2048)) ** 2; f = np.fft.rfftfreq(2048, 1 / fs)
    return np.array([10 * np.log10(p[(f >= l) & (f < h)].sum() + 1e-12) for l, h in B]), 10 * np.log10(p.sum() + 1e-12)
print('bands Hz', B)
for a in sys.argv[1:]:
    n, d = a.split('='); R = {'M': [], 'N': []}
    for r in json.load(open(d + '/ref.json')):
        x, fs = sf.read(f"{d}/{r['wav']}"); vl = np.median([lev(x, fs, (p['t0'] + p['t1']) / 2)[1] for p in r['phones'] if p['p'] in V])
        for p in r['phones']:
            if p['p'] in R and p['t1'] - p['t0'] >= .04: R[p['p']].append(lev(x, fs, (p['t0'] + p['t1']) / 2)[0] - vl)
    M, N = (np.array(R[k]) for k in 'MN'); g = np.random.default_rng(0)
    se = np.std([np.median(M[g.integers(0, len(M), len(M))], 0) - np.median(N[g.integers(0, len(N), len(N))], 0) for _ in range(300)], 0)
    print(f'{n:5s} /m/ n={len(M)}', *(f'{x:.0f}' for x in np.median(M, 0)), f'| /n/ n={len(N)}', *(f'{x:.0f}' for x in np.median(N, 0)), '| m-n', *(f'{x:+.0f}' for x in np.median(M, 0) - np.median(N, 0)), '| SE', *(f'{x:.1f}' for x in se))
