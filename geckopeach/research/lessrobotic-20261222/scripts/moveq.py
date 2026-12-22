"""Fast check of vowel movement with the planner's phone times: F1, F2 change 20-80 % in stressed monophthongs and diphthongs, 80th percentile F2 speed in long vowels.  python3 -I moveq.py <root> <name> ..."""
import json, sys
import numpy as np, parselmouth, soundfile as sf
from scipy.signal import resample_poly
for n in sys.argv[2:]:
    P = json.load(open(f'{sys.argv[1]}/{n}/planned.json')); G = {'m': [], 'd': []}; S = [[], []]
    for i, ph in P.items():
        x, fs = sf.read(f'{sys.argv[1]}/{n}/{i}.wav'); x = resample_poly(x, 1, 3) if fs == 48000 else x; fm = parselmouth.Sound(x, 16000).to_formant_burg(.004, 5, 5000, .025, 50)
        for p in ph:
            du = p['t1'] - p['t0']
            if p['p'][0] not in 'AEIOU' or du < .11: continue
            y = np.log([[fm.get_value_at_time(k, t) for t in np.arange(p['t0'] + .15 * du, p['t0'] + .85 * du, .005)] for k in (1, 2)]); y = np.array([[np.median(r[max(0, a - 2):a + 3]) for a in range(len(r))] for r in y])
            G['d' if p['p'] in ('AY', 'AW', 'OY', 'EY', 'OW') else 'm'].append(100 * np.abs(y[:, -1] - y[:, 0]))
            for k in (0, 1): S[k].append(np.percentile(np.abs([np.polyfit(np.arange(6) * .5, y[k][a:a + 6], 1)[0] * 100 for a in range(len(y[k]) - 5)]), 80))
    print(n, 'mono F1 %.1f F2 %.1f' % tuple(np.nanmedian(G['m'], 0)), 'diph F1 %.1f F2 %.1f' % tuple(np.nanmedian(G['d'], 0)), 'speed F1 %.2f F2 %.2f' % (np.nanmedian(S[0]), np.nanmedian(S[1])), flush=True)
