"""The end of each sentence, new against present.   python3 ends.py <folder y> <present> <new> <texts.json>
end: middle pitch of the last 60 ms of voice against the middle of the sentence; up: the same against the lowest pitch of the last 0.3 s; semitones, mean of the noises. dur: s. Flags: a yes-or-no question (y..) that lost its rise of 2, an end that moved by more than 1."""
import glob, json, os, sys, numpy as np, soundfile as sf, parselmouth
d, a, b, T = sys.argv[1:]; T = json.load(open(T)); w = a[0] == 'w'
def one(f):
    x, fs = sf.read(f); p = parselmouth.Sound(x.astype(float), fs).to_pitch_ac(time_step=.005, pitch_floor=110 if w else 60, pitch_ceiling=450 if w else 300, octave_jump_cost=.6); h = p.selected_array['frequency']; v = 12 * np.log2(h[h > 0] / 100); e = np.median(v[-12:]); return e - np.median(v), e - np.median(np.sort(v[-60:])[:6]), np.percentile(v, 95) - np.percentile(v, 5), len(x) / fs
R = {n: {i: np.mean([one(f) for f in sorted(glob.glob(f'{d}/{n}/*/{i}.wav'))], 0) for i in T} for n in (a, b)}; bad = 0
for i in T:
    p, q = R[a][i], R[b][i]; f = ('LOST RISE ' if i[0] == 'y' and p[1] >= 2 > q[1] else '') + ('END MOVED' if abs(q[0] - p[0]) > 1 else ''); bad += bool(f)
    if i[0] == 'y' or f or abs(q[3] - p[3]) > .01: print(i, 'end %+.1f -> %+.1f, up %.1f -> %.1f' % (p[0], q[0], p[1], q[1]), 's %.2f %.2f' % (p[3], q[3]), f, T[i])
for g in 'ywzq': I = [i for i in T if i[0] == g]; D = np.array([R[b][i] - R[a][i] for i in I]); print(g, len(I), 'end moved: mean %+.2f, most %.2f | up by 2 or more: %d -> %d | range %+.2f' % (D[:, 0].mean(), np.abs(D[:, 0]).max(), *(sum(R[n][i][1] >= 2 for i in I) for n in (a, b)), D[:, 2].mean()))
print('flags', bad)
