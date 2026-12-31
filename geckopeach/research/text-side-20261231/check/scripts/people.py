"""The melodies for the control with real people: each one for OUR lengths, Hz in steps of 12.5 ms.
  python3 people.py <melodies.json of melodies.mjs> <parts.json of parts.py with oto, oxo> <times.json> <out.json> [<k.pkl of say.py af_heart> <folder of our sounds <id>.wav, 16 kHz> <reader,reader>]
Letters: o ours, p ours in the range of the teacher, h older network, a middle of o and h (the repair), b middle of o and af_bella, c middle of two draws of our network, d the second draw alone, f ours as wide as a, t the teacher's answer for our lengths, x af_bella;
with the last three: w the teacher's own reading, brought over as the readers are; slt ...: the readers; z: slt with the pitch of the next sentence.
The way of w and the readers: pitch by Praat, times by dynamic time warping of 13 cepstra (without the loudness) between the recording and our sound; then to the middle and the spread of the teacher (all texts of a person together)."""
import json, os, pickle, sys, numpy as np, soundfile as sf
M, P, T = (json.load(open(f)) for f in sys.argv[1:4]); out = sys.argv[4]; G = T['_range']['t']; st = lambda h: 12 * np.log2(np.maximum(np.asarray(h, float), 40) / 100); hz = lambda s: (100 * 2 ** (np.asarray(s) / 12)).round(3).tolist()
tt = lambda n: (np.arange(n) + .5) * .0125 - .004
def fill(h, n): h = np.asarray(h, float); on = h > 0; return np.interp(np.arange(n), np.flatnonzero(on), st(h[on]))
def track(x, fs=16000):
    import parselmouth
    p = parselmouth.Sound(np.asarray(x, float), fs).to_pitch_ac(time_step=.005, pitch_floor=110, pitch_ceiling=400, very_accurate=False, octave_jump_cost=.6, voiced_unvoiced_cost=.2); f = p.selected_array['frequency']; t = p.xs(); on = f > 0; s = st(f[on]); t = t[on]; k = np.abs(s - np.array([np.median(s[max(0, i - 40):i + 41]) for i in range(len(s))])) < 6; return t[k], np.convolve(np.pad(s[k], 3, 'edge'), np.ones(7) / 7, 'valid')
def cep(x):
    n = 400; F = np.lib.stride_tricks.sliding_window_view(np.pad(x, 200), n)[::160] * np.hanning(n); S = np.abs(np.fft.rfft(F, 512)) ** 2; m = lambda f: 2595 * np.log10(1 + f / 700); f = np.fft.rfftfreq(512, 1 / 16000); c = np.linspace(m(80), m(7000), 28); W = np.maximum(0, 1 - np.abs(m(f)[:, None] - c[1:-1]) / (c[1] - c[0])); L = np.log(S @ W + 1e-6 * S.sum(1).max()); k = np.arange(26); C = L @ np.cos(np.pi * (k[:, None] + .5) * np.arange(1, 14) / 26); return np.c_[(C - C.mean(0)) / C.std(0), (lambda e: 2 * (e - e.mean()) / e.std())(L.mean(1))]
def warp(a, b):
    """for each 10 ms of b the time in a, s"""
    A, B = cep(a), cep(b); D = ((A[:, None] - B[None]) ** 2).sum(2) ** .5; n, m = D.shape; q = np.full((n + 1, m + 1), np.inf); q[0, 0] = 0
    for i in range(1, n + 1):
        for j in range(1, m + 1): q[i, j] = D[i - 1, j - 1] + min(q[i - 1, j - 1], q[i - 1, j] + .5, q[i, j - 1] + .5)
    i, j = n, m; R = [[] for _ in range(m)]
    while i and j: R[j - 1].append(i - 1); k = np.argmin([q[i - 1, j - 1], q[i - 1, j] + .5, q[i, j - 1] + .5]); i, j = i - (k != 2), j - (k != 1)
    y = np.array([np.mean(r) for r in R]) * .01; return np.maximum.accumulate(np.convolve(np.pad(y, 2, 'edge'), np.ones(5) / 5, 'valid')), q[n, m] / (n + m)
if __name__ == '__main__':
    J = {}
    for i, r in M.items():
        o = r['o']; n = len(o['hz']); v = np.array(o['voiced'][:n]) > 0; s = st(o['hz']); h = st(r['h'][:n]); c = st(r['c'][0][:n]); a = (s + h) / 2; x, t = (fill(P[i][k]['hz'], n) for k in ('oxo', 'oto'))
        J[i] = dict(o=o, text=r['text'], hz=dict(o=o['hz'], h=hz(h), a=hz(a), b=hz((s + x) / 2), c=hz((s + c) / 2), d=hz(c), f=hz(s[v].mean() + (s - s[v].mean()) * a[v].std() / s[v].std()), t=hz(t), x=hz(x)))
    V = {i: np.array(d['o']['voiced'][:len(d['o']['hz'])]) > 0 for i, d in J.items()}
    def ranged(D): m = np.concatenate([D[i][V[i]] for i in D]).mean(); w = np.mean([D[i][V[i]].std() for i in D]); return {i: hz(G[0] + (D[i] - m) * G[1] / w) for i in D}
    [J[i]['hz'].__setitem__('p', y) for i, y in ranged({i: st(J[i]['o']['hz']) for i in J}).items()]
    if len(sys.argv) > 5:
        K = pickle.load(open(sys.argv[5], 'rb')); ours = {i: sf.read(f'{sys.argv[6]}/{i}.wav')[0] for i in J}; S = {'w': {i: K[i]['x'].astype(float) for i in J}}
        for r in sys.argv[7].split(','): S[r] = {i: sf.read(f'/home/user/wt-diff-dl/r3spk/real/{r}/{i}.wav')[0] for i in J}
        W = {}
        for r, X in S.items():
            D = {}; e = []
            for i, x in X.items():
                y, q = warp(x, ours[i]); e.append(q); W[f'{r} {i}'] = y.round(4).tolist(); t, s = track(x); n = len(J[i]['o']['hz']); D[i] = np.interp(np.interp(tt(n) + .0055, np.arange(len(y)) * .01, y), t, s)
            print(r, 'distance after the warp %.2f' % np.mean(e), 'middle %.1f spread %.2f st' % (np.concatenate([D[i][V[i]] for i in D]).mean(), np.mean([D[i][V[i]].std() for i in D])), 'likeness of the curve to: ' + ' '.join('%s %.2f' % (k, np.mean([np.corrcoef(D[i][V[i]], st(J[i]['hz'][k])[V[i]])[0, 1] for i in D])) for k in 'oahtx'), flush=True)
            [J[i]['hz'].__setitem__(r, y) for i, y in ranged(D).items()]
            if r == sys.argv[7].split(',')[0]:
                I = list(D); [J[i]['hz'].__setitem__('z', y) for i, y in ranged({i: np.interp(np.linspace(0, 1, len(D[i])), np.linspace(0, 1, len(D[j])), D[j]) for i, j in zip(I, I[1:] + I[:1])}).items()]
        json.dump(W, open(out + '.warp', 'w'))
    json.dump(J, open(out, 'w')); print({k: round(float(np.mean([st(J[i]['hz'][k])[V[i]].std() for i in J])), 2) for k in next(iter(J.values()))['hz']})
