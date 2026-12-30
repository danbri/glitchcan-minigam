"""Do clips come from the code in the repository?   python3 fromcode.py <folder of learned/say.mjs, one folder for each form> <folder of clips> ...    Compares <form>/<text>.wav with <text>-<form>.mp3: likeness after the best shift (1 = equal; mp3 costs a little)."""
import glob, os, subprocess, sys, numpy as np, soundfile as sf; from scipy.signal import resample_poly, correlate
def mp3(f): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', '16000', '-f', 'f32le', '-'], capture_output=True, check=True).stdout, np.float32).astype(float)
for our, clips in zip(sys.argv[1::2], sys.argv[2::2]):
    for f in sorted(glob.glob(our + '/*/*.wav')):
        n, i = os.path.basename(os.path.dirname(f)), os.path.basename(f)[:-4]; c = f'{clips}/{i}-{n}.mp3'
        if not os.path.exists(c): print('no clip', c); continue
        x, fs = sf.read(f); x = resample_poly(x, 1, fs // 16000); y = mp3(c); m = max(len(x), len(y)); x, y = [np.pad(v, (0, m - len(v))) for v in (x, y)]; r = correlate(y, x, method='fft') / np.sqrt((x ** 2).sum() * (y ** 2).sum()); k = int(r.argmax()); print('%-14s %-3s likeness %.4f, shift %.1f ms' % (n, i, r[k], (k - m + 1) / 16))
