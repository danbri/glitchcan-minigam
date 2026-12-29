"""Times and melody of voices against af_heart, who says the same texts (heart.py).
  python3 times.py <folder with <voice>/<id>.wav, .json> <out.json> <voices ...>      reference: <folder>/heart
length: all speech from the first to the last sound against hers. sounds: mean size of the error of ln length of each sound, a common factor taken away (sounds of texts with the same list of sounds). pauses: places with more than 50 ms between two sounds.
Pitch: hers as Kokoro planned it (her voice creaks at the end of a sentence, there Praat finds no pitch); ours by Praat (100 to 400 Hz): median, spread (sd, semitones). melody: rms distance to her pitch, semitones, at the same part of the same sound, a common shift taken away. end: mean of the last 0.2 s with voice of a text against the median of the text; rises: texts that end over +1 semitone where she ends under -1."""
import glob, json, os, sys, numpy as np, soundfile as sf, parselmouth as pm
D, out, N = sys.argv[1], sys.argv[2], sys.argv[3:]; O = {}
def read(n, i):
    if n == 'heart': f = np.array(json.load(open(f'{D}/heart/{i}-pitch.json'))); f[f == 0] = np.nan; return [s for s in json.load(open(f'{D}/heart/{i}.json'))], (np.arange(len(f)) + .5) * .0125 - .004, 12 * np.log2(f / 100)
    x, fs = sf.read(f'{D}/{n}/{i}.wav'); p = pm.Sound(x, fs).to_pitch_ac(.01, 100., 15, False, .03, .45, .01, .35, .14, 400.); f = p.selected_array['frequency']; t = p.xs(); f = np.where((f > 0) & (f > .55 * np.median(f[f > 0])) & (f < 1.9 * np.median(f[f > 0])), f, np.nan)
    S = [s for s in json.load(open(f'{D}/{n}/{i}.json')) if s['p'] != '_']; return S, t - .011, 12 * np.log2(f / 100)
I = sorted(os.path.basename(f)[:-4] for f in glob.glob(D + '/heart/*.wav')); R = {i: read('heart', i) for i in I}
def at(S, t, f): return np.array([np.interp(s['t0'] + q * (s['t1'] - s['t0']), t, f) for s in S for q in (.25, .5, .75)])  # nan beside a sound without voice
def end(t, f): g = np.isfinite(f); v = f[g]; return v[t[g] > t[g][-1] - .2].mean() - np.median(v)
for n in ['heart'] + N:
    L, E, P, Q, A, B, X, W = [], [], [], [], 0, 0, [], 0
    for i in I:
        S, t, f = R[i] if n == 'heart' else read(n, i); S0, t0, f0 = R[i]; P.append(f[np.isfinite(f)]); L.append((S[-1]['t1'] - S[0]['t0'], S0[-1]['t1'] - S0[0]['t0'])); A += sum(b['t0'] - a['t1'] > .05 for a, b in zip(S, S[1:])); X.append((end(t, f), end(t0, f0)))
        if [s['p'] for s in S] == [s['p'] for s in S0]: E += [(np.log((s['t1'] - s['t0']) / (r['t1'] - r['t0']))) for s, r in zip(S, S0)]; W += 1; Q.append(at(S, t, f) - at(S0, t0, f0))
    p = np.concatenate(P); E = np.array(E); q = np.concatenate(Q); q = q[np.isfinite(q)]; X = np.array(X); L = np.array(L).sum(0)
    O[n] = dict(median_hz=round(float(100 * 2 ** (np.median(p) / 12)), 1), spread=round(float(p.std()), 2), length=round(float(L[0] / L[1]), 3), sounds=round(float(abs(E - np.median(E)).mean()), 3), melody=round(float((q - np.median(q)).std()), 2), end=round(float(X[:, 0].mean()), 2), end_error=round(float(abs(X[:, 0] - X[:, 1]).mean()), 2), rises=int(((X[:, 0] > 1) & (X[:, 1] < -1)).sum()), pauses=A, same_sounds=W); print('%-10s' % n, O[n])
json.dump(O, open(out, 'w'), indent=1)
