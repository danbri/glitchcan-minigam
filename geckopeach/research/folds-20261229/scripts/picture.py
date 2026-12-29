"""Picture of one pulse in four vowels: a person, the fitted engine, man 3 - what inverse filtering of the sound gives, and what the engine really puts in.   python3 picture.py <out.png>"""
import sys
from src import *
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
R = {n: pickle.load(open(f'{W}rows-{n}.pkl', 'rb')) for n in ('rec', 'man3rec', 'fit')}; D = data()
# four places: the vowel periods (inside a voiced part) of the recording: middle, loudest, highest, lowest
C = []
for s, r in enumerate(R['rec']):
    for k, v in r.items():
        if v['p'] in VOWEL and all(j in r for j in range(k - 3, k + 4)) and all(k in R[n][s] for n in R): C.append((s, k, v['lev'], 1 / v['T']))
L, F = np.array([c[2] for c in C]), np.array([c[3] for c in C]); z = lambda v: (v - np.median(v)) / v.std()
pick = dict(normal=np.argmin(np.abs(z(L)) + np.abs(z(F))), loud=np.argsort(L - 3 * np.abs(z(F)))[-3], high=np.argsort(F)[-4], low=np.argsort(F + 0 * L)[3])
plt.rcParams.update({'font.size': 9, 'axes.spines.top': False, 'axes.spines.right': False}); fig, ax = plt.subplots(5, 4, figsize=(15, 13), sharex='col')
COL = dict(rec='#222222', fit='#2a78d6', man3rec='#d1495b'); NAME = dict(rec='recording of the man', fit='engine fitted to the recording', man3rec='man 3')
for c, (w, n) in enumerate(pick.items()):
    s, k, l, f = C[n]; i = IDS[s]; T = 1000 / f
    ax[0, c].set_title(f'{w}: {R["rec"][s][k]["p"]} in {i[4:]}, {f:.0f} Hz, {l - np.median(L):+.0f} dB')
    for nm in ('rec', 'fit', 'man3rec'):
        y = np.concatenate([R[nm][s][j]['y'] / np.linalg.norm(R[nm][s][k]['y']) * 128 ** .5 for j in (k - 1, k, k + 1)]); t = (np.arange(384) / 128 - 1.35) * T; ax[0, c].plot(t, y, color=COL[nm], lw=1.3, label=NAME[nm])
        fl = np.concatenate([np.cumsum(v - v.mean()) for v in (y[a:a + 128] for a in (0, 128, 256))]); fl -= np.median(np.sort(fl)[:40]); ax[1, c].plot(t, fl / fl.max(), color=COL[nm], lw=1.3)
    for row, nm in ((2, 'fit'), (3, 'man3rec')):
        q = json.load(open(f'{W}{nm}/{i}.json')); g = np.array(q['gci']); kk = np.argmin(np.abs(g - D[i]['gci'][k])); a = np.fromfile(f'{W}{nm}/{i}.src.f32', np.float32).reshape(3, -1); t0 = g[kk]; j = np.arange(int((t0 - 1.35e-3 * T) * 48000), int((t0 + 1.65e-3 * T) * 48000)); t = (j / 48000 - t0) * 1000; e = np.sqrt(np.mean((a[0] + a[1])[j] ** 2)); ax[row, c].plot(t, (a[0] + a[1])[j] / e, color=COL[nm], lw=1.4, label='all the pulse'); ax[row, c].plot(t, a[1][j] / e, color='#888888', lw=1, ls='--', label='stored curves'); ax[row, c].plot(t, a[0][j] / e, color='#e08a00', lw=1.6, label='LF formula'); ax[row, c].set_title(f'Rd {q["Rd"][kk]:.2f}, closes at {q["Te"][kk]:.2f} of the period', fontsize=9)
    for nm in ('rec', 'fit', 'man3rec'):  # what is over 2.5 kHz, size inside 3 periods
        x = sosfiltfilt(HP, D[i]['x'].astype(float)) if nm == 'rec' else wav(f'{W}{nm}/{i}.wav'); h = sosfiltfilt(butter(4, 2500, 'high', fs=FS, output='sos'), x); lo = sosfiltfilt(butter(3, (350, 1000), 'band', fs=FS, output='sos'), x); m = 0 if nm == 'rec' else 94 / FS; j = np.arange(int((D[i]['gci'][k] - 1.4e-3 * T + m) * FS), int((D[i]['gci'][k] + 1.7e-3 * T + m) * FS)); e = np.sqrt(np.mean(lo[j] ** 2)); ax[4, c].plot((j / FS - D[i]['gci'][k] - m) * 1000, h[j] / e - dict(rec=0, fit=1.5, man3rec=3)[nm], color=COL[nm], lw=1)
    for r in range(5): ax[r, c].axvline(0, color='#bbbbbb', lw=.7, zorder=0); ax[r, c].axvline(T, color='#bbbbbb', lw=.7, zorder=0)
    ax[4, c].set_xlabel('ms (thin line: closure of the folds)')
for r, t in enumerate(('from the SOUND:\nderivative of the flow', 'from the SOUND:\nflow', 'inside the engine:\nfitted engine', 'inside the engine:\nman 3', 'the SOUND over 2.5 kHz\n(size against 350-1000 Hz)')): ax[r, 0].set_ylabel(t)
import matplotlib.lines as ml; fig.legend(handles=[ml.Line2D([], [], color=COL[n], label=NAME[n]) for n in COL] + [h for h in ax[3, 0].get_legend_handles_labels()[0][1:]], loc='upper center', ncol=6, frameon=False); plt.tight_layout(rect=(0, 0, 1, .965)); plt.savefig(sys.argv[1], dpi=80)
