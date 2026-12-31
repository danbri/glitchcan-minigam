"""A third method, no pulse times and no correlation: how deep the harmonics cut the log spectrum in a band (cepstrum of the band only, 40 ms windows).   python3 ripple.py <m|w> <middle pitch of our voice> name=<glob> ...
Only frames in the loud half, with a pitch within 15 % of ours and a change of pitch under 20 semitones each second. Value: size of the wave with the distance of the harmonics in the dB spectrum of 1 to 2.5 and 2.5 to 5 kHz (dB, half of top to bottom), middle over the frames. `test`: made vowels of depth.py."""
import glob, os, sys, numpy as np, soundfile as sf, parselmouth; from multiprocessing import Pool; from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../scripts'); import depth
FS = 16000; N = 4096; W = np.hanning(640); BAND = ((1000, 2500), (2500, 5000)); fr = np.fft.rfftfreq(N, 1 / FS)
def one(a):
    f, sex, mid = a
    if isinstance(f, str): x, fs = sf.read(f); x = x if x.ndim == 1 else x[:, 0]; g = np.gcd(FS, fs); x = resample_poly(x, FS // g, fs // g) if fs != FS else x
    else: x = f
    p = parselmouth.Sound(x, FS).to_pitch_ac(time_step=.005, pitch_floor=60 if sex == 'm' else 110, pitch_ceiling=300 if sex == 'm' else 420); t, h = p.xs(), p.selected_array['frequency']; o = []
    for k in range(4, len(t) - 4):
        if min(h[k - 4:k + 5]) <= 0 or abs(np.log(h[k] / mid)) > .15 or abs(12 * np.log2(h[k + 4] / h[k - 4])) / .04 > 20: continue
        i = int(t[k] * FS) - 320
        if i < 0 or i + 640 > len(x): continue
        s = x[i:i + 640] * W; P = 20 * np.log10(np.abs(np.fft.rfft(s, N)) + 1e-7); r = [np.sum(s ** 2)]
        for a_, b in BAND:
            q = (fr >= a_) & (fr < b); y = P[q]; u = fr[q]; w = np.hanning(len(y)); T = np.vander((u - u.mean()) / (b - a_), 4); c = np.linalg.lstsq(T * w[:, None] ** .5, y * w ** .5, rcond=None)[0]; z = (y - T @ c) * w; r.append(max(2 * abs(np.exp(-2j * np.pi * u / F) @ z) / w.sum() for F in h[k] * np.array([.97, .985, 1, 1.015, 1.03])))
        o.append(r)
    return np.array(o).reshape(-1, 3)
if __name__ == '__main__':
    P = Pool(2)
    if sys.argv[1] == 'test':
        for f0, sex in ((110, 'm'), (200, 'w')):
            for n, a in {'clean': {}, 'jitter .5 %': dict(jit=.005), 'jitter 2 %': dict(jit=.02), 'noise -20': dict(noise=-20), 'noise -14': dict(noise=-14), 'noise -8': dict(noise=-8)}.items(): R = np.concatenate(P.map(one, [(y, sex, f0) for y in P.map(depth._made, [dict(a, f0=f0, seed=s) for s in (0, 1)])])); print(f0, '%-12s' % n, np.median(R[:, 1:], 0).round(1), flush=True)
        sys.exit()
    sex, mid = sys.argv[1], float(sys.argv[2]); V = {}
    for a in sys.argv[3:]:
        n, g = a.split('=', 1); F = sorted(glob.glob(g)); F = [F[int(i)] for i in np.linspace(0, len(F) - 1, min(24, len(F)))]; R = np.concatenate(P.map(one, [(f, sex, mid) for f in F]))
        if len(R) < 150: print(n, 'too few frames', len(R)); continue
        R = R[R[:, 0] > np.median(R[:, 0])]; V[n] = np.median(R[:, 1:], 0); print('%-10s %5d frames  %5.2f %5.2f' % (n, len(R), *V[n]), flush=True)
    r = np.array([v for n, v in V.items() if '-' in n])
    for j, b in enumerate(('1 to 2.5', '2.5 to 5')): print(b, 'kHz, readers', *('%.2f' % q for q in np.percentile(r[:, j], [0, 10, 50, 90, 100])), '|', *('%s %.2f (%d of %d over)' % (n, v[j], (r[:, j] > v[j]).sum(), len(r)) for n, v in V.items() if '-' not in n))
