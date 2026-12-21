"""Function words, engine render against CMU ARCTIC (same texts, same phones, same aligner on both sides):
per word token, duration of the word, its vowel and consonants, vowel level re the sentence's median stressed
content-word vowel, F1/F2 at the vowel middle (Burg), 2-8 kHz burst level at each stop release re the same vowel
level, and the word's share of the time of the word pair it starts (word + next word).
  python3 -I fwmeas.py <ann.json> <wavdir> <out.json> [--fmax 5000]
<ann.json>: research/duration-20261216 format (ARCTIC ann.json, or align.py output of an engine render).
Summary: fwtable.py. Record: docs/geckopeach-function-20261221.md.
"""
import sys, json, os, numpy as np, parselmouth
from scipy.signal import butter, sosfiltfilt
ann, wd, outf = sys.argv[1:4]
fmax = float(sys.argv[sys.argv.index('--fmax') + 1]) if '--fmax' in sys.argv else 5000
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); STOP = set('P T K B D G'.split())
rows = []
for s in json.load(open(ann)):
    snd = parselmouth.Sound(os.path.join(wd, s['wav'] if os.path.exists(os.path.join(wd, s['wav'])) else s['id'] + '.wav'))
    x = snd.values[0]; fs = snd.sampling_frequency
    hp = sosfiltfilt(butter(4, [2000, min(8000, fs/2*0.95)], 'bandpass', fs=fs, output='sos'), x)
    fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
    db = lambda y, a, b: 10*np.log10(np.mean(y[max(0, int(a*fs)):max(int(a*fs)+1, int(b*fs))]**2) + 1e-12)
    def lev(p): d = p['t1'] - p['t0']; return db(x, p['t0'] + 0.2*d, p['t1'] - 0.2*d)
    ph = s['phones']
    acc = [lev(p) for p in ph if p['p'] in V and p['stress'] == 1 and not p['func']]
    ref = float(np.median(acc)) if acc else 0.0
    words = []
    for p in ph:
        if not words or words[-1]['wi'] != p['wi']: words.append({'wi': p['wi'], 'w': p['word'].lower(), 'func': p['func'], 'ph': []})
        words[-1]['ph'].append(p)
    for k, w in enumerate(words):
        if not w['func']: continue
        P = w['ph']; t0, t1 = P[0]['t0'], P[-1]['t1']; nx = words[k+1] if k + 1 < len(words) else None
        r = {'id': s['id'], 'w': w['w'], 'phones': ' '.join(p['p'] for p in P), 'dur': 1000*(t1 - t0), 'first': k == 0,
             'prev': words[k-1]['ph'][-1]['p'] if k else None, 'next': nx['ph'][0]['p'] if nx else None,
             'share': (t1 - t0)/(nx['ph'][-1]['t1'] - t0) if nx else None}
        vs = [p for p in P if p['p'] in V]
        if vs:
            v = vs[0]; d = v['t1'] - v['t0']; tm = v['t0'] + d/2
            r.update(v=v['p'], vdur=1000*d, vlev=lev(v) - ref,
                     f1=float(np.nanmedian([fm.get_value_at_time(1, tm + q*d) for q in (-0.15, 0, 0.15)])),
                     f2=float(np.nanmedian([fm.get_value_at_time(2, tm + q*d) for q in (-0.15, 0, 0.15)])))
        r['cons'] = []
        for i, p in enumerate(P):
            if p['p'] in V: continue
            c = {'p': p['p'], 'dur': 1000*(p['t1'] - p['t0']), 'lev': lev(p) - ref}
            if p['p'] in STOP:
                rel = p['t1']; c['burst'] = max(db(hp, a, a + 0.005) for a in np.arange(rel - 0.015, rel + 0.02, 0.0025)) - ref
            r['cons'].append(c)
        rows.append(r)
json.dump(rows, open(outf, 'w'))
print(len(rows), 'function-word tokens')
