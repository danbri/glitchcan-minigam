"""Per token of "and" inside a phrase (no pause after it), engine render or CMU ARCTIC recording (same texts, phones and
aligner as avoiced meas.sh: duration-20261216 ann.json / align.py output). Next-word class: A = the word "a", V = another
vowel-initial word, DH = "the"/"this"..., C = other consonant. Measures: aligned ms of the AE/AH, N, D and the next
vowel; nas = N middle level re the next vowel middle (dB); dip = the lowest 5 ms level from the N middle to 20 ms into
the next word re the next vowel middle; clos = ms of 5 ms frames under (next vowel middle - 12 dB) in that span (the
oral closure); burst = the highest 2-8 kHz 5 ms level from the D onset to 15 ms after the next word's onset re the next
vowel's 2-8 kHz level; lowc = 50-400 Hz level at the dip frame re the vowel (voicing in the closure); F2/F3 of the next
vowel 10 ms after its onset and at its middle; f0 of the next vowel re the AE/AH of "and" (st); lev = the next vowel's
middle level re the AE/AH middle (dB).
  python3 -I andmeas.py <ann.json> <wavdir> <out.json> [--fmax 5000] [--f0 60,300]
Summary: andtable.py. Record: docs/geckopeach-weaka-20261221.md.
"""
import sys, json, os, numpy as np, parselmouth
from scipy.signal import butter, sosfiltfilt
ann, wd, outf = sys.argv[1:4]
arg = lambda k, d: sys.argv[sys.argv.index(k) + 1] if k in sys.argv else d
fmax = float(arg('--fmax', 5000)); f0lo, f0hi = map(float, arg('--f0', '60,300').split(','))
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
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
    words = []
    for q in s['phones']:
        if not words or words[-1]['wi'] != q['wi']: words.append({'wi': q['wi'], 'w': q['word'].lower(), 'ph': []})
        words[-1]['ph'].append(q)
    for k, w in enumerate(words[:-1]):
        if w['w'] != 'and': continue
        P = w['ph']; Q = words[k+1]['ph']
        if P[-1]['phrase'] != Q[0]['phrase'] or Q[0]['t0'] > P[-1]['t1'] + 0.03: continue
        nx = words[k+1]['w']; c = 'A' if nx == 'a' else 'V' if Q[0]['p'] in V else 'DH' if Q[0]['p'] == 'DH' else 'C'
        ps = {q['p']: q for q in P}
        vq = [q for q in Q if q['p'] in V]
        if 'N' not in ps or not vq: continue
        n, v = ps['N'], vq[0]; dd = ps.get('D'); av = next((q for q in P if q['p'] in V), None)
        vm, vh = mid(x, v), mid(hb, v)
        a0, a1 = (n['t0'] + n['t1'])/2, Q[0]['t0'] + 0.02
        fr = np.arange(a0, a1, 0.005); L = np.array([db(x, t, t + 0.005) for t in fr]) - vm
        i = int(np.argmin(L))
        b0 = dd['t0'] if dd else n['t1']
        bf = np.arange(b0, Q[0]['t0'] + 0.015, 0.005)
        g = lambda m, t: fm.get_value_at_time(m, t)
        fv = f0med(v['t0'], v['t1']); fa = f0med(av['t0'], av['t1']) if av else None
        r = {'id': s['id'], 'next': nx, 'cls': c, 'word_ms': 1000*(P[-1]['t1'] - P[0]['t0']),
             'v_ms': 1000*(av['t1'] - av['t0']) if av else None, 'n_ms': 1000*(n['t1'] - n['t0']),
             'd_ms': 1000*(dd['t1'] - dd['t0']) if dd else 0, 'nd_ms': 1000*(P[-1]['t1'] - n['t0']), 'nv_ms': 1000*(v['t1'] - v['t0']),
             'nas': mid(x, n) - vm, 'dip': float(L[i]), 'clos': 5.0*int(np.sum(L < -12)),
             'burst': float(max(db(hb, t, t + 0.005) for t in bf) - vh) if len(bf) else None,
             'lowc': db(lb, fr[i], fr[i] + 0.005) - mid(lb, v),
             'f2on': g(2, v['t0'] + 0.01), 'f2': g(2, (v['t0'] + v['t1'])/2), 'f3on': g(3, v['t0'] + 0.01), 'f3': g(3, (v['t0'] + v['t1'])/2),
             'f1on': g(1, v['t0'] + 0.01),
             'f0rel': float(12*np.log2(fv/fa)) if fv and fa else None, 'lev': vm - mid(x, av) if av else None}
        rows.append(r)
json.dump(rows, open(outf, 'w'))
print(len(rows), 'tokens', {c: sum(r['cls'] == c for r in rows) for c in 'A V DH C'.split()})
