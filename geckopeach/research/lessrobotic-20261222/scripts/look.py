"""Spectrogram and pitch track of clips.  python3 -I look.py <root> <out.png> <name>:<id> ..."""
import sys
import matplotlib; matplotlib.use('Agg')
import matplotlib.pyplot as plt, numpy as np, parselmouth, soundfile as sf
from scipy.signal import resample_poly, spectrogram
L = sys.argv[3:]; fig, ax = plt.subplots(len(L), 1, figsize=(18, 4.2 * len(L)))
for a, q in zip(ax, L):
    n, i = q.split(':'); x, fs = sf.read(f'{sys.argv[1]}/{n}/{i}.wav'); x = resample_poly(x, 1, 3); fs = 16000
    f, t, S = spectrogram(np.append(0, np.diff(x)), fs, 'hann', 160, 128, 512); D = 10 * np.log10(S + 1e-14); a.pcolormesh(t, f, D, vmin=D.max() - 60, vmax=D.max(), cmap='Greys', shading='auto')
    p = parselmouth.Sound(x, fs).to_pitch_cc(.005, 60, 15, False, .03, .45, .01, .35, .14, 300); y = p.selected_array['frequency']; y[y == 0] = np.nan
    b = a.twinx(); b.plot(p.xs(), y, 'r.', ms=3); b.set_ylim(50, 350); a.set_title(q)
plt.tight_layout(); plt.savefig(sys.argv[2], dpi=60)
