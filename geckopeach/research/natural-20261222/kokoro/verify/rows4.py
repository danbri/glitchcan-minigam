"""V4 of RULES.txt: rows of the table of section 4 with other methods, on the same 50 sentences.   python3 rows4.py
Times of phones: PocketSphinx (one general US English model for all four voices), and the aligner of truth.py learned from 150 other sentences of bdl and rms (also one for all four). Pitch: WORLD (harvest + stonemask), not Praat."""
import json, os, sys; os.environ.setdefault('OMP_NUM_THREADS', '1'); H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/..'); sys.path.insert(0, H + '/../../../controller-20261223/measure2')
import numpy as np, soundfile as sf, parselmouth, pyworld
from scipy.signal import resample_poly, firwin, fftconvolve, butter, sosfiltfilt
import direct as D, truth as TR
W = '/home/user/wt-diff-dl/kokoro/'; S = TR.S; T = json.load(open(H + '/../texts50.json')); L = json.load(open(W + 'l50.json')); I = list(T); FS = 16000; VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split()); LP = firwin(301, 7300, fs=FS)
F = dict(Kokoro=lambda i: W + f'k50/{i}.wav', bdl=lambda i: f'{S}bdl/wav/bdl-{i}.wav', rms=lambda i: f'{S}rms/wav/rms-{i}.wav', man3=lambda i: W + f'm50/{i}.wav')
def load(f): x, fs = sf.read(f); x = fftconvolve(resample_poly(x, *{24000: (2, 3), 48000: (1, 3), 16000: (1, 1)}[fs]), LP, 'same'); return x / np.sqrt(np.mean(x ** 2)) * .05
def spread(R):
    """R: list of (phones, values): SD in a sentence after the mean of the sentence and of the kind of phone"""
    k = {}
    for p, v in R:
        for a, b in zip(p, v - np.nanmean(v)): k.setdefault(a, []).append(b)
    k = {a: np.nanmean(b) for a, b in k.items()}; return np.array([np.nanstd(v - np.nanmean(v) - [k[a] for a in p], ddof=1) for p, v in R])
