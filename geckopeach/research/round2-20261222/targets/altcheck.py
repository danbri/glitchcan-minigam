"""Second tracker as a check on real voices, where the truth is not known:  python3 -I altcheck.py <dir with ref.json + WAV> [n]
Praat Burg (5 formants to 5000 Hz, 25 ms) without continuity against track.py, at every frame of the vowels and /l r w y/. With truth.json (engine) the same numbers show what a disagreement means."""
import json, os, sys
import numpy as np, parselmouth, soundfile as sf
sys.dont_write_bytecode = True; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import track as T, measure as M
for d in sys.argv[2:]:
    E, G = [], []
    for r in json.load(open(d + '/ref.json'))[:int(sys.argv[1])]:
        x, fs = sf.read(f"{d}/{r['id']}.wav"); fm = parselmouth.Sound(x, fs).to_formant_burg(.004, 5, 5000, .025, 50); P = [p for p in r['phones'] if p['p'] in M.SON]
        for p, (t, F) in zip(P, T.track(x, [(p['t0'], p['t1']) for p in P])): E += [[np.log(F[j, k] / fm.get_value_at_time(k + 1, u)) for k in range(3)] for j, u in enumerate(t)]; G += [p['p']] * len(t)
    E = np.array(E); G = np.array(G); print(os.path.basename(d))
    for n, k in [('vowels', ~np.isin(G, M.GL))] + [(q, G == q) for q in M.GL]: e = E[k]; print(f'  {n:7}{len(e):6}', '  '.join(f'F{j + 1} median {100 * np.nanmedian(e[:, j]):+5.1f} |.| {100 * np.nanmedian(np.abs(e[:, j])):4.1f} over 15%: {100 * np.nanmean(np.abs(e[:, j]) > .15):4.1f}' for j in range(3)))
