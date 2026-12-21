"""F1-F3 (Burg, Praat via parselmouth: 5 formants to 5000 Hz, 25 ms) of the CMU ARCTIC bdl vowels of ref.json at the
vowel middle and as a track, and F4 with the 3-4 kHz level by vowel. python3 bdlform.py <wav dir> <out.json>"""
import json, sys
import numpy as np, parselmouth
from pathlib import Path
ref = json.loads((Path(__file__).parent / '../copysynth-20261220/ref.json').read_text())
V = 'AA AE AH AO EH ER IH IY UH UW EY OW'.split()
rows = []
for r in ref:
    s = parselmouth.Sound(f"{sys.argv[1]}/{r['wav']}")
    fm = s.to_formant_burg(0.004, 5, 5000, 0.025, 50)
    ph = r['phones']
    for i, p in enumerate(ph):
        if p['p'] not in V: continue
        ts = np.arange(p['t0'] + 0.002, p['t1'], 0.004)
        tr = [[round(float(t - p['t0']), 3)] + [fm.get_value_at_time(k, t) for k in (1, 2, 3, 4)] for t in ts]
        m = 0.5 * (p['t0'] + p['t1'])
        mid = [np.nanmedian([fm.get_value_at_time(k, m + d) for d in (-0.008, -0.004, 0, 0.004, 0.008)]) for k in (1, 2, 3, 4)]
        x = s.values[0]; a = int((m - 0.0125) * s.sampling_frequency); w = x[a:a + int(0.025 * s.sampling_frequency)] ; w = w * np.hanning(len(w))
        P = np.abs(np.fft.rfft(w, 4096)) ** 2; f = np.fft.rfftfreq(4096, 1 / s.sampling_frequency)
        lev = [10 * np.log10(P[(f >= lo) & (f < hi)].sum() / P[(f < 8000)].sum()) for lo, hi in ((2000, 2500), (2500, 3000), (3000, 3500), (3500, 4000), (4000, 5000))]
        rows.append(dict(id=r['id'], i=i, p=p['p'], w=p['word'], dur=p['t1'] - p['t0'], mid=[None if np.isnan(v) else round(float(v)) for v in mid], track=[[None if (v is None or np.isnan(v)) else round(float(v), 3) for v in t] for t in tr], lev=[round(float(v), 1) for v in lev]))
json.dump(rows, open(sys.argv[2], 'w'))
print(len(rows))
