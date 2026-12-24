"""Pictures: pitch of each period (dots) and the smoothed line, over the spectrogram with the formants.   python3 pic.py out.png <wav> ...   (one row for each file)"""
import sys, os; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import waver as W, numpy as np, matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
F = sys.argv[2:]; fig, ax = plt.subplots(2 * len(F), 1, figsize=(17, 4.4 * len(F)), gridspec_kw=dict(height_ratios=[1.2, 1] * len(F)), constrained_layout=True)
for k, f in enumerate(F):
    x = W.load(f); O, m = W.tracks(x); a, b = ax[2 * k], ax[2 * k + 1]; R = W.periods(x)[0]
    for o in O:
        r = o['r']; a.plot(r[:, 0], -12 * np.log2(r[:, 1] * m), '.', ms=4, color='#999'); a.plot(o['t'], W.smooth(o['st'], .009) - 12 * np.log2(m / 100), color='#c33', lw=1.2); a.plot(o['t'], W.smooth(o['st'], .066) - 12 * np.log2(m / 100), color='#36c', lw=.8)
        a.plot(o['t'], (o['lv'] - o['lv'].max()) / 5 - 5, color='#393', lw=.8)
        for i, j in o['parts']: a.axvspan(o['t'][i], o['t'][j - 1], color='#fd8', alpha=.35); [b.plot(o['t'][i:j], o['fm'][i:j, q], '.', ms=2, color='#c00') for q in range(3)]
    a.set_ylim(-10, 9); a.grid(alpha=.3); a.set_title('%s  median %.0f Hz' % ('/'.join(f.split('/')[-3:]), m), fontsize=9); b.specgram(x, 256, 16000, noverlap=224, cmap='gray_r', vmin=-150, vmax=-75); b.set_ylim(0, 4500)
    for q in (a, b): q.set_xlim(0, len(x) / 16000)
fig.savefig(sys.argv[1], dpi=60)
