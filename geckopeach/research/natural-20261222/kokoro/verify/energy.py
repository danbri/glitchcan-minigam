"""Is the energy inside Kokoro the level of the sound? Vowel levels of 50 sentences: inside (as rows.py, the goal of the pupil) against the sound (swap.levels).   python3 energy.py"""
import json, os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..'); import numpy as np, soundfile as sf
from swap import levels, kinds, rel; from labels import HALF; from swap import VOW
W = '/home/user/wt-diff-dl/kokoro/'; L = json.load(open(W + 'l50.json')); A = []; B = []; P = []
for i, l in L.items(): x, fs = sf.read(W + f'k50/{i}.wav'); A.append(levels(x, fs, l['p'], l['t0'], l['t1'])); ft = (np.arange(len(l['en'])) + .5) * HALF; e = np.array(l['en']); B.append(np.array([4.343 * e[(ft >= a) & (ft < max(b, a + .0126))].mean() if p in VOW else np.nan for p, a, b in zip(l['p'], l['t0'], l['t1'])])); P.append(l['p'])
ka, kb = kinds(A, P), kinds(B, P); a = np.concatenate([rel(x, p, ka) for x, p in zip(A, P)]); b = np.concatenate([rel(x, p, kb) for x, p in zip(B, P)]); ok = np.isfinite(a) & np.isfinite(b); a, b = a[ok], b[ok]
print('vowels %d; SD in the sound %.2f dB, inside %.2f dB; correlation %.2f; sound = %.2f x inside; RMS of the difference %.2f dB' % (len(a), a.std(), b.std(), np.corrcoef(a, b)[0, 1], np.polyfit(b, a, 1)[0], np.sqrt(np.mean((a - b) ** 2))))
