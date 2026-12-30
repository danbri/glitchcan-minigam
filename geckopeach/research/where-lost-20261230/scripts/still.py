"""Which part of the size of the harmonics is lost? Fixed filters and frame-wise filters on the sound of `heard`, made from OTHER sentences where they are fixed.
  python3 still.py <folder of form.py> <name> <out folder>     uses <name>-teacher and <name>-heard (same times, 16 kHz)
filter<h>: one fixed filter for the whole voice: mean level (dB) of the teacher less ours in voiced frames, smoothed over h Hz, from the other half of the sentences;
frames<h>: the same difference in each frame of 32 ms, smoothed over h Hz (h = 60 keeps single harmonics), voiced frames only."""
import glob, os, sys, numpy as np, soundfile as sf
F, name, out = sys.argv[1:]; ids = sorted(os.path.basename(f)[:-5] for f in glob.glob(f'{F}/{name}-teacher/*.flac')); hop, n = 128, 1024; w = np.sqrt(np.hanning(n + 1)[:n]); hz = 16000 / n
def stft(x): return np.fft.rfft(np.lib.stride_tricks.sliding_window_view(np.pad(x, n), n)[::hop] * w)
def back(Y, m):
    o, u = np.zeros(m + 2 * n + hop), np.zeros(m + 2 * n + hop)
    for k, r in enumerate(np.fft.irfft(Y) * w): o[k * hop:k * hop + n] += r; u[k * hop:k * hop + n] += w ** 2
    return (o / np.maximum(u, 1e-3))[n:n + m]
def soft(G, h): b = np.hanning(2 * max(1, int(round(h / hz))) + 1); b = b[1:-1] if len(b) > 3 else np.ones(1); b /= b.sum(); return np.apply_along_axis(lambda v: np.convolve(np.pad(v, len(b) // 2, 'edge'), b, 'valid'), -1, G)
A = {i: [stft(sf.read(f'{F}/{name}-{k}/{i}.flac')[0]) for k in ('teacher', 'heard')] for i in ids}; db = lambda X: 10 * np.log10(np.abs(X) ** 2 + 1e-9); low = slice(int(80 / hz), int(1000 / hz)); V = {}
for i, (T, Y) in A.items(): e = 10 * np.log10((np.abs(T[:, low]) ** 2).sum(1) + 1e-9); V[i] = e > np.percentile(e, 95) - 18
P = {i: [(np.abs(X[V[i]]) ** 2).mean(0) for X in q] for i, q in A.items()}; Dm = {}
for k in (0, 1): Dm[k] = 10 * np.log10(sum(P[i][0] for i in ids[k::2]) / sum(P[i][1] for i in ids[k::2]))
np.savetxt(f'{out}/{name}-filter.txt', np.stack([np.arange(n // 2 + 1) * hz, soft((Dm[0] + Dm[1]) / 2, 60)], 1), fmt='%.2f')
for q, i in enumerate(ids):
    T, Y = A[i]; m = len(sf.read(f'{F}/{name}-heard/{i}.flac')[0]); O = {f'filter{h}': np.tile(soft(Dm[1 - q % 2], h), (len(Y), 1)) for h in (60, 200, 800)} | {f'frames{h}': soft(db(T) - db(Y), h) * V[i][:, None] for h in (30, 200, 500)}
    for k, G in O.items(): d = f'{out}/{name}-{k}'; os.makedirs(d, exist_ok=True); y = back(Y * 10 ** (np.clip(G, -25, 25) / 20), m); sf.write(f'{d}/{i}.flac', np.clip(y / np.sqrt((y ** 2).mean()) * .05, -.99, .99), 16000)
d = soft((Dm[0] + Dm[1]) / 2, 60); s = soft(d, 800); print(name, 'fixed difference, spread of the part finer than 800 Hz: %.2f dB; two halves of the sentences: likeness %.2f' % ((d - s)[6:460].std(), np.corrcoef((soft(Dm[0], 60) - soft(Dm[0], 800))[6:460], (soft(Dm[1], 60) - soft(Dm[1], 800))[6:460])[0, 1]))
