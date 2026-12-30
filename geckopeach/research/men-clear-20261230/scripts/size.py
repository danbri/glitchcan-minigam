"""Pitch, formants and the length of the tube that they give, of readers and of our men.   python3 size.py <out.json> <folder of levels.py>=<folder of readers> <our folder> <forms ...>
Each vowel: middle 40 %, Praat (Burg), 5 formants to 5000 Hz. For a person the middle value of each vowel with 3 examples or more, then each formant against the mean of all readers for this vowel (so other texts do not matter). ratio: mean over F1 to F4 and the vowels; F3, F4 alone are the best sign of the length.
length: ours is known (slices), so length = that of `present` x ratio of present / ratio of this person."""
import glob, json, os, sys, numpy as np, parselmouth, soundfile as sf; from multiprocessing import Pool
V = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); C = parselmouth.praat.call
def one(a):
    f, P = a; x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; s = parselmouth.Sound(x, fs); q = s.to_formant_burg(time_step=.005, max_number_of_formants=5, maximum_formant=5000, window_length=.025); p = s.to_pitch_ac(pitch_floor=60, pitch_ceiling=300); R = []
    for k in P:
        d = k['t1'] - k['t0']
        if k['p'] in V and d > .05:
            T = np.linspace(k['t0'] + .3 * d, k['t1'] - .3 * d, 5); F = [np.nanmedian([q.get_value_at_time(n, t) for t in T]) for n in (1, 2, 3, 4)]
            if np.isfinite(F).all(): R.append([k['p'], *F])
    v = p.selected_array['frequency']; return R, v[v > 0].tolist()
def person(L):
    R = [one(a) for a in L]; G = {}
    for r, _ in R:
        for v, *F in r: G.setdefault(v, []).append(F)
    return {v: np.median(f, 0).tolist() for v, f in G.items() if len(f) >= 3}, float(np.median(sum((p for _, p in R), [])))
if __name__ == '__main__':
    out, rd, our, *N = sys.argv[1:]; J = {}
    for a in rd.split(','):
        lev, d = a.split('=')
        for f in sorted(glob.glob(lev + '/[pl][0-9]*.json')):
            s = os.path.basename(f)[:-5]; B = json.load(open(f))['borders']; J[s] = [(glob.glob(f'{d}/{s}/{i}.*')[0], P) for i, P in B.items()]
    for n in N: J[n] = [(w, [dict(q, t0=q['t0'] + .011, t1=q['t1'] + .011) for q in json.load(open(w[:-3] + 'json'))]) for w in sorted(glob.glob(f'{our}/{n}/*.wav'))]
    with Pool(2) as p: R = dict(zip(J, p.map(person, J.values(), chunksize=1)))
    men = [s for s in R if s not in N]; vs = sorted(set.union(*[set(R[s][0]) for s in men])); M = {v: np.exp(np.mean([np.log(R[s][0][v]) for s in men if v in R[s][0]], 0)) for v in vs if sum(v in R[s][0] for s in men) >= 4}
    O = {s: dict(pitch=round(R[s][1], 1), F=np.exp(np.mean([np.log(np.array(R[s][0][v]) / M[v]) for v in M if v in R[s][0]], 0)).round(3).tolist(), n=len(R[s][0]), vowels={v: np.round(x).tolist() for v, x in R[s][0].items()}) for s in R}
    for s, o in O.items(): o['ratio'] = round(float(np.exp(np.mean(np.log(o['F'])))), 3); o['high'] = round(float(np.exp(np.mean(np.log(o['F'][2:])))), 3)
    for s, o in sorted(O.items(), key=lambda z: z[1]['pitch']): print('%-18s pitch %5.1f Hz  F1 %.3f F2 %.3f F3 %.3f F4 %.3f  mean %.3f  F3 and F4 %.3f' % (s, o['pitch'], *o['F'], o['ratio'], o['high']))
    json.dump(O, open(out, 'w'))
