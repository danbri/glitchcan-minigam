"""Level of the stops and the hisses against the vowels, dB, 0.6 to 7.5 kHz (vowels: the whole band, mean power). Middle value over all sounds of a kind.
  python3 sounds.py <out.json> <name>=<folder of wav and json> ... (name+= for our own voices, 11 ms late)
mean: over the length of the sound. top: its loudest 8 ms (the release of a stop). b1 to b3: mean in 0.6-1.5, 1.5-3.5, 3.5-7.5 kHz. before: stops with a vowel, L, R, W or Y after them."""
import glob, json, os, sys, numpy as np, soundfile as sf
from scipy.signal import resample_poly, butter, sosfiltfilt
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); K = 'P T K B D G S Z SH CH JH F V TH DH HH'.split(); S = {k: butter(4, b, 'bp', fs=16000, output='sos') for k, b in dict(all=(600, 7500), b1=(600, 1500), b2=(1500, 3500), b3=(3500, 7500)).items()}
def voice(d, late):
    A = {}
    for f in sorted(glob.glob(d + '/*.wav')):
        if not os.path.exists(f[:-3] + 'json'): continue
        x, fs = sf.read(f); x = resample_poly(x, 16000, fs) if fs != 16000 else x; P = json.load(open(f[:-3] + 'json')); y = {k: sosfiltfilt(s, x) ** 2 for k, s in S.items()}; j = lambda a, b: slice(int((a + late) * 16000), int((b + late) * 16000)); r = 10 * np.log10(np.concatenate([x[j(q['t0'], q['t1'])] ** 2 for q in P if q['p'] in V]).mean()); w = np.convolve(y['all'], np.ones(128) / 128, 'same')
        for i, q in enumerate(P):
            if q['p'] in K and q['t1'] - q['t0'] > .015:
                s = j(q['t0'], q['t1'] + (.01 if q['p'] in 'PTKBDG' else 0)); v = [10 * np.log10(y[k][s].mean() + 1e-12) - r for k in S] + [10 * np.log10(w[s].max() + 1e-12) - r]; A.setdefault(q['p'], []).append(v)
                if q['p'] in 'PTKBDG' and i + 1 < len(P) and (P[i + 1]['p'] in V or P[i + 1]['p'] in 'LRWY'): A.setdefault(q['p'] + '+', []).append(v)
    return {k: dict(n=len(v), **{n: round(float(z), 1) for n, z in zip(('mean', 'b1', 'b2', 'b3', 'top'), np.median(np.array(v), 0))}) for k, v in A.items()}
if __name__ == '__main__':
    o = sys.argv[1]; O = json.load(open(o)) if os.path.exists(o) else {}; N = []
    for s in sys.argv[2:]: n, d = s.split('=', 1); O[n.rstrip('+')] = voice(d, .011 if n.endswith('+') else 0.); N.append(n.rstrip('+'))
    json.dump(O, open(o, 'w'), indent=0)
    for k in [q + z for q in 'PTKBDG' for z in ('', '+')] + K[6:]: print('%-3s' % k, ' | '.join('%s' % n[:9] + ' %5.1f (%5.1f %5.1f %5.1f) top %5.1f n %d' % tuple(O[n][k][z] for z in ('mean', 'b1', 'b2', 'b3', 'top', 'n')) if k in O[n] else n[:9] + ' -' for n in N))
