"""avoiced copy of research/dh2-20261221/scripts/relmeas.py: also after a voiceless phone (cls VL), and a finer group
"grp" of the previous phone (DN, NAS /m ng/, LIQ /l r/, VFR /v dh z zh/, VST /b g jh/, VLS /p t k ch/, VLF /f th s sh hh/,
V a vowel) and the previous word. Original header: Release into a medial "a" or "the" after a voiced sound, engine render against CMU ARCTIC (same texts, phones and
aligner: duration-20261216 ann.json / align.py output). Per token of "a" / "the" inside a phrase after a voiced phone:
the previous phone (and class: D/N = tongue-tip /d n/, other voiced consonant, vowel), its duration and level dip re the
vowel; the release: 2-8 kHz level in the first 15 ms after the boundary re the vowel's same band (burst / frication),
the full-band level of the first 10 ms re the vowel middle, the rise time from the boundary to vowel peak - 6 dB
(5 ms frames); F1/F2 at vowel onset (+10 ms) and middle; vowel and word duration; f0 of the vowel re the previous
word's last vowel (st); for "the" also the /DH/ (duration, level, 50-400 Hz re vowel).
  python3 -I relmeas.py <ann.json> <wavdir> <out.json> [--fmax 5000] [--f0 60,300]
Summary: reltable.py. Copy of research/dh2-20261221/scripts. Copy of research/avoiced-20261221/scripts. Record: docs/geckopeach-weaka-20261221.md.
"""
import sys, json, os, numpy as np, parselmouth
from scipy.signal import butter, sosfiltfilt
ann, wd, outf = sys.argv[1:4]
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
fmax = float(arg('--fmax', 5000)); f0lo, f0hi = map(float, arg('--f0', '60,300').split(','))
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
VLS = set('P T K F TH S SH CH HH'.split())
GRP = {'M': 'NAS', 'NG': 'NAS', 'L': 'LIQ', 'R': 'LIQ', 'V': 'VFR', 'DH': 'VFR', 'Z': 'VFR', 'ZH': 'VFR', 'B': 'VST', 'G': 'VST', 'JH': 'VST',
       'P': 'VLS', 'T': 'VLS', 'K': 'VLS', 'CH': 'VLS', 'F': 'VLF', 'TH': 'VLF', 'S': 'VLF', 'SH': 'VLF', 'HH': 'VLF'}
rows = []
for s in json.load(open(ann)):
    p = os.path.join(wd, s['wav']) if os.path.exists(os.path.join(wd, s['wav'])) else os.path.join(wd, s['id'] + '.wav')
    snd = parselmouth.Sound(p); x = snd.values[0]; fs = snd.sampling_frequency
    bp = lambda lo, hi: sosfiltfilt(butter(4, [lo, min(hi, fs/2*0.95)], 'bandpass', fs=fs, output='sos'), x)
    hb, lb = bp(2000, 8000), bp(50, 400)
    fm = snd.to_formant_burg(0.005, 5, fmax, 0.025, 50)
    pit = snd.to_pitch_ac(0.005, f0lo, 15, False, 0.03, 0.45, 0.01, 0.35, 0.14, f0hi)
    db = lambda y, a, b: 10*np.log10(np.mean(y[max(0, int(a*fs)):max(int(a*fs)+1, int(b*fs))]**2) + 1e-12)
    def mid(y, ph): d = ph['t1'] - ph['t0']; return db(y, ph['t0'] + 0.2*d, ph['t1'] - 0.2*d)
    def f0med(a, b):
        f = [pit.get_value_at_time(t) for t in np.arange(a, b, 0.005)]; f = [q for q in f if q == q]
        return float(np.median(f)) if f else None
    ph = s['phones']
    words = []
    for q in ph:
        if not words or words[-1]['wi'] != q['wi']: words.append({'wi': q['wi'], 'w': q['word'].lower(), 'ph': []})
        words[-1]['ph'].append(q)
    for k, w in enumerate(words):
        if w['w'] not in ('a', 'the') or k == 0: continue
        P = w['ph']; pq = words[k-1]['ph'][-1]
        if pq['phrase'] != P[0]['phrase'] or pq['t1'] < P[0]['t0'] - 0.03: continue   # pause: not medial
        vs = [q for q in P if q['p'] in V]
        if not vs: continue
        v = vs[0]; d = v['t1'] - v['t0']; tb = v['t0'] if w['w'] == 'a' else P[0]['t0']
        cls = 'DN' if pq['p'] in ('D', 'N') else ('V' if pq['p'] in V else 'VL' if pq['p'] in VLS else 'C')
        grp = 'DN' if cls == 'DN' else 'V' if cls == 'V' else GRP.get(pq['p'], 'VL')
        vm = mid(x, v)
        r = {'id': s['id'], 'w': w['w'], 'prev': pq['p'], 'cls': cls, 'grp': grp, 'pword': words[k-1]['w'], 'next': P[-1]['p'] if w['w'] == 'a' else None, 'pdur': 1000*(pq['t1'] - pq['t0']),
             'pdip': (min(db(x, t, t + 0.005) for t in np.arange(pq['t0'], max(pq['t0'] + 0.005, pq['t1'] - 0.004), 0.005)) - vm),
             'rel_hi': db(hb, tb, tb + 0.015) - mid(hb, v), 'rel_lev': db(x, tb, tb + 0.010) - vm,
             'vdur': 1000*d, 'wdur': 1000*(P[-1]['t1'] - P[0]['t0'])}
        fr = np.arange(tb, v['t1'], 0.005); L = np.array([db(x, t, t + 0.005) for t in fr])
        r['rise'] = 1000*(fr[int(np.argmax(L > L.max() - 6))] - tb) if len(L) else None
        g = lambda n, t: fm.get_value_at_time(n, t)
        r.update(f1on=g(1, v['t0'] + 0.01), f2on=g(2, v['t0'] + 0.01), f1=g(1, v['t0'] + d/2), f2=g(2, v['t0'] + d/2))
        fv = f0med(v['t0'], v['t1'])
        pv = [q for q in words[k-1]['ph'] if q['p'] in V]
        fp = f0med(pv[-1]['t0'], pv[-1]['t1']) if pv else None
        r['f0rel'] = float(12*np.log2(fv/fp)) if fv and fp else None
        if w['w'] == 'the' and P[0]['p'] == 'DH':
            c = P[0]; r['dh'] = {'dur': 1000*(c['t1'] - c['t0']), 'lev': mid(x, c) - vm, 'lo': mid(lb, c) - mid(lb, v), 'hi': mid(hb, c) - mid(hb, v)}
        rows.append(r)
json.dump(rows, open(outf, 'w'))
print(len(rows), 'tokens')
