"""Published clips against the same sounds made again: likeness of the wave form and of the picture.   python3 clips.py <folder of clips> <name of the clip>=<folder of wavs>[:<ids>] ..."""
import subprocess, sys, os, glob, numpy as np, soundfile as sf; from scipy.signal import resample_poly, correlate
def dec(f, fs): return np.frombuffer(subprocess.run(['ffmpeg', '-v', 'error', '-i', f, '-ac', '1', '-ar', str(fs), '-f', 'f32le', '-'], capture_output=True).stdout, np.float32).astype(float)
C = sys.argv[1]
for a in sys.argv[2:]:
    n, d = a.split('='); o = []
    for f in sorted(glob.glob(d + '/*.wav')):
        i = os.path.basename(f)[:-4]; c = f'{C}/{i}-{n}.mp3'
        if not os.path.exists(c): continue
        x, fs = sf.read(f); y = dec(c, fs); q = correlate(y, x, 'full', 'fft'); s = int(np.argmax(np.abs(q))) - len(x) + 1; u = y[max(0, s):s + len(x)]; v = x[max(0, -s):][:len(u)]; u = u[:len(v)]; g = (u @ v) / (v @ v); o.append((i, abs(u @ v) / np.sqrt((u @ u) * (v @ v)), 10 * np.log10(((u - g * v) ** 2).sum() / (u @ u))))
    print(n, ' '.join('%s %.4f (%.0f dB)' % r for r in o))
