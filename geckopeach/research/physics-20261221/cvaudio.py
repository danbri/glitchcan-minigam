"""Formant and level movement after the RELEASE of a stop or nasal into a vowel, on audio, the same measure on both sides.
The release is found in the signal: the largest 6 ms rise of the 1-4 kHz level within 45 ms before to 45 ms after the
segment boundary. F1, F2 (Burg, 15 ms window) then as a share of the mid-vowel value. python3 cvaudio.py <ref dir> name=dir ..."""
import json, sys
import numpy as np, parselmouth
from scipy.signal import butter, sosfiltfilt
V = 'AA AE AH AO EH ER IH UH EY OW IY UW'.split(); T = np.array([4, 8, 12, 16, 20, 25, 30, 40, 50, 60]) / 1000
G = {'voiced stops lab': 'B', 'voiced stops alv': 'D', 'voiced stops vel': 'G', 'nasals M': 'M', 'nasals N': 'N', 'P': 'P', 'T': 'T', 'K': 'K'}
def run(d):
    R = {k: [] for k in G}
    for r in json.load(open(d + '/ref.json')):
        s = parselmouth.Sound(f"{d}/{r['wav']}"); fs = s.sampling_frequency; x = s.values[0]
        hb = sosfiltfilt(butter(4, [1000, 4000], 'bandpass', fs=fs, output='sos'), x)
        w = int(.004 * fs); e = 10 * np.log10(np.convolve(hb ** 2, np.ones(w) / w, 'same') + 1e-10)
        lb = sosfiltfilt(butter(4, 5000, fs=fs, output='sos'), x); el = 10 * np.log10(np.convolve(lb ** 2, np.ones(w) / w, 'same') + 1e-10)
        fm = s.to_formant_burg(0.002, 5, 5000, 0.015, 50); ph = r['phones']
        for i in range(1, len(ph)):
            c, v = ph[i - 1], ph[i]
            if v['p'] not in V or v['t1'] - v['t0'] < .07: continue
            for k, p in G.items():
                if c['p'] != p: continue
                lo = v['t0'] - (.09 if p in 'PTK' else .045); ts = np.arange(lo, v['t0'] + .045, .001)
                rise = [e[min(len(e) - 1, int((t + .003) * fs))] - e[max(0, int((t - .003) * fs))] for t in ts]; t0 = ts[int(np.argmax(rise))]
                m = .5 * (v['t0'] + v['t1']); f = lambda j, t: fm.get_value_at_time(j, t)
                fmid = [np.nanmedian([f(j, m + q) for q in (-.006, 0, .006)]) for j in (1, 2)]
                R[k].append([1000 * (t0 - v['t0']), max(rise)] + [f(1, t0 + t) / fmid[0] for t in T] + [f(2, t0 + t) for t in T] + [fmid[1]] + [el[min(len(el) - 1, int((t0 + t) * fs))] - el[int(m * fs)] for t in T])
    return {k: np.array(v, float) for k, v in R.items()}
D = {a.split('=')[0]: run(a.split('=')[1]) for a in sys.argv[1:]}
print('ms after release:', *(int(1000 * t) for t in T)); out = {}
for k in G:
    for c, R in D.items():
        a = R[k]
        if len(a) < 5: continue
        q = np.nanmedian(a, 0); n = len(T)
        ok = ~np.isnan(a[:, 2 + n]) & ~np.isnan(a[:, 2 + 2 * n]); sl = np.polyfit(a[ok, 2 + 2 * n], a[ok, 2 + n + 2], 1)
        dv = np.nanmedian(100 * np.abs(a[:, 2 + n:2 + 2 * n] / a[:, [2 + 2 * n]] - 1), 0)
        print(f'{k:17s}{c:4s} n={len(a):3d} release-boundary {q[0]:+4.0f} ms, rise {q[1]:3.0f} dB | F1/F1mid', *(f'{x:.2f}' for x in q[2:2 + n]), '| |F2-mid| %', *(f'{x:.0f}' for x in dv), '| level re mid dB', *(f'{x:+.0f}' for x in q[3 + 2 * n:]), f'| locus slope {sl[0]:.2f} int {sl[1]:.0f}')
        idx=np.flatnonzero(ok); bs=[np.polyfit(a[j,2+2*n],a[j,4+n],1)[0] for j in (np.random.default_rng(b).choice(idx,len(idx)) for b in range(300))]; print(f'{"":24s}slope SE {np.std(bs):.2f}')
        out[f'{k}|{c}'] = dict(n=len(a), rel=float(q[0]), F1=[round(float(x), 3) for x in q[2:2 + n]], dF2=[round(float(x), 1) for x in dv], lev=[round(float(x), 1) for x in q[3 + 2 * n:]], slope=round(float(sl[0]), 2), slopeSE=round(float(np.std(bs)), 2), icpt=round(float(sl[1])))
json.dump(out, open('cvaudio.json', 'w'))
