"""Look inside the fine form of the voiced sounds of `heard`, which has the closings of the teacher. Methods of natural-20261222/plansound/lack.py (split, voiced).
  python3 form.py <person.pkl of inputs.py> <ids.json> <folder of heard> <out folder> <name>
irregular: our sound with the teacher's irregular part (what changes from period to period, breath);  phase, size: ours with the teacher's phases or sizes of each frame of two periods;  cut: only cut and added again;
T-irregular, T-phase, T-size: the teacher with OUR part;  regular: the teacher's regular part alone, no irregular part"""
import os, sys; os.environ.update(JAX_PLATFORMS='cpu', OPENBLAS_NUM_THREADS='1'); H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/plansound')
import json, pickle, numpy as np, soundfile as sf, librosa, tempfile, lack as L
T = tempfile.mktemp('.wav')
D = pickle.load(open(sys.argv[1], 'rb')); D = D.get('D', D); K = []
for i in json.load(open(sys.argv[2])):
    d = D[i]; g, v = d['gci'], d['vo'] > 0; x = L.sosfiltfilt(L.lp, d['x'].astype(float)); y, fs = sf.read(f'{sys.argv[3]}/{i}.flac'); sf.write(T, librosa.resample(y, orig_sr=fs, target_sr=16000, res_type='soxr_hq'), 16000, subtype='FLOAT'); y, k = L.load(T, x); K.append(k); (xr, xi), (yr, yi) = L.split(x, g, v), L.split(y, g, v); w = lambda b, m, p: L.voiced(b, x if m == 'x' or p == 'x' else y, g, v, m, p)[0]
    V = lambda b, m, p: L.voiced(x, y, g, v, m, p)[0] * 1. if b == 'x' else (lambda r, w0: r - x * (1 - w0) + y * (1 - w0))(*L.voiced(x, y, g, v, m, p))
    O = {'teacher': x, 'heard': y, 'cut': V('y', 'y', 'y'), 'irregular': yr + xi, 'phase': V('y', 'y', 'x'), 'size': V('y', 'x', 'y'), 'both': V('y', 'x', 'x'), 'T-irregular': xr + yi, 'T-phase': V('x', 'x', 'y'), 'T-size': V('x', 'y', 'x'), 'regular': xr}
    for n, s in O.items(): f = f'{sys.argv[4]}/{sys.argv[5]}-{n}'; os.makedirs(f, exist_ok=True); sf.write(f'{f}/{i}.flac', np.clip(s / np.sqrt((s ** 2).mean()) * .05, -.99, .99), 16000)
os.remove(T); print(sys.argv[5], len(K), 'delay, samples', np.median(K))
