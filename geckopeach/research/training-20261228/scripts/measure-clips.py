"""Numbers and one picture of the renders (nobody listened).   python3 measure-clips.py <folder of the renders> <out.json> <picture.png>"""
import json, sys
import numpy as np
from scipy.io import wavfile
R, out, png = sys.argv[1:]; O = {}; VO = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
N = ['today', 'sound', 'rhythm', 'both', 'woman-today', 'woman-rhythm']; I = {n: json.load(open(f'{R}/{n}/info.json')) for n in N}
def f0s(q):
    g = np.array(q['gci']); p = np.diff(g); t = g[:-1]; v = np.zeros(len(t), bool)
    for ph, a, b in q['phones']:
        if ph in VO: v |= (t >= a) & (t < b)
    return 12 * np.log2(1 / p[v] / 100)
for n in N:
    q = I[n]; ids = [i for i in q if i != 'p1']; f = [f0s(q[i]) for i in ids]; d = np.log(np.array([b - a for i in ids for p, a, b in q[i]['phones'] if p in VO])); pk = []; bad = 0; lev = []
    for i in ids:
        x = wavfile.read(f'{R}/{n}/{i}.wav')[1]; x = x / 32768 if x.dtype == np.int16 else x; bad += int((~np.isfinite(x)).sum()); pk.append(np.abs(x).max()); lev.append(20 * np.log10(np.sqrt(np.mean(x ** 2))))
    O[n] = dict(seconds=round(sum(q[i]['dur'] for i in ids), 1), median_pitch_Hz=round(100 * 2 ** (np.median(np.concatenate(f)) / 12), 1), pitch_movement_st=round(float(np.mean([v.std() for v in f])), 2), fall_from_first_to_last_third_st=round(float(np.mean([np.mean(v[:len(v) // 3]) - np.mean(v[-len(v) // 3:]) for v in f])), 2), vowel_length_spread_ln=round(float(d.std()), 3), pauses_inside=int(sum(sum(q[i]['breaks']) - 1 for i in ids)), not_finite=bad, peak=round(float(max(pk)), 3), level_dB=round(float(np.mean(lev)), 1)); print(n, O[n])
json.dump(O, open(out, 'w'), indent=1)
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
fig, ax = plt.subplots(4, 1, figsize=(10, 9), sharex=True)
for a, n in zip(ax, N[:4]):
    fs, x = wavfile.read(f'{R}/{n}/k3.wav'); x = x / 32768 if x.dtype == np.int16 else x; a.specgram(x + 1e-6 * np.random.default_rng(0).normal(size=len(x)), NFFT=1024, noverlap=896, Fs=fs, vmin=-120, vmax=-45, cmap='magma'); a.set_ylim(0, 8000); a.set_ylabel(n + '\nHz'); q = I[n]['k3']; b = a.twinx(); g = np.array(q['gci']); p = np.diff(g); v = np.zeros(len(p), bool)
    for ph, s, e in q['phones']:
        if ph in VO: v |= (g[:-1] >= s) & (g[:-1] < e)
    b.plot(g[:-1][v], 1 / p[v], 'c.', ms=3); b.set_ylim(50, 200); b.set_ylabel('pitch Hz')
ax[-1].set_xlabel('s: "The train was late, so we walked home in the rain."'); plt.tight_layout(); plt.savefig(png, dpi=70)
