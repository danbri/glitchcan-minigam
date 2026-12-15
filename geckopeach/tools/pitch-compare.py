"""Compare pitch contours of WAV folders (same file names in each): pYIN track, plot, range in semitones.
    python3 -I geckopeach/tools/pitch-compare.py DIR1,DIR2,... out.png
Prints per folder: p5-p95 range (st), roughness (rms 2nd difference of st per 5 ms frame), end of voicing
re median (st). Needs librosa, soundfile, matplotlib (pip install). Why and the numbers: the geckopeach skill, "Prosody".
"""
import sys, glob, os, json, numpy as np, librosa, soundfile as sf
import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
srcs = sys.argv[1].split(',')   # dirs
out = sys.argv[2]
ids = sorted(os.path.basename(p)[:-4] for p in glob.glob(srcs[0] + '/*.wav'))
def track(p):
    y, sr = sf.read(p); y = y if y.ndim == 1 else y.mean(1)
    if sr != 24000: y = librosa.resample(y, orig_sr=sr, target_sr=24000)
    f0, v, _ = librosa.pyin(y, fmin=60, fmax=300, sr=24000, frame_length=1024, hop_length=120)
    t = np.arange(len(f0)) * 120 / 24000
    return t, np.where(v, f0, np.nan)
def stats(t, f):
    ok = ~np.isnan(f); fv = f[ok]; st = 12*np.log2(fv/np.median(fv))
    rng = np.percentile(st,95)-np.percentile(st,5)
    # roughness: within voiced runs, rms of 2nd difference of st (per 5 ms frame)
    s = 12*np.log2(f/np.nanmedian(f)); d2 = s[2:]-2*s[1:-1]+s[:-2]; d2 = d2[~np.isnan(d2)]
    # final: last 250 ms of voicing, st change last vs median
    tv = t[ok]; last = st[tv > tv[-1]-0.25]
    return rng, float(np.sqrt(np.mean(d2**2))), float(st[-3:].mean())
fig, axs = plt.subplots(len(ids), 1, figsize=(11, 2.3*len(ids)), squeeze=False)
tab = {s: [] for s in srcs}
for r, i in enumerate(ids):
    ax = axs[r][0]
    for s in srcs:
        p = s + '/' + i + '.wav'
        if not os.path.exists(p): continue
        t, f = track(p); rg, rough, fin = stats(t, f); tab[s].append((rg, rough, fin))
        ax.plot(t, 12*np.log2(f/100), label='%s %.1f st' % (os.path.basename(s).replace('out-',''), rg))
    ax.set_title(i, fontsize=9); ax.set_ylabel('st re 100 Hz'); ax.grid(alpha=.3); ax.legend(fontsize=7, loc='upper right')
plt.tight_layout(); plt.savefig(out, dpi=70)
for s in srcs:
    a = np.array(tab[s]); print('%-12s range p5-p95 mean %.2f st (min %.1f max %.1f)  roughness %.3f  end re median %+.1f st' % (os.path.basename(s), a[:,0].mean(), a[:,0].min(), a[:,0].max(), a[:,1].mean(), a[:,2].mean()))
    print('   per sentence', ' '.join('%.1f' % x for x in a[:,0]))
