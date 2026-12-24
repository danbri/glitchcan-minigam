"""V3 of RULES.txt: are the 35 clips what clips/README.txt says? Works on the MP3 files only.   python3 clips.py"""
import glob, os, re, subprocess, sys; os.environ.setdefault('OMP_NUM_THREADS', '1')
import numpy as np, parselmouth, librosa
D = os.path.dirname(os.path.abspath(__file__)) + '/../clips/'; T = 'k1 k2 k3 k4 k5 k6 p1'.split(); KK = 'abcde'; FS = 24000; X = {}; F = {}; M = {}
def read(f, sr): return np.frombuffer(subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', str(sr), '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
print('clip   LUFS  peak   s   | middle pitch Hz (three trackers)  | 60-11000 Hz: dB under 50 / over 11.5 kHz | largest jump over its surroundings | silence s')
for i in T:
    for k in KK:
        f = f'{D}{i}-{k}.mp3'; y = read(f, 48000); X[i, k] = x = read(f, FS); e = subprocess.run(['ffmpeg', '-nostats', '-i', f, '-af', 'ebur128=peak=true', '-f', 'null', '-'], capture_output=True, text=True).stderr.split('Summary:')[1]; lu, pk = (float(re.search(p, e)[1]) for p in (r'I:\s+(-?[\d.]+)', r'Peak:\s+(-?[\d.]+)'))
        s = parselmouth.Sound(x, FS); p = s.to_pitch_ac(time_step=.005, pitch_floor=55, pitch_ceiling=300); v = p.selected_array['frequency']; F[i, k] = (p.xs(), v); q = s.to_pitch_cc(time_step=.005, pitch_floor=65, pitch_ceiling=280).selected_array['frequency']; w, _, _ = librosa.pyin(x.astype(np.float32), sr=FS, fmin=60, fmax=280, frame_length=1440, hop_length=240); S = np.abs(np.fft.rfft(y * np.hanning(len(y)))) ** 2; fr = np.fft.rfftfreq(len(y), 1 / 48000); b = lambda a, c: 10 * np.log10(S[(fr >= a) & (fr < c)].sum() / S.sum())
        d = np.abs(np.diff(y, 2)); loc = np.sqrt(np.convolve(d ** 2, np.ones(481) / 481, 'same')) + 1e-4; on = np.where(np.abs(y) > 10 ** (-45 / 20))[0]
        M[i, k] = np.log(librosa.feature.melspectrogram(y=x.astype(np.float32), sr=FS, n_fft=960, hop_length=240, n_mels=40) + 1e-4)
        F[i, k, 'm'] = np.median(v[v > 0]), np.median(q[q > 0]), np.nanmedian(w); print(f'{i}-{k} {lu:6.1f} {pk:5.1f} {len(y) / 48000:6.2f} | {F[i, k, "m"][0]:6.1f} {F[i, k, "m"][1]:6.1f} {F[i, k, "m"][2]:6.1f} | {b(0, 50):6.1f} {b(11500, 24000):6.1f} | {(d / loc).max():5.1f} | {on[0] / 48000:.2f} {(len(y) - on[-1]) / 48000:.2f}', flush=True)
print('middle pitch over that of a, %:', {k: [round(100 * (np.median(F[i, k, 'm']) / np.median(F[i, 'a', 'm']) - 1), 1) for i in T] for k in 'bcde'})
def warp(A, B): D_, p = librosa.sequence.dtw(A - A.mean(1, keepdims=True), B - B.mean(1, keepdims=True), metric='cosine'); return p[::-1]
def rhythm(i, a, b):
    """after a time warp: RMS of the time difference (ms) without its mean, and RMS pitch difference (semitones) without its mean"""
    p = warp(M[i, a], M[i, b]); t = (p[:, 1] - p[:, 0]) * 10.; va = np.interp(p[:, 0] * .01, *F[i, a]); vb = np.interp(p[:, 1] * .01, *F[i, b]); ok = (va > 60) & (vb > 60); z = 12 * np.log2(vb[ok] / va[ok]); return np.sqrt(np.mean((t - np.median(t)) ** 2)), np.sqrt(np.mean((z - np.median(z)) ** 2))
for n, P in (('same rhythm, other sound', ('ab', 'cd')), ('other rhythm', ('ad', 'bc', 'ac', 'bd')), ('pupil and Kokoro', ('ae',)), ('pupil and today', ('ce',))):
    for a, b in P: r = np.array([rhythm(i, a, b) for i in T]); print(f'{n}: {a}-{b}  times {np.mean(r[:, 0]):.0f} ms ({", ".join("%.0f" % v for v in r[:, 0])}); pitch {np.mean(r[:, 1]):.2f} semitones ({", ".join("%.1f" % v for v in r[:, 1])})')
