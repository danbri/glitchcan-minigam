""""a" against "the" (and other confusable function words), engine render against CMU ARCTIC: same texts, phones and
aligner on both sides (duration-20261216 ann.json / align.py output). Per token of the chosen words: position
(sentence-initial, after a voiced / voiceless phone), word and vowel duration, vowel level re the sentence's median
stressed content-word vowel, F1/F2 at the vowel middle, f0 (median of the vowel, and the first 30 ms re the median),
the vowel onset after silence (rise time from -30 dB to -6 dB of the vowel's peak, 5 ms frames; the share of unvoiced
or irregular pitch frames in the first 40 ms: creak or glottal attack), and the first consonant (/DH/ of "the",
"that"; /B/ of "but"): duration, level re the vowel, 2-8 kHz and 50-400 Hz band levels re the vowel's same bands,
harmonicity (Praat cc, dB) and the level dip between the consonant and the vowel.
  python3 -I awmeas.py <ann.json> <wavdir> <out.json> [--fmax 5000] [--f0 75,300] [--words a,the,that,but,at,in]
Summary: awtable.py. Record: docs/geckopeach-aweak-20261221.md.
"""
import sys, json, os, numpy as np, parselmouth
from scipy.signal import butter, sosfiltfilt
ann, wd, outf = sys.argv[1:4]
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
fmax = float(arg('--fmax', 5000)); f0lo, f0hi = map(float, arg('--f0', '60,300').split(','))
WORDS = set(arg('--words', 'a,the,that,but,at,in').split(','))
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
VLS = set('P T K F TH S SH CH HH'.split())
rows = []
for s in json.load(open(ann)):
    p = os.path.join(wd, s['wav']) if os.path.exists(os.path.join(wd, s['wav'])) else os.path.join(wd, s['id'] + '.wav')
    snd = parselmouth.Sound(p); x = snd.values[0]; fs = snd.sampling_frequency
    bp = lambda lo, hi: sosfiltfilt(butter(4, [lo, min(hi, fs/2*0.95)], 'bandpass', fs=fs, output='sos'), x)
    hb, lb = bp(2000, 8000), bp(50, 400)
    fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
    pit = snd.to_pitch_ac(0.005, f0lo, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, f0hi)
    hnr = snd.to_harmonicity_cc(0.005, f0lo, 0.1, 1.0)
    db = lambda y, a, b: 10*np.log10(np.mean(y[max(0, int(a*fs)):max(int(a*fs)+1, int(b*fs))]**2) + 1e-12)
    def mid(y, ph): d = ph['t1'] - ph['t0']; return db(y, ph['t0'] + 0.2*d, ph['t1'] - 0.2*d)
    ph = s['phones']
    acc = [mid(x, q) for q in ph if q['p'] in V and q['stress'] == 1 and not q['func']]
    ref = float(np.median(acc)) if acc else 0.0
    words = []
    for q in ph:
        if not words or words[-1]['wi'] != q['wi']: words.append({'wi': q['wi'], 'w': q['word'].lower(), 'func': q['func'], 'ph': []})
        words[-1]['ph'].append(q)
    fr = 0.005; lev = lambda t: db(x, t, t + fr)
    for k, w in enumerate(words):
        if w['w'] not in WORDS: continue
        P = w['ph']; t0, t1 = P[0]['t0'], P[-1]['t1']
        prev = words[k-1]['ph'][-1]['p'] if k else None
        pos = 'init' if k == 0 else ('vls' if prev in VLS else 'vcd')
        r = {'id': s['id'], 'w': w['w'], 'pos': pos, 'prev': prev, 'dur': 1000*(t1 - t0)}
        vs = [q for q in P if q['p'] in V]
        if not vs: continue
        v = vs[0]; d = v['t1'] - v['t0']; tm = v['t0'] + d/2
        f0s = [pit.get_value_at_time(t) for t in np.arange(v['t0'], v['t1'], 0.005)]
        f0s = np.array([f for f in f0s if f == f])
        r.update(vdur=1000*d, vlev=mid(x, v) - ref,
                 f1=float(np.nanmedian([fm.get_value_at_time(1, tm + q*d) for q in (-0.15, 0, 0.15)])),
                 f2=float(np.nanmedian([fm.get_value_at_time(2, tm + q*d) for q in (-0.15, 0, 0.15)])),
                 f0=float(np.median(f0s)) if len(f0s) else None)
        # f0 in the first 30 ms of the word's voicing re the vowel median, in semitones
        on = [pit.get_value_at_time(t) for t in np.arange(t0, t0 + 0.03, 0.005)]; on = [f for f in on if f == f]
        r['f0on'] = float(12*np.log2(np.median(on)/r['f0'])) if on and r['f0'] else None
        if P[0]['p'] in V and pos == 'init':
            # onset from silence: peak level of the vowel (5 ms frames), first frame over peak-30 searching from 0.15 s before
            ts = np.arange(max(0, v['t0'] - 0.15), v['t1'], fr); L = np.array([lev(t) for t in ts]); pk = L.max()
            i30 = int(np.argmax(L > pk - 30)); i6 = i30 + int(np.argmax(L[i30:] > pk - 6))
            r['rise'] = 1000*(ts[i6] - ts[i30])
            t_on = ts[i30]
            pf = [pit.get_value_at_time(t) for t in np.arange(t_on, t_on + 0.04, 0.005)]
            r['irreg'] = float(np.mean([not (f == f) or (r['f0'] and f < 0.8*r['f0']) for f in pf]))
        c = P[0]
        if c['p'] not in V:
            cd = c['t1'] - c['t0']
            r['c'] = {'p': c['p'], 'dur': 1000*cd, 'lev': mid(x, c) - mid(x, v),
                      'hi': mid(hb, c) - mid(hb, v), 'lo': mid(lb, c) - mid(lb, v),
                      'hnr': float(np.nanmean([hnr.get_value(t) if hnr.get_value(t) > -100 else np.nan for t in np.arange(c['t0'], c['t1'], 0.005)] or [np.nan])),
                      'dip': float(min(lev(t) for t in np.arange(c['t0'], c['t1'], fr)) - mid(x, v)) if cd >= fr else None}
        rows.append(r)
json.dump(rows, open(outf, 'w'))
print(len(rows), 'tokens')
