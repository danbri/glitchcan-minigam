"""clip.py <work dir> <out.mp3>: before and after in one file, equal level (RMS of the loudest half of the 20 ms frames)."""
import sys, subprocess, numpy as np, soundfile as sf
w, out = sys.argv[1:]; X = []; t = 0
for n, g in (('ship-lf', .5), ('ship-folds', 1.0), ('par-lf', .7), ('par-breath', .3)):
    x, fs = sf.read(f'{w}/{n}.wav'); e = np.array([np.mean(x[i:i + 960] ** 2) for i in range(0, len(x) - 960, 960)]); x = x * 0.09 / np.sqrt(np.mean(np.sort(e)[len(e) // 2:])); x = x[:np.flatnonzero(np.abs(x) > 1e-3)[-1] + 2400]
    print(n, 'starts %.1f s' % t, 'peak %.2f' % abs(x).max()); X += [x, np.zeros(int(g * fs))]; t += len(x) / fs + g
x = np.concatenate(X); print('length %.1f s' % (len(x) / fs)); x /= max(1, abs(x).max() / .98); sf.write(w + '/all.wav', x, fs); subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', w + '/all.wav', '-b:a', '128k', out], check=True)
