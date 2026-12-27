"""The release of P T K and B D G: steepness and size, ours and the recording, each at its OWN steepest rise.  python3 burst.py <folder> ... (recorded times)
Energy over 1.5 kHz in 1 ms steps (window 3 ms), dB; release = largest rise from the 6 ms before to the 4 ms after, inside the phone + 15 ms."""
import sys, os, glob, pickle, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
D = pickle.load(open(os.environ.get('BURSTDATA', '/home/user/wt-diff-dl/r3net/data-r.pkl'), 'rb')); SOS = butter(4, 1500, 'highpass', fs=16000, output='sos'); w = np.hanning(50)[1:-1]; w /= w.sum()
def env(x): return 10 * np.log10(np.convolve(sosfiltfilt(SOS, x) ** 2, w, 'same')[::16] + 1e-8)
def rel(e, t0, t1, lim=15):
    a, b = int(t0 * 1000), min(int(t1 * 1000) + lim, len(e) - 40); r = [(e[k:k + 5].mean() - e[max(0, k - 7):k - 1].mean(), k) for k in range(max(a + 5, 8), b)]; return max(r) if r else None
def main():
    V = [os.path.basename(f)[:-4] for f in sorted(glob.glob(sys.argv[1] + '/*.wav'))]; T = np.arange(-20, 41, 4)
    for q, S in (('P T K', 'PTK'), ('B D G', 'BDG')):
        for nm in ['recording'] + sys.argv[1:]:
            R, E, df = [], [], []
            for i in V:
                d = D[i]; e = env(d['x'].astype(float) if nm == 'recording' else sf.read(f'{nm}/{i}.wav')[0]); lv = np.percentile(e, 95); er = env(d['x'].astype(float))
                for (p, t, _) in d['al']:
                    if p not in q.split(): continue
                    z = rel(e, t[0], t[3]); y = rel(er, t[0], t[3])
                    if z is None or y is None or z[1] < 25: continue
                    R.append(z[0]); E.append(e[z[1] - 20:z[1] + 41:4] - lv); df.append(z[1] - y[1])
            R, E = np.array(R), np.array(E); print('%s %-10s n %3d rise %4.1f +- %.1f dB | energy under the loud vowels, from -20 to +40 ms: %s | place against the recording: median %+.0f ms, inside 10 ms %2.0f %%' % (S, nm.split('/')[-1], len(R), R.mean(), R.std() / len(R) ** .5, ' '.join('%4.0f' % v for v in E.mean(0)), np.median(df), 100 * np.mean(np.abs(df) <= 10)))
if __name__ == '__main__': main()
