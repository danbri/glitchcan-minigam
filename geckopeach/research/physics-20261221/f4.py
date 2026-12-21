"""F4 (Burg) and band levels 2-5 kHz per vowel (dB re 0-8 kHz, mid-vowel 25 ms): bdl against engine renders of the same
sentences. python3 f4.py bdl.json engine.json"""
import json, sys
import numpy as np
A = [json.load(open(f)) for f in sys.argv[1:3]]
print('vowel n | F4 bdl engine (median) | bands 2-2.5 2.5-3 3-3.5 3.5-4 4-5 kHz: bdl | engine | difference')
T = []
for v in 'IY IH EY EH AE AH ER AA AO OW UH UW'.split():
    r = [[x for x in a if x['p'] == v and x['dur'] >= .05] for a in A]
    if len(r[0]) < 8: continue
    f = [np.nanmedian([x['mid'][3] or np.nan for x in q]) for q in r]; l = [np.median([x['lev'] for x in q], 0) for q in r]
    T.append(l[1] - l[0]); print(v, len(r[0]), '|', *(f'{x:.0f}' for x in f), '|', *(f'{x:.0f}' for x in l[0]), '|', *(f'{x:.0f}' for x in l[1]), '|', *(f'{x:+.0f}' for x in l[1] - l[0]))
print('mean difference', *(f'{x:+.1f}' for x in np.mean(T, 0)), ' spread over vowels (SD)', *(f'{x:.1f}' for x in np.std(T, 0)))
