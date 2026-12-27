"""The 40 ms round each release in 4 bands, 1 ms steps, ours minus the recording (dB; each sound against its own loud vowels, at the release times of the data).  python3 relspec.py <folder> ... (recorded times)"""
import sys, os, glob, pickle, numpy as np, soundfile as sf
from scipy.signal import butter, sosfiltfilt
D = pickle.load(open('/home/user/wt-diff-dl/r3net/data-rel2.pkl', 'rb')); w = np.hanning(50)[1:-1]; w /= w.sum(); BA = [(200, 1000), (1000, 2500), (2500, 4500), (4500, 7500)]; SO = [butter(4, b, 'bandpass', fs=16000, output='sos') for b in BA]
E = lambda x: np.array([10 * np.log10(np.convolve(sosfiltfilt(s, x) ** 2, w, 'same')[::16] + 1e-8) for s in SO]); PH = {'P': 0, 'T': 1, 'K': 2, 'B': 3, 'D': 4, 'DX': 4, 'G': 5, 'CH': 6, 'JH': 7}
R = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.wav')):
    i = os.path.basename(f)[:-4]; d = D[i]; X = [E(d['x'].astype(float))] + [E(sf.read(f'{p}/{i}.wav')[0]) for p in sys.argv[1:]]; X = [x - np.percentile(x[0], 95) for x in X]
    for a, r, v, h in d['rel']:
        p = next(q[0] for q in d['al'] if abs(q[1][0] - a) < 1e-6); k = int(round(r * 1000)); n = X[0].shape[1]
        if h >= 12 and k > 20 and k + 35 < min(x.shape[1] for x in X): R.setdefault(p, []).append([x[:, k - 12:k + 31] for x in X])
T = [2, 8, 11, 12, 13, 15, 18, 22, 27, 32, 42]; print('ms from the release:', [t - 12 for t in T])
for c in ('P', 'T', 'K', 'B', 'D', 'G'):
    q = np.array(R[c]).mean(0); print(c, 'n', len(R[c]))
    for b in range(4): print('   %4d-%4d recording %s' % (*BA[b], ' '.join('%4.0f' % q[0, b, t] for t in T)), *(' | %s minus it %s' % (os.path.basename(p), ' '.join('%+3.0f' % (q[1 + j, b, t] - q[0, b, t]) for t in T)) for j, p in enumerate(sys.argv[1:])))
