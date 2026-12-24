"""Picture: spectrogram to 24 kHz and three periods of a vowel, of one text for several networks.   python3 look.py <root> <id> <out.png> <t0> <net> ..."""
import sys, json, numpy as np, soundfile as sf, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
R, i, out, t0 = sys.argv[1:5]; t0 = float(t0); N = sys.argv[5:]; fg, ax = plt.subplots(len(N), 2, figsize=(17, 3.1 * len(N)), gridspec_kw=dict(width_ratios=[3, 1]))
for (a, b), n in zip(ax, N):
    x, fs = sf.read(f'{R}/{n}-s0/{i}.wav'); a.specgram(x, 720, fs, noverlap=600, vmin=-140, vmax=-45, cmap='magma'); a.set_title(n, loc='left'); a.set_ylim(0, fs / 2); k = slice(int(t0 * fs), int((t0 + .035) * fs)); b.plot(np.arange(k.start, k.stop) / fs, x[k], lw=.8); b.grid(alpha=.3)
    for p, u, v in json.load(open(f'{R}/{n}-s0/info.json'))[i]['phones']: a.text((u + v) / 2, fs * .47, p, color='w', fontsize=7, ha='center')
plt.tight_layout(); plt.savefig(out, dpi=62)
