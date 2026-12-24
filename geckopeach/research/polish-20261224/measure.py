"""What each value of src/polish.js does to the sound of man 3.   python3 -I measure.py <out dir of polish-render.mjs --test>
Differences to the voice with no chain, mean of three texts: loudness (BS.1770, no gate for the level of each text), the same behind a phone loudspeaker
(high-pass 400 Hz, 4th order, and two resonances: as sigchk/device.py), bands of the long-term spectrum at the same loudness, crest factor, level in the pauses, likeness of the two ears (correlation)."""
import json, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, freqz, sosfilt, lfilter
D = sys.argv[1]; fs = 48000; N = 4096; f = np.fft.rfftfreq(N, 1 / fs); db = lambda v: 10 * np.log10(v + 1e-20)
K = np.abs(freqz([1.53512485958697, -2.69169618940638, 1.19839281085285], [1, -1.69065929318241, .73248077421585], f, fs=fs)[1] * freqz([1, -2, 1], [1, -1.99004745483398, .99007225036621], f, fs=fs)[1]) ** 2
hp = butter(4, 400, 'high', fs=fs, output='sos')
def peak(x, c, g, q=1.5): A = 10 ** (g / 40); w = 2 * np.pi * c / fs; a = np.sin(w) / 2 / q; return lfilter(np.array([1 + a * A, -2 * np.cos(w), 1 - a * A]) / (1 + a / A), np.array([1 + a / A, -2 * np.cos(w), 1 - a / A]) / (1 + a / A), x)
phone = lambda x: peak(peak(sosfilt(hp, x), 1000, 5), 3200, 5)
B = [(60, 250), (250, 700), (700, 2000), (2000, 4500), (4500, 10000)]
def spec(x): F = np.lib.stride_tricks.sliding_window_view(x, N)[::N // 4] * np.hanning(N); return (np.abs(np.fft.rfft(F, axis=1)) ** 2).sum(0)
def look(k, t):
    x, _ = sf.read(f'{D}/{t}~{k}.wav'); P = sum(spec(c) for c in x.T); m = x.mean(1); Q = spec(phone(m)); L = db((P * K).sum())
    e = db(np.convolve((x ** 2).mean(1), np.ones(480) / 480, 'same')); q, _ = sf.read(f'{D}/{t}~none.wav'); E = db(np.convolve((q ** 2).mean(1), np.ones(480) / 480, 'same'))
    end = np.where(E > -60)[0][-1]; inside = (E < -65); inside[:4800] = False; inside[end:] = False
    y = x[np.abs(x).max(1) > 1e-3]; crest = db((y ** 2).max() / np.mean(y ** 2))
    corr = np.corrcoef(x[:, 0], x[:, 1])[0, 1]
    return [L, db((Q * K).sum())] + [db(P[(f >= a) & (f < b)].sum()) - L for a, b in B] + [crest], np.median(e[inside]) if inside.any() else np.nan, corr
sets = json.load(open(D + '/sets.json')); T = 'abc'; base = np.mean([look('none', t)[0] for t in T], 0)
print('dB against no chain'.ljust(16) + '  loud phone |' + ''.join(f'{a / 1000:g}-{b / 1000:g}k'.rjust(9) for a, b in B) + ' | crest | pause dBFS | ears')
for k in sets:
    r = [look(k, t) for t in T]; d = np.mean([q[0] for q in r], 0) - base
    print(k.ljust(16), f'{d[0]:5.1f} {d[1]:5.1f} |' + ''.join(f'{v:9.1f}' for v in d[2:7]) + f' | {d[7]:5.1f} | {np.nanmean([q[1] for q in r]):10.0f} | {np.mean([q[2] for q in r]):4.2f}')
