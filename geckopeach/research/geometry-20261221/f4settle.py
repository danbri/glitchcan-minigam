"""Burg F1-F5 (Praat, 5 formants to 5000 Hz as bdlform.py, and 6 to 5500 Hz) of the steady vowels of f4settle.mjs against the
closed-form peaks. python3 f4settle.py <dir>"""
import json, sys
import numpy as np, parselmouth
d = sys.argv[1]; P = json.load(open(d + '/peaks.json'))
print('vowel | closed form peaks: Hz(dB re F1) | Burg 5 to 5000: F1-F5 | Burg 6 to 5500')
for v, p in P.items():
    s = parselmouth.Sound(f'{d}/{v}.wav'); o = []
    for n, top in ((5, 5000), (6, 5500)):
        f = s.to_formant_burg(0.004, n, top, 0.025, 50)
        o.append(' '.join('%4.0f' % np.nanmedian([f.get_value_at_time(k, t) for t in np.arange(.2, .4, .004)]) for k in range(1, 6)))
    print(f'{v} |', ' '.join(f"{x['f']}({x['db'] - p[0]['db']:.0f})" for x in p[:6]), '|', o[0], '|', o[1])
