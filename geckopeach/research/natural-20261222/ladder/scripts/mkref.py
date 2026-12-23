"""<dir>/ref.json (men-20261222/scripts/prep.py align) -> <dir>/lref.json for tools/ceiling.mjs planB: phrased text and an f0 track.
  python3 -I mkref.py <dir>
f0: Praat autocorrelation (parselmouth), 5 ms, 60-300 Hz. A pause of 100 ms or more is a comma in the phrased text."""
import json, sys
import numpy as np, parselmouth
d = sys.argv[1]
items = {r['id']: r['text'] for r in json.load(open(d + '/items.json'))}
out = []
for r in json.load(open(d + '/ref.json')):
    ph = r['phones']; w = {}
    for p in ph: w.setdefault(p['wi'], []).append(p)
    ks = sorted(w); s = []
    for a, b in zip(ks, ks[1:] + [None]):
        t = w[a][0]['word']
        if b is not None and w[b][0]['t0'] - w[a][-1]['t1'] >= .1: t += ','
        s.append(t)
    snd = parselmouth.Sound(f"{d}/{r['id']}.wav")
    pt = snd.to_pitch_ac(time_step=.005, pitch_floor=60, pitch_ceiling=300, very_accurate=True, voicing_threshold=.4, octave_jump_cost=.6)
    f = pt.selected_array['frequency']
    out.append({'id': r['id'], 'text': items[r['id']], 'phrased': ' '.join(s) + '.', 'wav': r['wav'], 'phones': ph,
                'f0': [[round(float(t), 4), round(float(v), 2)] for t, v in zip(pt.xs(), f)]})
json.dump(out, open(d + '/lref.json', 'w')); print(d, len(out))
