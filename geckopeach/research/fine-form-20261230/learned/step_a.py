"""Step A: the learned source in the true envelope of the teacher.   python3 step_a.py <net.npz> <work folder with in-<who>, s-<who>> <out folder> <name> [number of sentences] [numbers of the person: n0,n2,period,quiet (in standard deviations)]
-> <out>/<who>-<name>/<id>.flac; the first time also <who>-true, <who>-ours, <who>-high (true under 3.4 kHz, ours over it: the best that can come out)."""
import json, os, pickle, sys; H0 = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H0, H0 + '/../scripts']; import numpy as np, soundfile as sf, make as MK, source as S, lack as L, real as R, data as D, speak as K, pulsenet as G; from scipy.signal import resample_poly
net, W0, out, name = sys.argv[1:5]; n = int(sys.argv[5]) if len(sys.argv) > 5 else 24; per = [float(v) for v in sys.argv[6].split(',')] if len(sys.argv) > 6 else None; W = K.load(net); IDS = json.load(open(H0 + '/../../where-lost-20261230/data/texts.json'))['choice']; hi = np.interp(S.HZ, (3200, 3600), (0, 1))
def white(x, p):
    """a source as a sound -> spectra of its pulses, windows as in source.cut"""
    g, F = p['g'], np.zeros_like(p['R'])
    for j, k in enumerate(p['k']):
        a, b, c = int(np.ceil(g[k - 1] * S.FS)), int(np.floor(g[k + 1] * S.FS)), int(round(p['at'][j] * S.FS)); t = np.arange(a, b + 1) / S.FS - g[k]; w = np.where(t < 0, .5 + .5 * np.cos(np.pi * t / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * t / (g[k + 1] - g[k]))); F[j] = np.fft.rfft(np.roll(np.pad(x[a:b + 1] * w, (0, S.NF - (b + 1 - a))), a - c)) * np.exp(1j * S.W * (p['at'][j] * S.FS - c))
    return F
for who in ('woman', 'man'):
    P = pickle.load(open(f'{W0}/in-{who}/person.pkl', 'rb'))['D']; q = per or ([-.6, -.5, -.4, -.6] if who == 'woman' else [.6, .3, .4, -.7])
    for r, i in enumerate(list(IDS)[:n]):
        d = P[i]; x = S.sosfiltfilt(L.lp, d['x'].astype(float)); g, v = np.asarray(d['gci'], float), np.asarray(d['vo']) > 0; t = S.cut(x, g, v); y, _ = MK.ours(f'{W0}/s-{who}/heard/{i}.wav', x); o = S.cut(y, g, v, t); Ro = o['R'] * np.exp(-1j * S.W * S.FS * (o['at'] - t['at'])[:, None]); F = {}
        if not os.path.exists(f'{out}/{who}-true/{i}.flac'): F = dict(true=t['R'], ours=Ro, high=t['R'] * (1 - hi) + Ro * hi)
        rng = np.random.default_rng(r); st, en = np.zeros(len(t['k'])), np.zeros(len(t['k'])); e = np.flatnonzero(np.diff(np.r_[False, v, False])).reshape(-1, 2)
        for a, b in e: m = (g[t['k']] >= g[a]) & (g[t['k']] <= g[b - 1]); st[m], en[m] = g[a], g[b - 1]
        c = np.c_[D.seen(D.loud(D.picture(d['x'].astype(float))), t['at'], t['T'], st, en), np.tile(q, (len(t['k']), 1))]; s, _ = K.say(W, c, t['line'], t['T'], t['run'], rng.standard_normal((len(c), G.NZ)), K.bands(rng.standard_normal((G.NB, len(x))), 16000), 16000, len(x)); F[name] = white(s, t) * (1 - hi) + Ro * hi
        for k, q_ in F.items(): z = S.sound(x, t, R=q_); f = f'{out}/{who}-{k}'; os.makedirs(f, exist_ok=True); sf.write(f'{f}/{i}.flac', np.clip(z / np.sqrt((z ** 2).mean()) * .05, -.99, .99), 16000)
print(name, 'ready')
