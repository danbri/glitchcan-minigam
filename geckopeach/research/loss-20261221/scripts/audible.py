"""Audibility of one 8 % step of each live knob: rms log-mel change (dB, 40 bands, 25 ms / 10 ms) over the frames that change
by more than 0.5 dB, on 5 sentences where the knob is active; no judge. Knobs that change the timing get 'time': seconds.
python3 audible.py <shard> <of>  -> <WORK>/aud-<shard>.json {knob: [dB, share of frames, |duration change| s]}"""
import json, os, sys
import numpy as np
import lossrun, sets, rdesign
def melbank(n=40, nf=257, fs=16000):
    m = lambda f: 2595 * np.log10(1 + f / 700); e = 700 * (10 ** (np.linspace(m(60), m(7800), n + 2) / 2595) - 1)
    f = np.linspace(0, fs / 2, nf); return np.array([np.maximum(0, np.minimum((f - a) / (b - a), (c - f) / (c - b))) for a, b, c in zip(e, e[1:], e[2:])])
MB, W = melbank(), np.hanning(400)
def mel(x):
    F = np.lib.stride_tricks.sliding_window_view(x, 400)[::160] * W
    P = np.abs(np.fft.rfft(F, 512)) ** 2 @ MB.T
    return 10 * np.log10(P + P.max() * 1e-5)
if __name__ == '__main__':
    k, n = int(sys.argv[1]), int(sys.argv[2])
    R = lossrun.Runner('a%d' % k); T = rdesign.knobs(); out = {}
    base = {}
    def b(i):
        if i not in base: base[i] = (R.ask(cmd='plan', knobs={}, text=sets.S150[i], seed=7), mel(R.audio({}, sets.S150[i])))
        return base[i]
    for q, (kn, (v, a, c, lo, hi)) in enumerate(T.items()):
        if q % n != k: continue
        x = c if c is not None else a; r = []
        for i in rdesign.SENT:
            if len(r) == 5: break
            p = R.ask(cmd='plan', knobs={kn: x}, text=sets.S150[i], seed=7)
            if p['fp'] == b(i)[0]['fp']: continue
            m, m0 = mel(R.audio({kn: x}, sets.S150[i])), b(i)[1]
            L = min(len(m), len(m0)); d = np.sqrt(((m[:L] - m0[:L]) ** 2).mean(1)); ch = d > 0.5
            r.append([float(np.sqrt((d[ch] ** 2).mean())) if ch.any() else 0.0, float(ch.mean()), abs(p['dur'] - b(i)[0]['dur'])])
        out[kn] = np.mean(r, 0).round(4).tolist() if r else [0, 0, 0]
    json.dump(out, open(os.path.join(lossrun.WORK, 'aud-%d.json' % k), 'w'), indent=0)
