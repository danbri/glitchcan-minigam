"""The pulse inside the engine (no inverse filter) at other pitches: level of harmonics 1 to 3 and the band over 2.5 kHz. Man 3 from text.   python3 pitch.py"""
import subprocess, json, numpy as np, os, sys
W = '/home/user/wt-diff-dl/folds/px/'; T = '../../training-20261228/scripts/texts.json'
for p in (1.2, 1.0, .9, .8, .7):
    d = f'{W}{p}'; subprocess.run(['nice', 'node', 'dump.mjs', 'text', '../../../data/net-man3.bin', '-', T, 'k1,k3,k5,t1,t4,t8', d, 'rate=1.3', f'pitch={p}'], check=True, stdout=subprocess.DEVNULL); h, f, l = [], [], []
    for i in 'k1 k3 k5 t1 t4 t8'.split():
        q = json.load(open(f'{d}/{i}.json')); s = np.fromfile(f'{d}/{i}.src.f32', np.float32).reshape(3, -1); g = np.array(q['gci']); a = np.array(q['logA'])
        for k in range(1, len(g) - 1):
            t = g[k + 1] - g[k]
            if a[k] < -3 or a[k + 1] < -3 or t > .02: continue
            x = np.interp((g[k] + t * np.arange(1024) / 1024) * 48000, np.arange(s.shape[1]), s[0] + s[1]); H = np.abs(np.fft.rfft(x)) ** 2; L = np.interp((g[k] + t * np.arange(1024) / 1024) * 48000, np.arange(s.shape[1]), s[0]); fr = np.arange(513) / t; h.append(10 * np.log10(H[1:4] / H[1:9].sum())); f.append(1 / t); l.append(10 * np.log10(H[(fr > 2500) & (fr < 4500)].sum() / H[(fr > 1000) & (fr < 2500)].sum()))
    h = np.median(h, 0); print(f'pitch {p}: {np.median(f):.0f} Hz, H1 H2 H3 dB {h.round(1)}, H1-H2 {h[0]-h[1]:+.1f}, 2.5-4.5 against 1-2.5 kHz in the pulse {np.median(l):.1f} dB', flush=True)
