#!/usr/bin/env python3
"""How much does a voice vary? Direct measures without a transcript, World envelope in 24 mel bands (0.1 to 7 kHz), voiced frames, level of each frame taken away.   python3 vary.py <out.json> <folder> ...
gv = SD over the voiced frames, mean of the bands, dB (gvlo gvmid gvhi: under 1.2, 1.2 to 3.4, over 3.4 kHz); mov = rms change in 20 ms, dB; fine = rms of the cepstrum 13 to 40 of the envelope, dB; lev = SD of the level, dB; st = SD of the pitch, semitones."""
import os; os.environ.setdefault('OMP_NUM_THREADS', '1')
import sys, glob, json, numpy as np, soundfile as sf, pyworld as pw
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H + '/../ear/scripts'); from norm import norm
mel = lambda f: 2595 * np.log10(1 + f / 700); E = 700 * (10 ** (np.linspace(mel(100), mel(7000), 26) / 2595) - 1); F = np.arange(513) * 16000 / 1024
FB = np.array([np.interp(F, E[i:i + 3], [0, 1, 0], 0, 0) for i in range(24)]); FB /= FB.sum(1, keepdims=True); C = E[1:-1]
def analyse(x):
    x = np.asarray(x, np.float64); f0, t = pw.dio(x, 16000, f0_floor=60, f0_ceil=500, frame_period=5); f0 = pw.stonemask(x, f0, t, 16000); return f0, t, pw.cheaptrick(x, f0, t, 16000, fft_size=1024)
def measure(x):
    f0, t, sp = analyse(x); e = 10 * np.log10(sp.mean(1) + 1e-12); v = (f0 > 0) & (e > np.percentile(e, 95) - 25)
    if v.sum() < 40: return None
    L = 10 * np.log10(sp @ FB.T + 1e-12); S = L - L.mean(1, keepdims=True); sd = S[v].std(0); q = v[4:] & v[:-4]; c = np.fft.irfft(10 * np.log10(sp[v][:, :449] + 1e-12), axis=1)[:, 13:41]
    return dict(gv=sd.mean(), gvlo=sd[C < 1200].mean(), gvmid=sd[(C >= 1200) & (C < 3400)].mean(), gvhi=sd[C >= 3400].mean(), mov=np.sqrt(((S[4:] - S[:-4])[q] ** 2).mean()), fine=np.sqrt(2 * (c ** 2).sum(1).mean()), lev=e[v].std(), st=(12 * np.log2(f0[v])).std())
if __name__ == '__main__':
    out = sys.argv[1]; J = json.load(open(out)) if os.path.exists(out) else {}
    for d in sys.argv[2:]:
        for f in sorted(glob.glob(d + '/*.wav')):
            k = '/'.join(f.split('/')[-2:])
            if k in J: continue
            try: x, fs = sf.read(f); r = measure(norm(x, fs, 1)[:160000])
            except Exception as e: print('bad', k, e); continue
            if r: J[k] = {a: round(float(b), 3) for a, b in r.items()}
        json.dump(J, open(out, 'w'), indent=0)
    print('done', out, len(J), flush=True)
