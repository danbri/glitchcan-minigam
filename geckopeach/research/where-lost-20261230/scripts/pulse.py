"""How many numbers must a pulse have? Moves the sizes of our harmonics to the teacher's in frames of two periods, with fewer and fewer numbers.
  python3 pulse.py <person.pkl> <ids.json> <folder of form.py> <out folder> <name>
harm: only at the harmonics, a line between them; harm7: the same, mean over 7 pulses; k4, k8, k16: harm as a sum of so many fixed curves over frequency (from the other half of the sentences), amounts free for each pulse; still: only the mean of the other half;
own: only the quick part of k16 (less its mean over 7 pulses); other: the quick part of ANOTHER sentence, so only its statistics are right; otherhalf: half of it"""
import os, sys; os.environ.update(JAX_PLATFORMS='cpu', OPENBLAS_NUM_THREADS='1')
import json, pickle, numpy as np, soundfile as sf
D = pickle.load(open(sys.argv[1], 'rb')); D = D.get('D', D); ids = json.load(open(sys.argv[2])); F, out, name = sys.argv[3:6]; FS, N = 16000, 1024; fq = np.arange(N // 2 + 1) * FS / N; grid = np.arange(100, 7000, 70.)
def frames(g, v, m):
    for k in range(1, len(g) - 1):
        a, b, c = int(np.ceil(g[k - 1] * FS)), int(np.floor(g[k + 1] * FS)), int(round(g[k] * FS))
        if a < 0 or not v[k - 1:k + 2].all() or b - a > 1000 or b + 1 >= m: continue
        t = np.arange(a, b + 1) / FS - g[k]; yield k, a, b, c, np.where(t < 0, .5 + .5 * np.cos(np.pi * t / (g[k] - g[k - 1])), .5 + .5 * np.cos(np.pi * t / (g[k + 1] - g[k])))
A = {}
for i in ids:
    d = D[i]; g, v = d['gci'], d['vo'] > 0; x, y = (sf.read(f'{F}/{name}-{n}/{i}.flac')[0] for n in ('teacher', 'heard')); R, G = [], []
    for k, a, b, c, w in frames(g, v, min(len(x), len(y))):
        X, Y = (np.abs(np.fft.rfft(s[a:b + 1] * w, N)) ** 2 for s in (x, y)); h = 2 / (g[k + 1] - g[k - 1]); q = np.arange(1, int(7200 / h)) * h; e = lambda P: 10 * np.log10(np.array([P[int((f - h / 2) * N / FS):int((f + h / 2) * N / FS) + 2].sum() for f in q]) + 1e-9); G.append(np.interp(grid, q, np.clip(e(X) - e(Y), -25, 25))); R.append((k, a, b, c, w))
    A[i] = x, y, R, np.array(G)
half = [np.concatenate([A[i][3] for i in ids[j::2]]) for j in (0, 1)]; B = []
for H in half: m = H.mean(0); B.append((m, np.linalg.svd(H - m, full_matrices=False)[2]))
print(name, 'spread that is left, dB, of', round(float(np.sqrt((half[0] ** 2).mean())), 2), {K: round(float(np.sqrt((((half[0] - B[1][0]) - (half[0] - B[1][0]) @ B[1][1][:K].T @ B[1][1][:K]) ** 2).mean())), 2) for K in (0, 4, 8, 16, 32)})
for q, i in enumerate(ids):
    x, y, R, G = A[i]; m, V = B[1 - q % 2]; ks = np.array([r[0] for r in R]); near = np.stack([G[np.abs(ks - k) <= 3].mean(0) for k in ks]); O = dict(harm=G, harm7=near, still=np.tile(m, (len(G), 1)), **{f'k{K}': m + (G - m) @ V[:K].T @ V[:K] for K in (4, 8, 16)})
    o = A[ids[(q + 1) % len(ids)]][3]; o = np.concatenate([o] * (len(G) // len(o) + 1))[:len(G)]; quick = lambda M: M - np.stack([np.convolve(np.pad(c, 3, 'edge'), np.ones(7) / 7, 'valid') for c in M.T], 1); C = V[:16].T @ V[:16]; O['other'] = quick(o) @ C; O['otherhalf'] = O['other'] / 2; O['own'] = quick(G) @ C
    for n, E in O.items():
        z = y.copy()
        for (k, a, b, c, w), e in zip(R, E):
            s = y[a:b + 1] * w; pad = np.zeros(N); pad[256:256 + len(s)] = s; r = np.fft.irfft(np.fft.rfft(pad) * 10 ** (np.interp(fq, grid, e) / 20)); lo = a - 256; i0, i1 = max(0, lo), min(len(z), lo + N); z[i0:i1] += (r - pad)[i0 - lo:i1 - lo]
        f = f'{out}/{name}-{n}'; os.makedirs(f, exist_ok=True); sf.write(f'{f}/{i}.flac', np.clip(z / np.sqrt((z ** 2).mean()) * .05, -.99, .99), 16000)
