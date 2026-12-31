"""The end of a statement from the sound, the same measure for recordings and for our voices (own code of this check, no pitch points).   tail(x, fs) -> semitones or None
up: middle pitch of the last 80 ms of voice less the lowest (5 values, middle) of the last 0.4 s of voice; high: the same end less the middle of all voice; fall: end less the start of the last 0.4 s.
Two runs of Praat: the second looks only near the usual pitch of the first. A last piece of voice under 60 ms alone after a gap, or 20 dB under the loudest place, does not count."""
import numpy as np
def tail(x, fs):
    import parselmouth
    s = parselmouth.Sound(np.asarray(x, float), fs); f = s.to_pitch_ac(.01, 60, pitch_ceiling=550, octave_jump_cost=.5).selected_array['frequency']; v = f[f > 0]
    if len(v) < 20: return None
    q1, q3 = np.percentile(v, [25, 75]); p = s.to_pitch_ac(.005, max(50, .6 * q1), octave_jump_cost=.8, voicing_threshold=.4, pitch_ceiling=min(700, 2.2 * q3)); f = p.selected_array['frequency']; t = p.xs(); w = int(.03 * fs)
    e = np.convolve(np.asarray(x, float) ** 2, np.ones(w) / w, 'same')[np.clip((t * fs).astype(int), 0, len(x) - 1)]; ok = (f > 0) & (e > e.max() * 10 ** -3.); i = np.flatnonzero(ok)
    if len(i) < 40: return None
    r = np.split(i, np.flatnonzero(np.diff(i) > 1) + 1)
    while len(r) > 1 and len(r[-1]) < 12: r.pop()
    i = np.concatenate(r); y = 12 * np.log2(f[i] / 100); k = i > i[-1] - 80; l = y[k]
    if len(l) < 16: return None
    end = np.median(l[-16:]); return [float(end - np.median(np.sort(l)[:5])), float(end - np.median(y)), float(end - np.median(l[:10]))]
if __name__ == '__main__':
    import glob, json, os, sys, soundfile as sf # python3 sound.py <folder of say.mjs> <person,person> <out.json>
    R = {}
    for n in sys.argv[2].split(','):
        q = {}
        for g in sorted(glob.glob(f'{sys.argv[1]}/{n}/*/*.wav')): r = tail(*sf.read(g)); r and q.setdefault(os.path.basename(g)[:-4], []).append(r)
        R[n] = q
    json.dump(R, open(sys.argv[3], 'w'))
