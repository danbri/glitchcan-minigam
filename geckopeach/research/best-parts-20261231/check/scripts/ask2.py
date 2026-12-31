"""The same from the sound (Praat): python3 ask2.py <folder of say.mjs> <form,form>     end: middle pitch of the last 60 ms of voice minus the middle of the sentence, semitones; up: the same minus the lowest pitch of the last 0.3 s of voice."""
import glob, os, sys, numpy as np, soundfile as sf, parselmouth
for n in sys.argv[2].split(','):
    w = n[0] == 'w' or n == 'heart'; R = {}
    for f in sorted(glob.glob(f'{sys.argv[1]}/{n}/*/*.wav')):
        x, fs = sf.read(f); p = parselmouth.Sound(x.astype(float), fs).to_pitch_ac(time_step=.005, pitch_floor=110 if w else 60, pitch_ceiling=450 if w else 300, octave_jump_cost=.6); h = p.selected_array['frequency']; v = 12 * np.log2(h[h > 0] / 100); e = np.median(v[-12:]); R.setdefault(os.path.basename(f)[:3], []).append((e - np.median(v), e - np.median(np.sort(v[-60:])[:6])))
    for g, t in (('y', 'questions'), ('z', 'statements')): q = np.array([np.mean(r, 0) for i, r in R.items() if i[0] == g]); print(f'{n:8} {t:10} end %+.1f (%.1f)  up %.1f; up by 2 or more in %d of %d' % (q[:, 0].mean(), q[:, 0].std(ddof=1) / len(q) ** .5, q[:, 1].mean(), (q[:, 1] >= 2).sum(), len(q)))
