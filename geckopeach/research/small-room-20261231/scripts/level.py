"""How far the echo is under the voice, and how much louder the room is than dry.   python3 level.py <responses> <folder of say.mjs> <form,form>
For each form and room size, middle of the sentences: energy of the echo over the voice when the response has energy 1 (dB); then for echo levels of 10 to 15 dB under the voice: loudness against dry (K-weighted power), one ear; behind a phone filter; mono."""
import glob, sys, numpy as np, soundfile as sf; from scipy.signal import fftconvolve, sosfilt, butter
R, d, forms = sys.argv[1:]; H = {k: np.fromfile(f'{R}/{k}.f32', np.float32).reshape(2, -1).astype(float) for k in 'ab'}
K = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]]); PH = butter(4, 450, 'high', fs=48000, output='sos'); db = lambda v: 10 * np.log10(v)
if __name__ == '__main__':
    for form in forms.split(','):
        for k, h in H.items():
            G, L = [], []
            for f in sorted(glob.glob(f'{d}/{form}48/*/*.wav')):
                x = np.r_[sf.read(f)[0], np.zeros(h.shape[1])]; e = np.stack([fftconvolve(x, c)[:len(x)] for c in h]); G.append(db((e ** 2).sum() / 2 / (x ** 2).sum())); row = []
                for u in (10, 11, 13, 15): g = 10 ** (-(u + G[-1]) / 20); row += [db((sosfilt(s, a) ** 2).sum() / (sosfilt(s, x) ** 2).sum()) for a, s in ((x + g * e[0], K), (x + g * e[0], np.r_[K, PH]), (x + g * e.mean(0), K))]
                L.append(row)
            print(form, k, 'gain of the response on this voice %+.1f dB (%.1f to %.1f)' % (np.median(G), min(G), max(G)), '| loudness for 10 / 11 / 13 / 15 dB under: ', ' / '.join('%+.2f phone %+.2f mono %+.2f' % tuple(r) for r in np.median(L, 0).reshape(4, 3)))
