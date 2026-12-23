"""Pitch movement heard in the sound: SD and p5-p95 range (semitones) of the pitch that YIN (epochs.py) finds, the same for recordings and for our sounds.
  python3 pitchsd.py --rec <n>  -> pitch-range.json (training sentences only: mean, 10th and 90th percentile of groups of 20 and of single sentences)     python3 pitchsd.py <folder> ..."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, json, glob, numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../diff/scripts'); import epochs as E
def mv(p): x, fs = sf.read(p); x = resample_poly(x, 1, fs // 16000) if fs != 16000 else x; f = E.yin(x); f = 12 * np.log2(f[f > 0] / 100); return [np.median(f), f.std(), np.percentile(f, 95) - np.percentile(f, 5)]
if __name__ == '__main__':
    if sys.argv[1] == '--rec':
        te = open('../t20.txt').read().split() + open('v20.txt').read().split(); I = [i for i in json.load(open('feats.json')) if i not in te]; rng = np.random.default_rng(1); I = [I[k] for k in rng.choice(len(I), int(sys.argv[2]), False)]; S = np.array([mv(f'../bdl400/{i}.wav') for i in I]); B = np.array([S[rng.choice(len(S), 20, False)].mean(0) for _ in range(5000)]); q = lambda v: np.percentile(v, [10, 90], 0)[:, 1:].round(2).tolist()
        json.dump(dict(n=len(I), mean=S.mean(0).round(2).tolist(), groups=q(B), single=q(S)), open('pitch-range.json', 'w')); print(open('pitch-range.json').read())
    else:
        r = json.load(open('pitch-range.json')) if os.path.exists('pitch-range.json') else {}; print('recordings (training)', r)
        for d in sys.argv[1:]: S = np.array([mv(p) for p in sorted(glob.glob(d + '/*.wav'))]); m, s = S.mean(0), S.std(0, ddof=1) / len(S) ** .5; print('%-20s n %d  median %.1f  SD %.2f +- %.2f  range %.2f +- %.2f' % (d[-20:], len(S), m[0], m[1], s[1], m[2], s[2]), flush=True)
