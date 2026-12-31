"""python3 equal2.py <folder of apply2.py>/1 <folder of equal2.mjs> <ids>: difference of the sound of JavaScript (8 bits) from Python"""
import sys, numpy as np, soundfile as sf
for i in sys.argv[3].split(','): a = sf.read(f'{sys.argv[1]}/{i}.wav')[0]; v = np.fromfile(f'{sys.argv[2]}/{i}.f32', np.float32)[-len(a):]; g = slice(1600, len(a) - 1600); print(i, '%.1f dB' % (10 * np.log10(((a - v)[g] ** 2).mean() / (a[g] ** 2).mean())))
