"""First harmonic of the pulse INSIDE the engine (no inverse filter) at other pitches, with the stored curves as today and with those of the natural period.   python3 pitch.py <net.bin> <work folder>"""
import subprocess, json, numpy as np, sys
net, W = sys.argv[1:]; T = '../../training-20261228/scripts/texts.json'; I = 'k1 k3 k5 t1 t4 t8'.split()
for p in (1.2, 1.0, .9, .8, .7):
    for nat in dict.fromkeys((1.0, p)):
        d = f'{W}/{p}-{nat}'; subprocess.run(['nice', 'node', 'folds.mjs', 'text', net, '-', T, ','.join(I), d, 'rate=1.3', f'pitch={p}', 'form=today', 'dump=1', f'natural={nat}'], check=True, stdout=subprocess.DEVNULL); h, f, st = [], [], []
        for i in I:
            q = json.load(open(f'{d}/{i}.json')); s = np.fromfile(f'{d}/{i}.pulse.f32', np.float32); g, a = np.array(q['gci']), np.array(q['logA']); old = None
            for k in range(1, len(g) - 1):
                t = g[k + 1] - g[k]
                if a[k] < -3 or a[k + 1] < -3 or t > .02: old = None; continue
                H = 10 * np.log10(np.abs(np.fft.rfft(np.interp((g[k] + t * np.arange(1024) / 1024) * 48000, np.arange(len(s)), s)))[1:9] ** 2 + 1e-20); h.append(H - 10 * np.log10(np.sum(10 ** (H / 10)))); f.append(1 / t); x = H[0] - H[1]; st.append(abs(x - old)) if old is not None else None; old = x
        m = np.median(h, 0); print(f'pitch {p}, curves for the period x {nat}: {np.median(f):.0f} Hz, harmonics 1 2 3: {m[:3].round(1)} dB, H1-H2 {np.median([x[0] - x[1] for x in h]):+.1f} dB, its step from pulse to pulse {np.median(st):.2f} dB', flush=True)
