"""The sounds of the kinds with bdl, before the common level and filter (finish.py of ../real).   python3 make.py     -> W/which/src/<kind><n>.wav, amounts.json"""
from amount import *
S, A = W + 'which/src/', {}
for n, v in P.items():
    i, k = v.get('id'), n[:-1]
    if k == 'P': continue
    a = None; q = phones('bdl', i); x = sound('bdl', i)
    if k == 'R': sf.write(S + n + '.wav', x, 16000, 'FLOAT'); continue
    if k in ('OH', 'OO', 'K'):
        p = {'OH': 'oh', 'OO': 'ours', 'K': 'fit/js'}[k]; y, fs = sf.read(f'{W}which/{p}/{i}.wav'); sf.write(S + n + '.wav', y, fs, 'FLOAT'); continue
    y, _, f = make(i, *((q, curve(x, 16000)) if k == 'HH' else ours(i) if k == 'HO' else other('slt', i)))
    sf.write(S + n + '.wav', y, FS, 'FLOAT'); f.update(distance_dB=round(float(dist(y, x)), 2)) if k == 'HH' else None; f['harmonics_dB'] = round(hnr(y, FS) - hnr(x, 16000), 1); A[n] = {a: (np.round(b, 3).tolist() if not isinstance(b, (int, list)) else b) for a, b in f.items()}; print(n, i, A[n], flush=True)
json.dump(A, open(H + '/amounts.json', 'w'), indent=1)
