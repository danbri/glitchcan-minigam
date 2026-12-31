"""The melodies of ../README.md, section 3, in the recordings of pick2.py (WORLD, only the pitch changes; as reader-melody-20261231/scripts/fair.py).   python3 inside.py <recordings> <falls.json> <page folder> <out folder> [name=options of the person, JSON ...]      ONLY=name,name      -> <out>/<name>/1/<clip>.wav, 16 kHz; <out>/ends.json: end of the reader and of each melody
Plain questions: own4 p ask pfall ownrise ownfall. Question words: own4 p r (only the network of the readers) r25 (a quarter of the older network) last1 (p, the last strong syllable 1 semitone higher)."""
import json, os, sys, numpy as np, soundfile as sf, pyworld as pw; from scipy.signal import resample_poly; from columns import load
src, falls, page, out, *more = sys.argv[1:]; C = json.load(open(src + '/clips.json')); FALL = {int(k): np.array(v) for k, v in json.load(open(falls)).items()}; only = set(os.environ.get('ONLY', '').split(',')) - {''}; ends = json.load(open(out + '/ends.json')) if os.path.exists(out + '/ends.json') else {}; st = lambda f: 12 * np.log2(np.maximum(f, 1) / 100)
def tail(a): n = len(a) - 1; f = n; f = next((i for i in range(n, max(-1, n - 3), -1) if a[i]), max(0, n - 1)); return f
def fall(y, a):
    f = tail(a); y = y.copy(); m = y[:f].mean() if f else 0.; y[f:] = m + FALL[len(y) - 1 - f]; return y
def up(y): return float(y[-1, -1] - y[-2:].min())
for p in dict.fromkeys(c['table'] for c in C.values()):
    T, J, Y, rise = load([p], page, out); at = {j: i for i, j in enumerate(J)}; F = T.first; extra = {a.split('=', 1)[0]: load([p], page, out, ask=json.loads(a.split('=', 1)[1])) for a in more}
    for c, q in C.items():
        if q['table'] != p: continue
        i, j = at[q['row']], q['row']; a = T.accent[F[j]:F[j + 1]]; own = Y['full'][i]; P = Y['p'][i]
        if q['kind'] == 'yn': A = dict(own4=own, p=P, ask=Y['ask'][i], pfall=fall(P, a), ownrise=Y['ownrise'][i], ownfall=fall(own, a))
        else: r = Y['r'][i]; last = P.copy(); last[tail(a)] += 1; A = dict(own4=own, p=P, r=r, r25=(P + r) / 2, last1=last)
        for n, e in extra.items(): A[n] = e[2]['ask'][i]
        ends[c] = dict(sex=q['sex'], reader=q['reader'], up={n: round(up(y), 2) for n, y in A.items()}, high={n: round(float(y[-1, -1] - np.median(y)), 2) for n, y in A.items()})
        A = {n: y for n, y in A.items() if (not only or n in only) and not os.path.exists(f'{out}/{n}/1/{c}.wav')}
        if not A: continue
        x, sr = sf.read(f'{src}/{q["id"]}.wav'); x = x.astype(np.float64); f0, t = pw.harvest(x, sr, *((60, 350) if q['sex'] == 'M' else (90, 600)), 5.); f0 = pw.stonemask(x, f0, t, sr); on = f0 > 0; env = pw.cheaptrick(x, f0, t, sr), pw.d4c(x, f0, t, sr); m, w = T.who[q['reader']]; k = w / T.width[q['sex']]
        R = np.array(T.S[j]['times']); g = (R[:, :1] + (R[:, 1:] - R[:, :1]) * (np.array([.04, .35, .65, .96]) - .04) / .92).reshape(-1); g = np.maximum.accumulate(g + np.arange(len(g)) * 1e-6)
        for n, y in A.items():
            s = m + k * np.interp(t, g, y.reshape(-1)); z = np.r_[pw.synthesize(np.where(on, 100 * 2 ** (np.clip(s, m - 16, m + 18) / 12), 0.), *env, sr, 5.), np.zeros(int(.4 * sr))]; os.makedirs(f'{out}/{n}/1', exist_ok=True); sf.write(f'{out}/{n}/1/{c}.wav', np.clip(resample_poly(z, 2, 3) if sr == 24000 else z, -1, 1), 16000, subtype='PCM_16')
    json.dump(ends, open(out + '/ends.json', 'w'))
print(len(ends), 'clips')
