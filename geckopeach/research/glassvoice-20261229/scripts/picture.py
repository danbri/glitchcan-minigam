"""Spectrogram and pitch of one sentence in some voices.  python3 -I picture.py <out.png> <id> <title>=<folder> ..."""
import sys
import numpy as np, parselmouth, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
from scipy.io import wavfile
out, id_, *sets = sys.argv[1:]
fig, ax = plt.subplots(len(sets), 1, figsize=(11, 2.7 * len(sets)), sharex=True)
for a, s in zip(ax, sets):
    t, d = s.split('='); fs, x = wavfile.read(f'{d}/{id_}.wav'); x = x / 32768; x = x / np.sqrt(np.mean(x * x))
    a.specgram(x + 1e-7 * np.random.default_rng(0).standard_normal(len(x)), 1024, fs, noverlap=896, cmap='magma', vmin=-110, vmax=-35); a.set_ylim(0, 16000); a.set_title(t, loc='left', fontsize=10); a.set_ylabel('Hz')
    q = parselmouth.Sound(x, fs).to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=400); f = q.selected_array['frequency']; f = np.where(f > 0, f, np.nan)
    b = a.twinx(); b.plot(q.xs(), f, 'c.', ms=3); b.set_ylim(50, 400); b.set_ylabel('pitch, Hz (blue)')
ax[-1].set_xlabel('s'); plt.tight_layout(); plt.savefig(out, dpi=75)
