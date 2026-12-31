"""One still filter for each sentence: the first folder gets the mean spectrum of the second one (24 bands on the scale of the ear, no change of phase).   python3 colour.py <from folder> <to folder> <out folder>     folders of say.mjs: <noise>/<id>.wav"""
import glob, os, sys, numpy as np, soundfile as sf; a, b, o = sys.argv[1:]; mel = lambda f: 2595 * np.log10(1 + f / 700); C = np.linspace(mel(60), mel(7600), 24)
def bands(x): P = np.abs(np.fft.rfft(x)) ** 2; m = mel(np.fft.rfftfreq(len(x), 1 / 16000)); return np.log([P[np.abs(m - c) < (C[1] - C[0]) / 2].sum() / len(x) + 1e-12 for c in C])
for f in sorted(glob.glob(a + '/[0-9]*/*.wav')):
    r = f[len(a):]; x, y = sf.read(f)[0], sf.read(b + r)[0]; g = .5 * (bands(y) - bands(x)); n = 1 << int(np.ceil(np.log2(len(x) + 4000))); h = np.fft.irfft(np.exp(np.interp(mel(np.fft.rfftfreq(4096, 1 / 16000)), C, g))); h = np.roll(h, 1024) [:2048] * np.hanning(2048); z = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(h, n), n)[1024:1024 + len(x)]; os.makedirs(os.path.dirname(o + r), exist_ok=True); sf.write(o + r, z, 16000)
print(o, 'error of the bands after it, dB', np.round(4.34 * np.abs(bands(z) - bands(y)).mean(), 2))
