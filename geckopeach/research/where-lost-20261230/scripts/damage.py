"""Known damage, to see which measure hears what.   python3 damage.py <out folder> <name> <files ...>   -> <out>/<name>-<damage>/<id>.flac, 16 kHz
as: nothing; world: WORLD analysis and synthesis; buzz: the same with no noise part; griffin: phase lost (80 mel bands, Griffin-Lim); psola: Praat PSOLA with nothing changed; flat: the same with one pitch;
noise30, noise20: pink noise under the voice, dB; smooth60, smooth120: the 40 bands of the picture as a mean over so many ms; even7: all differences of the colour from its mean x 0.7"""
import os, sys, numpy as np, soundfile as sf, librosa, parselmouth, pyworld as pw; H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H); from score import load, MEL, pink
C = parselmouth.praat.call
def gains(x, change):
    hop, n = 80, 512; w = np.sqrt(np.hanning(n + 1)[:n]); y = np.pad(x, n); F = np.lib.stride_tricks.sliding_window_view(y, n)[::hop] * w; X = np.fft.rfft(F); P = 10 * np.log10(np.abs(X) ** 2 @ MEL.T + 1e-10); e = P.max(1); P0 = np.maximum(P, np.percentile(e, 95) - 55); G = np.clip(change(P0, e > np.percentile(e, 95) - 25) - P0, -30, 30); at = (MEL * np.fft.rfftfreq(n, 1 / 16000)).sum(1) / MEL.sum(1); g = np.stack([np.interp(np.fft.rfftfreq(n, 1 / 16000), at, r) for r in G]); Y = np.fft.irfft(X * 10 ** (g / 20)) * w; o, u = np.zeros(len(y)), np.zeros(len(y))
    for k, r in enumerate(Y): o[k * hop:k * hop + n] += r; u[k * hop:k * hop + n] += w ** 2
    return (o / np.maximum(u, 1e-3))[n:n + len(x)]
def smooth(ms): m = ms // 5 | 1; return lambda P, on: np.stack([np.convolve(np.pad(c, m // 2, 'edge'), np.ones(m) / m, 'valid') for c in P.T], 1)
def even(P, on): m = P.mean(1, keepdims=True); q = P - m; c = q[on].mean(0); return m + c + .7 * (q - c)
def flat(x, one):
    s = parselmouth.Sound(x, 16000); m = C(s, 'To Manipulation', .01, 60, 450); t = C(m, 'Extract pitch tier')
    if one: z = C(t, 'Get mean (points)', 0, 0); C(t, 'Remove points between', 0, len(x) / 16000); C(t, 'Add point', .1, z); C([t, m], 'Replace pitch tier')
    return C(m, 'Get resynthesis (overlap-add)').values[0]
def all_(x):
    x = x / np.sqrt((x ** 2).mean()) * .05; yield 'as', x; f, t = pw.harvest(x, 16000, 60, 500); f = pw.stonemask(x, f, t, 16000); sp = pw.cheaptrick(x, f, t, 16000); ap = pw.d4c(x, f, t, 16000); yield 'world', pw.synthesize(f, sp, ap, 16000); f2 = np.where(f > 0, f, np.interp(t, t[f > 0], f[f > 0])); yield 'buzz', pw.synthesize(f2, sp, ap * 0 + 1e-3, 16000)
    M = librosa.feature.melspectrogram(y=x, sr=16000, n_fft=1024, hop_length=200, n_mels=80, power=1); yield 'griffin', librosa.griffinlim(librosa.feature.inverse.mel_to_stft(M, sr=16000, n_fft=1024, power=1), n_iter=30, hop_length=200, random_state=0)
    yield 'psola', flat(x, False); yield 'flat', flat(x, True); e = np.sqrt((x ** 2).mean()); q = pink(len(x), 5); yield 'noise30', x + q * e * 10 ** -1.5; yield 'noise20', x + q * e * .1; yield 'smooth60', gains(x, smooth(60)); yield 'smooth120', gains(x, smooth(120)); yield 'even7', gains(x, even)
if __name__ == '__main__':
    for f in sys.argv[3:]:
        for n, y in all_(load(f)): d = f'{sys.argv[1]}/{sys.argv[2]}-{n}'; os.makedirs(d, exist_ok=True); y = y / np.sqrt((y ** 2).mean()) * .05; sf.write(f'{d}/{os.path.basename(f).rsplit(".", 1)[0]}.flac', np.clip(y, -.99, .99), 16000)
