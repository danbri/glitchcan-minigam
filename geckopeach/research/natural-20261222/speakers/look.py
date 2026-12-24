"""Pictures of alignments: spectrogram 0 to 8 kHz, phone edges, energy (white), voiced instants (red marks).  python3 look.py <spk> <out folder> [n or id,id]     n random training sentences (seed 0), 5 on a page"""
import sys, json, os, numpy as np, soundfile as sf, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
S = '/home/user/wt-diff-dl/r3spk/'; s, o = sys.argv[1:3]; w = sys.argv[3] if len(sys.argv) > 3 else '10'; d = S + s + '/'; A = json.load(open(d + 'al.json')); G = np.load(d + 'al.npz'); SP = json.load(open(S + 'split.json')); os.makedirs(o, exist_ok=True)
tr = sorted(i for i in A if SP[i] == 'train' and (s != 'bdl' or i > 'bdl-b0148')); I = [tr[k] for k in np.random.default_rng(0).choice(len(tr), int(w), False)] if w.isdigit() else w.split(',')
for p in range(0, len(I), 5):
    f, ax = plt.subplots(5, 1, figsize=(24, 20))
    for a, i in zip(ax, I[p:p + 5]):
        x, _ = sf.read(f'{d}wav/{i}.wav'); x = np.append(x[0], x[1:] - .95 * x[:-1]); n = len(x) // 40; xp = np.pad(x, 80); Z = 10 * np.log10(np.abs(np.fft.rfft(np.stack([xp[k * 40:k * 40 + 160] for k in range(n)]) * np.hanning(160), 512)) ** 2 + 1e-7).T; a.imshow(Z, origin='lower', aspect='auto', extent=(0, n * .0025, 0, 8), cmap='gray_r', vmin=Z.max() - 60); e = np.convolve(sf.read(f'{d}wav/{i}.wav')[0] ** 2, np.ones(320) / 320, 'same')[::40]; e = 10 * np.log10(e + 1e-9); a.plot(np.arange(len(e)) * .0025, np.clip((e - e.max() + 50) / 50, 0, 1) * 3, 'c', lw=1)
        g, v = G[i + '|g'], G[i + '|v']; a.plot(g[v > 0], np.full((v > 0).sum(), .1), 'r|', ms=8); a.set_xlim(0, n * .0025); a.set_title(i, fontsize=9)
        for q in A[i]: a.axvline(q[1][0], color='b', lw=.8); a.text((q[1][0] + q[1][3]) / 2, 7.4, q[0], ha='center', color='b', fontsize=10, bbox=dict(fc='w', ec='none', pad=.5, alpha=.8))
    plt.tight_layout(); plt.savefig(f'{o}/{s}-{p // 5}.png', dpi=60); plt.close()
print(I)