al = json.load(open(S + 'bdl/al.json')); ar = json.load(open(S + 'rms/al.json')); tr = [i[4:] for i in al if i[4:] not in L and 'rms-' + i[4:] in ar]; tr = [tr[k] for k in np.random.default_rng(5).choice(len(tr), 150, replace=False)]; FE = {}
for s in ('bdl', 'rms'): TR.collect(*TR.speaker(s, tr), FE)
M = TR.gmm(FE); out = {}
for n, f in F.items():
    XX = TR.norm({i: TR.feats(f(i)) for i in I}); ln2 = []; ln1 = []; lev = []; r = {k: [] for k in ('pitch spread', 'pitch speed', 'pauses', 'last vowel', 'level 15-80 Hz', 'jitter %', 'HNR 0.7-2.5 kHz', 'F2 quick')}
    for i in I:
        x = load(f(i)); o = TR.find(M, XX[i], L[i]['p'], L[i]['w']); ln2.append((L[i]['p'], np.log(np.diff(o, axis=1)[:, 0].clip(.015)))); a = D.align(x, T[i])
        t = np.arange(0, len(x) / FS, .005); f0, tt = pyworld.harvest(x, FS, 55, 300, 5.); f0 = pyworld.stonemask(x, f0, tt, FS); m = np.median(f0[f0 > 0]); f0 = np.where((f0 > .55 * m) & (f0 < 1.9 * m), f0, 0); v = f0 > 0; st = 12 * np.log2(np.where(v, f0, 1)); r['pitch spread'].append(np.subtract(*np.percentile(st[v], [90, 10])) / 2.563); g = v[10:] & v[:-10] & (np.convolve(v, np.ones(11), 'valid') > 10.5); r['pitch speed'].append(np.mean(np.minimum(np.abs(st[10:] - st[:-10])[g] / .05, 60)))
        e = np.array([np.sqrt(np.mean(x[max(0, int((q - .006) * FS)):int((q + .006) * FS) + 1] ** 2)) for q in np.arange(0, len(x) / FS, .002)]); e = 20 * np.log10(e + 1e-5); q = sosfiltfilt(butter(2, [15, 80], 'bandpass', fs=500, output='sos'), e); vv = np.interp(np.arange(len(e)) * .002, tt, np.convolve(v, np.ones(13) / 13, 'same')) > .999; r['level 15-80 Hz'].append(np.sqrt(np.mean(q[vv] ** 2)))
        s = parselmouth.Sound(x, FS); pp = parselmouth.praat.call(s, 'To PointProcess (periodic, cc)', 55, 300); r['jitter %'].append(100 * parselmouth.praat.call(pp, 'Get jitter (ppq5)', 0, 0, .0001, .02, 1.3))
        y = sosfiltfilt(butter(4, [700, 2500], 'bandpass', fs=FS, output='sos'), x); h = parselmouth.Sound(y, FS).to_harmonicity_ac(.01, 55, .1, 4.5); hv = h.values[0]; r['HNR 0.7-2.5 kHz'].append(np.median(hv[(np.interp(h.xs(), tt, v.astype(float)) > .99) & (hv > -100)]))
        fm = s.to_formant_burg(time_step=.005, max_number_of_formants=5, maximum_formant=5000); w = np.where([p in VOW for p in L[i]['p']])[0]; u = []
        for k in w:
            z = np.log([fm.get_value_at_time(2, c) for c in np.arange(o[k, 0] + .01, o[k, 1] - .01, .005)] or [np.nan]); u += list(np.abs(z[2:] - z[:-2]) * 100) if len(z) > 4 else []
        r['F2 quick'].append(np.nanpercentile(u, 90))
        if a is None: continue
        a = [z for z in a]; ph = [z for z in a if z[0] not in ('SIL', '<s>', '</s>', '+SPN+', '+NSN+', '<sil>', '(NULL)')]; P = [z[0] for z in ph]; d = np.array([z[2] - z[1] for z in ph]); ln1.append((P, np.log(d.clip(.015)))); r['pauses'].append(sum(b[1] - c[2] >= .05 for c, b in zip(ph, ph[1:]))); vi = [k for k, p in enumerate(P) if p in VOW]; r['last vowel'].append(np.exp(np.log(d[vi[-1]]) - np.mean(np.log(d[vi[:-1]]))))
        hp = sosfiltfilt(butter(2, 100, 'highpass', fs=FS, output='sos'), x); lv = [10 * np.log10(np.mean(hp[int((ph[k][1] * .8 + ph[k][2] * .2) * FS):int((ph[k][1] * .2 + ph[k][2] * .8) * FS) + 1] ** 2) + 1e-12) for k in vi]; lev.append(([P[k] for k in vi], np.array(lv)))
    r['length spread, PocketSphinx'] = spread(ln1); r['length spread, HMM of the men'] = spread(ln2); r['vowel level spread'] = spread(lev); out[n] = {k: (float(np.nanmean(v)), float(np.nanstd(v) / len(v) ** .5)) for k, v in r.items()}; print(n, 'ready', len(ln1), flush=True)
r['length spread, labels'] = None
print('%-32s' % 'row' + ''.join('%16s' % n for n in out))
for k in out['bdl']: print('%-32s' % k + ''.join('%16s' % ('%.2f (%.2f)' % out[n][k]) for n in out))
print('length spread: Kokoro by its own labels %.2f, man 3 by his plan %.2f' % (spread([(L[i]['p'], np.log((np.array(L[i]['t1']) - L[i]['t0']).clip(.015))) for i in I]).mean(), (lambda J: spread([(L[i]['p'], np.log(np.array([p[2] - p[1] for p in J[i]['phones']]).clip(.015))) for i in I]).mean())(json.load(open(W + 'm50/info.json')))))
