"""Spectral distance of fits to the recording: 40 log-mel bands, 60-7600 Hz, 25 ms Hann, 10 ms hop (the measure of tools/copysynth.mjs dist).
  python3 measure.py <dir with ref.json and <id>.wav> <dir with <cond>/<id>.wav> cond,cond,... <out.json> [ids]
Two versions: raw (one level per sentence is matched, nothing else) and normed (each band minus its mean over the sentence, floor 60 dB
under the peak, as in the earlier records). Per phone class and per band group. SE: over sentences."""
import json, sys, os
import numpy as np, soundfile as sf
CL = dict(vowel='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX', liquid='L R', glide='W Y', nasal='M N NG', vstop='B D G', ustop='P T K', vfric='V DH Z ZH', ufric='F TH S SH HH', affr='CH JH')
OF = {p: k for k, v in CL.items() for p in v.split()}
GR = {'<1k': (0, 1000), '1-2.5k': (1000, 2500), '2.5-4.5k': (2500, 4500), '>4.5k': (4500, 8000)}
mel = lambda f: 2595 * np.log10(1 + f / 700); inv = lambda m: 700 * (10 ** (m / 2595) - 1)
pts = inv(np.linspace(mel(60), mel(7600), 42)); NF = 1024
k = np.arange(NF // 2 + 1) * 16000 / NF
W = np.maximum(0, np.minimum((k[None] - pts[:-2, None]) / (pts[1:-1] - pts[:-2])[:, None], (pts[2:, None] - k[None]) / (pts[2:] - pts[1:-1])[:, None]))
mid = pts[1:-1]


def lm(x):
    x = np.pad(x, (200, 400)); T = (len(x) - 400) // 160
    f = np.stack([x[i * 160:i * 160 + 400] for i in range(T)]) * np.hanning(400)
    return 10 * np.log10(np.abs(np.fft.rfft(f, NF)) ** 2 @ W.T + 1e-9)


def dist(x, y, phones):
    n = min(len(x), len(y)); X, Y = lm(x[:n]), lm(y[:n])
    X, Y = np.maximum(X, X.max() - 60), np.maximum(Y, Y.max() - 60)
    cls = np.array(['sil'] * len(X), object)
    for p in phones:
        cls[int(np.ceil(p['t0'] * 100)):int(np.ceil(p['t1'] * 100))] = OF.get(p['p'], 'sil')
    sp = cls != 'sil'
    Y1 = Y - np.median((Y - X)[sp])
    D = dict(raw=np.maximum(Y1, X.max() - 60) - X, normed=(Y - Y.mean(0)) - (X - X.mean(0)))
    out = {}
    for m, d in D.items():
        fr = np.sqrt((d ** 2).mean(1))
        for g in ['all', 'vowel', 'liquid', 'glide', 'nasal', 'vstop', 'ustop', 'vfric', 'ufric', 'affr']:
            s = sp if g == 'all' else cls == g
            if s.sum(): out[m + '|' + g] = float(fr[s].mean())
        for g, (a, b) in GR.items():
            q = (mid >= a) & (mid < b)
            for cn, s in (('all', sp), ('vowel', cls == 'vowel')):
                out[f'{m}|{cn}|{g}'] = float(np.sqrt((d[s][:, q] ** 2).mean()))
    return out


if __name__ == '__main__':
    ref, D, conds, o = sys.argv[1:5]
    R = {r['id']: r for r in json.load(open(ref + '/ref.json'))}
    ids = sys.argv[5].split(',') if len(sys.argv) > 5 else None
    res = {}
    for c in conds.split(','):
        for i, r in R.items():
            p = f'{D}/{c}/{i}.wav'
            if os.path.exists(p) and (ids is None or i in ids):
                y, fs = sf.read(p); x, _ = sf.read(f'{ref}/{i}.wav')
                res.setdefault(c, {})[i] = dist(x, y, r['phones'])
    out = {}
    for c, d in res.items():
        ks = sorted({q for v in d.values() for q in v})
        out[c] = {q: (round(float(np.mean([v[q] for v in d.values() if q in v])), 2), round(float(np.std([v[q] for v in d.values() if q in v], ddof=1) / np.sqrt(max(1, len(d)))) if len(d) > 1 else 0, 2)) for q in ks}
        print(f'{c:12s} n={len(d)}', ' '.join(f'{q[4:]}={out[c][q][0]}' for q in ('raw|all', 'raw|vowel', 'raw|nasal', 'raw|liquid', 'raw|ustop', 'raw|ufric')), '| vowel bands', [out[c][f'raw|vowel|{g}'][0] for g in GR], '| normed all, vowel', out[c]['normed|all'][0], out[c]['normed|vowel'][0])
    json.dump(dict(mean_se=out, per_sentence=res), open(o, 'w'))
