"""Are the published clips the frozen forms, and where do two clips differ most?   python3 clips.py <clips folder> <folder of say.mjs>      likeness of the wave of each mp3 with the form made again (best noise and place), and for the pairs the pitch difference in semitones and the place of the largest one"""
import glob, os, subprocess, sys, numpy as np, parselmouth, soundfile as sf; from scipy.signal import correlate, resample_poly
clips, d = sys.argv[1:]; N = {'man-sharp': 'sharp', 'man-best': 'both', 'woman-both': 'wboth', 'woman-colour': 'wclear'}; X = {}
for f in sorted(glob.glob(clips + '/*.mp3')):
    i, n = os.path.basename(f)[:-4].split('-', 1); x = np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-f', 'f32le', '-ac', '1', '-ar', '16000', '-'], capture_output=True).stdout, np.float32); X[i, n] = x
    if n not in N: continue
    q = []
    for s in os.listdir(f'{d}/{N[n]}'): y = sf.read(f'{d}/{N[n]}/{s}/{i}.wav')[0]; c = correlate(x, y, 'full'); q.append((c.max() / np.sqrt((x ** 2).sum() * (y ** 2).sum()), int(s)))
    print(i, n, 'likeness %.3f, noise %d' % max(q))
P = lambda x: (lambda p: (p.xs(), p.selected_array['frequency']))(parselmouth.Sound(x.astype(float), 16000).to_pitch_ac(time_step=.01, pitch_floor=60, pitch_ceiling=300))
for i in sorted({k[0] for k in X}):
    (t, a), (_, b) = P(X[i, 'man-sharp']), P(X[i, 'man-best']); n = min(len(a), len(b)); a, b = a[:n], b[:n]; on = (a > 0) & (b > 0); D = np.where(on, 12 * np.log2(np.maximum(b, 1) / np.maximum(a, 1)), 0); D[abs(D) > 8] = 0; m = np.convolve(D, np.ones(15) / 15, 'same'); k = np.argmax(abs(m)); print(i, 'man-best minus man-sharp: %.2f st root mean square, largest %+.1f st at %.2f s of %.2f' % (np.sqrt((D[on] ** 2).mean()), m[k], t[k], len(X[i, 'man-best']) / 16000))
