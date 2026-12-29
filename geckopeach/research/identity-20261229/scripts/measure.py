"""Formants, pitch and colour of voices.   python3 measure.py <out.json> <folder of say.mjs> [names ...] [--arctic] [--ceiling name=Hz ...]
Formants: Praat (Burg, 5 formants, 25 ms), middle half of each vowel of 60 ms or more, median over the frames, then over the vowels of one kind (2 or more). Ceiling 5000 Hz for a tract like that of a man, 5500 for a woman (--woman names).
Pitch: Praat, autocorrelation, 60 to 400 Hz (men 60 to 250): median Hz, spread = standard deviation in semitones, 5 to 95 % range.
Colour: level in 14 bands (250 to 7000 Hz, one third of an octave) over the frames with sound, against their mean.
--arctic: also slt, clb, bdl, rms, each 60 sentences with the times of the older record."""
import glob, json, os, sys, collections, numpy as np, soundfile as sf, parselmouth as pm
from concurrent.futures import ProcessPoolExecutor
from scipy.signal import resample_poly
D = '/home/user/wt-diff-dl/r3spk/'; V = 'AA AE AH AO EH ER IH IY UH UW EY OW'.split(); B = 250 * 2 ** (np.arange(15) / 14 * np.log2(7000 / 250))
def clip(a):
    f, S, woman, late = a; x, fs = sf.read(f); x = x.mean(1) if x.ndim > 1 else x
    if fs != 16000: x = resample_poly(x, 1, fs // 16000); fs = 16000
    snd = pm.Sound(x, fs); fm = snd.to_formant_burg(.005, 5, 5500. if woman else 5000., .025, 50.); F = []
    for s in S:
        if s['p'] not in V or s['t1'] - s['t0'] < .06: continue
        m, h = (s['t0'] + s['t1']) / 2 + late, (s['t1'] - s['t0']) / 4; q = np.array([[fm.get_value_at_time(k, t) for k in (1, 2, 3, 4)] for t in np.arange(m - h, m + h, .005)])
        if len(q) and np.isfinite(q[:, :3]).all(1).sum() > 2: F.append((s['p'], np.nanmedian(q, 0)))
    p = snd.to_pitch_ac(.01, 60. if not woman else 100., 15, False, .03, .45, .01, .35, .14, 400. if woman else 260.).selected_array['frequency']; p = p[p > 0]
    P = np.abs(np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x, 256), 512)[::160] * np.hanning(512), axis=1)) ** 2; e = P.sum(1); P = P[e > e.max() * 10 ** -2.5].mean(0); fr = np.fft.rfftfreq(512, 1 / fs)
    return F, p, [P[(fr >= a) & (fr < b)].mean() if ((fr >= a) & (fr < b)).any() else P[np.argmin(abs(fr - a))] for a, b in zip(B[:-1], B[1:])], fs
def voice(name, L, woman, late):
    with ProcessPoolExecutor(3) as ex: R = list(ex.map(clip, [(f, S, woman, late) for f, S in L]))
    G = collections.defaultdict(list); [G[p].append(q) for r in R for p, q in r[0]]; p = np.concatenate([r[1] for r in R]); st = 12 * np.log2(p / np.median(p)); c = 10 * np.log10(np.mean([np.array(r[2]) / sum(r[2]) for r in R], 0))
    return dict(formants={k: [round(float(z)) for z in np.nanmedian(np.array(v), 0)] for k, v in sorted(G.items()) if len(v) > 1}, n={k: len(v) for k, v in G.items()}, pitch=round(float(np.median(p)), 1), spread=round(float(st.std()), 2), range=[round(float(z), 1) for z in np.percentile(st, [5, 95])], colour=[round(float(z), 1) for z in c - c.mean()])
def off(a, b):
    """Mean size of the difference over the common vowels, %, for F1 F2 F3 F4, and the mean ratio."""
    K = [k for k in a if k in b]; r = np.array([np.array(a[k], float) / np.array(b[k], float) for k in K]); return [round(100 * float(v), 1) for v in abs(r - 1).mean(0)], [round(float(v), 3) for v in r.mean(0)], len(K)
if __name__ == '__main__':
    A = sys.argv[1:]; arc = '--arctic' in A; W = A[A.index('--woman') + 1].split(',') if '--woman' in A else []; A = [a for i, a in enumerate(A) if not a.startswith('--') and A[i - 1] != '--woman']; out, d, names = A[0], A[1], A[2:]; O = json.load(open(out)) if os.path.exists(out) else {}
    if arc:
        for s in ('slt', 'clb', 'bdl', 'rms'): R = json.load(open(D + s + '/ref/ref.json'))[::14][:60]; O[s] = voice(s, [(D + s + '/wav/' + r['wav'], r['phones']) for r in R], s in ('slt', 'clb'), 0.)
    for n in names: O[n] = voice(n, [(f, json.load(open(f[:-3] + 'json'))) for f in sorted(glob.glob(f'{d}/{n}/*.wav'))], n in W or n.startswith('woman'), 0. if n == 'michael' else .011)
    json.dump(O, open(out, 'w'), indent=1); w = {k: [(a + b) / 2 for a, b in zip(O['slt']['formants'][k], O['clb']['formants'][k])] for k in O['slt']['formants'] if k in O['clb']['formants']} if 'slt' in O else None
    for n, o in O.items(): print('%-20s %6.1f Hz, spread %.2f st' % (n, o['pitch'], o['spread']), '| against the mean of slt and clb: size %, ratio', off(o['formants'], w) if w else '')
