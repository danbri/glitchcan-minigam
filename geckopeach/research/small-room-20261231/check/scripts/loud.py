"""Loudness of the room against dry, BS.1770-4 with both gates, as the page plays it (voice in both ears, echo in left and right), for each sentence and person.   python3 loud.py <response a.f32> <folder of say.mjs, 48 kHz> <form,form> [dB of the response]
Ways: two ears; a phone (4th order 500 Hz high pass, 8 kHz low pass, mono); mono; a small Bluetooth loudspeaker (180 Hz high pass, mono). Also: how far the echo is under the voice, and how much the active level (norm.py) of the whole sound is over that of the voice."""
import glob, os, sys, numpy as np, soundfile as sf; from scipy.signal import fftconvolve, sosfilt, butter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../../natural-20261222/ear/scripts'); from norm import active, BAND; from scipy.signal import resample_poly
R, d, forms, *q = sys.argv[1:]; g = 10 ** (float(q[0] if q else -21) / 20); H = np.fromfile(R, np.float32).reshape(2, -1).astype(float) * g
K = np.array([[1.53512485958697, -2.69169618940638, 1.19839281085285, 1, -1.69065929318241, .73248077421585], [1, -2, 1, 1, -1.99004745483398, .99007225036621]])
def lufs(ch):
    p = sum(sosfilt(K, c) ** 2 for c in ch); n = 19200; c = np.r_[0, np.cumsum(p)]; b = np.array([(c[i + n] - c[i]) / n for i in range(0, len(p) - n, 4800)]); L = -.691 + 10 * np.log10(b + 1e-20); a = L > -70; r = -.691 + 10 * np.log10(b[a].mean()) - 10; return -.691 + 10 * np.log10(b[a & (L > r)].mean())
PH = np.r_[butter(4, 500, 'high', fs=48000, output='sos'), butter(4, 8000, 'low', fs=48000, output='sos')]; BT = butter(4, 180, 'high', fs=48000, output='sos')
W = dict(two=lambda c: c, phone=lambda c: [sosfilt(PH, (c[0] + c[1]) / 2)], mono=lambda c: [(c[0] + c[1]) / 2], bluetooth=lambda c: [sosfilt(BT, (c[0] + c[1]) / 2)])
for form in forms.split(','):
    D = {k: [] for k in W}; under, act, top = [], [], 0
    for f in sorted(glob.glob(f'{d}/{form}48/*/*.wav')):
        x = np.r_[sf.read(f)[0], np.zeros(H.shape[1])]; e = np.stack([fftconvolve(x, h)[:len(x)] for h in H]); y = x + e; top = max(top, abs(y).max()); under.append(10 * np.log10((e ** 2).sum() / 2 / (x ** 2).sum()))
        for k, w in W.items(): D[k].append(lufs(w(list(y))) - lufs(w([x, x])))
        l = [active(fftconvolve(resample_poly(v, 1, 3), BAND, 'same'))[1] for v in (x, y[0])]; act.append(20 * np.log10(l[1] / l[0]))
    print(form, len(under), '| echo under the voice %.1f (%.1f to %.1f) dB |' % (np.mean(under), min(under), max(under)), ' '.join('%s %+.2f (%+.2f to %+.2f)' % (k, np.mean(v), min(v), max(v)) for k, v in D.items()), '| highest sample %.2f | in the test of words the voice is %.2f dB softer in the room (%.2f to %.2f)' % (top, np.mean(act), min(act), max(act)))
