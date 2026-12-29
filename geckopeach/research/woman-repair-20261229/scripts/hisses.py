"""Level of each hiss against the vowels (dB, middle value), and where the loudest part of SH and S is.
  python3 hisses.py <out.json> <folder with one folder of wav and json for each voice (say.mjs, heart.py)> <voices ...>      slt and clb (recordings, 16 kHz) are added
Level: 1 to 7.5 kHz, the energy of the sound against the mean energy of all vowels (all bands) of the same voice, as ../../woman-picture-20261229/scripts/hiss.py.
CH, JH, T, K, P: the loudest 30 ms, because the first part is the closure. centre: middle of the energy from 1 to 7.5 kHz, Hz."""
import json, glob, os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); D = '/home/user/wt-diff-dl/r3spk/'; K = 'S Z SH ZH CH JH F TH T K P'.split(); PEAK = 'CH JH T K P'.split(); hp = butter(6, [1000, 7500], 'bp', fs=16000, output='sos')
def add(A, f, ph, late):
    x, fs = sf.read(f); x = x.mean(1) if x.ndim > 1 else x; x = resample_poly(x, 16000, fs) if fs != 16000 else x; h = sosfiltfilt(hp, x); ph = [(q['p'], q['t0'], q['t1']) if isinstance(q, dict) else tuple(q[:3]) for q in ph]
    A['vowels'] += [x[int((a + late) * 16000):int((b + late) * 16000)] for p, a, b in ph if p in V]
    for p, a, b in ph:
        s = h[int((a + late) * 16000):int((b + late) * 16000)]
        if p in K and len(s) > 480:
            e = np.convolve(s ** 2, np.ones(480) / 480, 'valid').max() if p in PEAK else (s ** 2).mean(); P = abs(np.fft.rfft(s * np.hanning(len(s)))) ** 2; A.setdefault(p, []).append((10 * np.log10(e + 1e-12), (P * np.fft.rfftfreq(len(s), 1 / 16000)).sum() / P.sum()))
def level(A): r = 10 * np.log10((np.concatenate(A['vowels']) ** 2).mean()); return {p: [round(float(np.median([l for l, _ in A[p]]) - r), 1), round(float(np.median([c for _, c in A[p]]))), len(A[p])] for p in K if p in A}
if __name__ == '__main__':
    out, d, *N = sys.argv[1:]; O = {}
    for s in ('slt', 'clb'):
        A = dict(vowels=[]); [add(A, D + s + '/wav/' + r['wav'], r['phones'], 0.) for r in json.load(open(D + s + '/ref/ref.json'))[::4]]; O[s] = level(A)
    for n in N: A = dict(vowels=[]); [add(A, f, json.load(open(f[:-3] + 'json')), 0. if n == 'heart' else .011) for f in sorted(glob.glob(f'{d}/{n}/*.wav'))]; O[n] = level(A)
    print('%-10s' % '', *['%14s' % p for p in K]); [print('%-10s' % n, *['%14s' % ('%.1f %4d (%d)' % tuple(o[p]) if p in o else '') for p in K]) for n, o in O.items()]; json.dump(O, open(out, 'w'), indent=1)
