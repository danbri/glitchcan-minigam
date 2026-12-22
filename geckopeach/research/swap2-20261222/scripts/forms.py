"""Formants of the vowels, /l r w y/ around the phone centre: python3 -I forms.py <work> <out.json>
bdl, rms, aew: each at its own phone times; E, O: live and old engine at bdl's times; EA, OA: the same at the engine's own (rule) times. Autocorrelation LPC, order 10, 10 kHz,
25 ms Hamming window, pre-emphasis 0.94, poles 200-4500 Hz with bandwidth under 500 Hz. Each speaker's formants are divided by his own
mean over the 12 vowels (log, for F1, F2, F3), times bdl's mean, so that the length of the tract drops out. Points: 10, 30, 50, 70, 90 % of the phone.
For each phone and formant: median track, and over the tokens the correlation with bdl's token value at 50 % and of the change 10 -> 90 %."""
import json, os, sys
import numpy as np
from scipy.signal import resample_poly
sys.dont_write_bytecode = True
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../../..'))
from geckopeach.harness.audio import load16k
W, out = sys.argv[1:3]
VOW = 'AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split(); SON = VOW + ['L', 'R', 'W', 'Y']; P = (.1, .3, .5, .7, .9)
def lpc(x, t):
    i = int(t * 10000); f = np.zeros(250); a, b = max(0, i - 125), min(len(x), i + 125)
    if b - a < 200: return [np.nan] * 3
    f[:b - a] = x[a:b]; f = np.append(f[0], f[1:] - .94 * f[:-1]) * np.hamming(250)
    r = np.correlate(f, f, 'full')[249:260]; r[0] = r[0] * 1.0001 + 1e-9
    A = np.array([[r[abs(i - j)] for j in range(10)] for i in range(10)]); c = np.linalg.solve(A, r[1:11])
    z = np.roots(np.r_[1, -c]); z = z[z.imag > 0]; F = np.angle(z) * 10000 / 2 / np.pi; B = -np.log(np.abs(z)) * 10000 / np.pi
    F = np.sort(F[(F > 200) & (F < 4500) & (B < 500)]); return list(F[:3]) if len(F) >= 3 else [np.nan] * 3
ref = {s: {r['id']: r for r in json.load(open(f'{W}/{s}/ref.json'))} for s in ('bdl', 'rms', 'aew')}; ref.update({k: {i: {'phones': v} for i, v in json.load(open(f'{W}/bdl/segs-{k}.json')).items()} for k in ('A', 'A-old')}); bad = {x[0] for x in json.load(open(f'{W}/bdl/bad.json'))}
S = {'bdl': ('bdl', 'bdl'), 'rms': ('rms', 'rms'), 'aew': ('aew', 'aew'), 'E': ('bdl', 'bdl/B'), 'O': ('bdl', 'bdl/B-old'), 'EA': ('A', 'bdl/Ap'), 'OA': ('A-old', 'bdl/Ap-old'), **{v: ('bdl', 'bdl/B-' + v) for v in ('fast15', 'fast20', 'fastq15', 'fastc15', 'hyper12') if os.path.isdir(f'{W}/bdl/B-{v}')}}
T, ph, dur, nxt = {}, None, None, None
for s, (rs, d) in S.items():
    o, q, du = [], [], []
    for i in ref['bdl']:
        if i in bad: continue
        x = resample_poly(load16k(f'{W}/{d}/{i}.wav'), 5, 8)
        for p in ref[rs][i]['phones']:
            if p['p'] in SON: o.append([lpc(x, p['t0'] + u * (p['t1'] - p['t0'])) for u in P]); q.append(p['p']); du.append(p['t1'] - p['t0'])
    T[s] = np.log(np.array(o)); assert ph is None or ph == q; ph = q; dur = du if s == 'bdl' else dur
ph = np.array(ph); v = np.isin(ph, VOW); g = {s: np.array([np.mean([np.nanmedian(T[s][ph == p, 2, k]) for p in VOW if (ph == p).sum() > 15]) for k in range(3)]) for s in S}
for s in S: T[s] = T[s] - g[s] + g['bdl']
R = {'n_mean_vowel_formants': {s: [round(float(x)) for x in np.exp(g[s])] for s in S}}
def cor(a, b):
    k = np.isfinite(a) & np.isfinite(b); k &= (np.abs(a - np.nanmedian(a)) < .6) & (np.abs(b - np.nanmedian(b)) < .6); return round(float(np.corrcoef(a[k], b[k])[0, 1]), 2) if k.sum() > 12 else None
for p in SON:
    i = ph == p
    if i.sum() < 15: continue
    R[p] = {'tokens': int(i.sum()), **{s: {f'F{k + 1}': [round(float(x)) for x in np.exp(np.nanmedian(T[s][i, :, k], 0))] for k in range(3)} for s in S}}
    for s in ('rms', 'aew', 'E', 'O', 'EA', 'OA'): R[p][s]['r_mid'] = [cor(T[s][i, 2, k], T['bdl'][i, 2, k]) for k in range(3)]; R[p][s]['r_move'] = [cor(T[s][i, 4, k] - T[s][i, 0, k], T['bdl'][i, 4, k] - T['bdl'][i, 0, k]) for k in range(3)]
# all vowels: slope of the token's log formant at 50 % on bdl's (1 = the same spread and order), by duration
for nm, j in (('vowels', v), ('vowels under 70 ms', v & (np.array(dur) < .07)), ('vowels 70 ms and more', v & (np.array(dur) >= .07))):
    R[nm] = {'tokens': int(j.sum())}
    for s in S.keys() - {'bdl'}: R[nm][s] = {'r_mid': [cor(T[s][j, 2, k], T['bdl'][j, 2, k]) for k in range(3)], 'r_move': [cor(T[s][j, 4, k] - T[s][j, 0, k], T['bdl'][j, 4, k] - T['bdl'][j, 0, k]) for k in range(3)],
        'sd_rel': [round(float(np.nanstd(T[s][j, 2, k]) / np.nanstd(T['bdl'][j, 2, k])), 2) for k in range(3)], 'move_rel': [round(float(np.nanmedian(np.abs(T[s][j, 4, k] - T[s][j, 0, k])) / np.nanmedian(np.abs(T['bdl'][j, 4, k] - T['bdl'][j, 0, k]))), 2) for k in range(3)]}
json.dump(R, open(out, 'w'), indent=1)
for k in ('vowels', 'vowels under 70 ms', 'vowels 70 ms and more'): print(k); [print(' ', s, json.dumps(v).replace('"', '')) for s, v in R[k].items() if s != 'tokens']
