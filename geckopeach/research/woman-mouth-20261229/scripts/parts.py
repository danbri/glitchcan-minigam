"""Which part of our sound makes the distance to her? One part of our sound (chain.py, <form>-pulses: her picture, times and pulses) is replaced by the same part of her own sound; method and functions of ../../natural-20261222/plansound/lack.py.
  python3 parts.py <listen.pkl of person.py> <out.json> <folder of wav files> [...]
Prints the distance (dB, minus the distance of her sound with other noise) of our sound, and how much of it goes away with each part of hers: size of the harmonics (mouth, tube, form of the pulse), phase, irregular part of the voice (breath, folds), all sound without voice (hisses, bursts, pauses), loudness (20 ms). Then the mean difference ours less hers in the levels of 32 bands, by group of sounds."""
import json, os, pickle, sys, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../../natural-20261222/plansound'); import lack as L
D = pickle.load(open(sys.argv[1], 'rb'))['D']; out = sys.argv[2]; O = json.load(open(out)) if os.path.exists(out) else {}
G = dict(vowels='AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW', nasals='M N NG', liquids='L R W Y', hisses='S Z SH ZH F V TH DH HH CH JH', stops='P T K B D G'); G = {p: g for g, v in G.items() for p in v.split()}
lev = lambda x: np.convolve(x ** 2, L.H20, 'same')
for f in sys.argv[3:]:
    R, C = {}, {}
    for i, d in D.items():
        x = L.sosfiltfilt(L.lp, d['x'].astype(float)); n = len(x); g, v = d['gci'], d['vo'] > 0; fx = L.feat(x); y, _ = L.load(f'{f}/{i}.wav', x); xr, xi = L.split(x, g, v); yr, yi = L.split(y, g, v); _, w0 = L.voiced(x, x, g, v, 'x', 'x'); rng = np.random.default_rng(0); wn = np.sin(np.pi * (np.arange(320) + .5) / 320); u = np.zeros(n)
        for a in range(0, n - 320, 160): q = np.fft.rfft(x[a:a + 320] * wn); u[a:a + 320] += np.fft.irfft(np.abs(q) * np.exp(2j * np.pi * rng.random(161))) * wn
        fl = L.dist(L.feat((xr + np.roll(xi, int(np.median(np.diff(g)) * L.FS))) * w0 + u * (1 - w0)), fx)[0]; e = lev(x)
        S = dict(ours=y, irregular=yr + xi, phase=L.voiced(y, x, g, v, 'x', 'y')[0], size=L.voiced(y, x, g, v, 'y', 'x')[0], no_voice=y * w0 + x * (1 - w0), loudness=y * np.sqrt(np.clip(e / (lev(y) + e.max() * 1e-7), 0, 1e4)))
        for k, s in S.items(): R.setdefault(k, []).append(L.dist(L.feat(s), fx)[0] - fl)
        a, b = L.feat(y)[0], fx[0]; m = np.maximum(a, b) > max(a.max(), b.max()) - 40
        for p, (t0, _, _, t1), _ in d['al']:
            if p in G: j = slice(int(t0 * L.FS), int(t1 * L.FS), 80); C.setdefault(G[p], []).append((np.where(m[:, j], a[:, j] - b[:, j], np.nan), np.where(m[:, j], abs(a[:, j] - b[:, j]), np.nan)))
    M = {k: float(np.mean(v)) for k, v in R.items()}; o = dict(distance={k: round(v, 2) for k, v in M.items()}, groups={g: dict(size=round(float(np.nanmean(np.concatenate([q[1] for q in v], 1))), 2), share_of_time=sum(q[0].shape[1] for q in v), bands=[round(float(z), 1) for z in np.nanmean(np.concatenate([q[0] for q in v], 1), 1)[:].reshape(8, 4).mean(1)]) for g, v in C.items()}); T = sum(g['share_of_time'] for g in o['groups'].values()); [g.update(share_of_time=round(g['share_of_time'] / T, 2)) for g in o['groups'].values()]; O[os.path.basename(os.path.normpath(f))] = o
    print(f, {k: v for k, v in o['distance'].items()}); [print('   %-8s' % g, v) for g, v in o['groups'].items()]
json.dump(O, open(out, 'w'), indent=1)
