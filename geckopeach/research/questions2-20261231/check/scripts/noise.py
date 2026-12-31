"""Four noises that the author did not use, 16 kHz, 90 s, mean power 1.   python3 noise.py <out.npz>      (reads eight recordings of LibriTTS dev.other for `three`; never published)
car: deep steady noise (-9 dB for each octave) with a hum; rain: steady, more high sounds; kitchen: short blows, 3 a second, over a weak hum; three: three readers at the same time"""
import io, os, sys, numpy as np, pyarrow.parquet as pq, soundfile as sf; from scipy.signal import resample_poly; from huggingface_hub import HfFileSystem
N = 90 * 16000; r = np.random.default_rng(4711); f = np.fft.rfftfreq(N, 1 / 16000); t = np.arange(N) / 16000; one = lambda x: (x / np.sqrt(np.mean(x ** 2))).astype(np.float32)
col = lambda g: one(np.fft.irfft(np.fft.rfft(r.standard_normal(N)) * g, N)); band = (f > 60) & (f < 7300)
car = one(col(band * (np.maximum(f, 60) / 100) ** -1.5) + .4 * sum(np.sin(2 * np.pi * 83 * k * t + k) / k for k in (1, 2, 3, 4))); rain = col(band * (np.maximum(f, 60) / 1000) ** .25)
k = np.zeros(N); 
for s in np.cumsum(r.exponential(1 / 3, 400)):
    a = int(s * 16000)
    if a + 4000 < N: u = np.arange(4000) / 16000; q = np.exp(-u / r.uniform(.01, .06)); k[a:a + 4000] += r.uniform(.3, 1) * q * (r.standard_normal(4000) * .3 + sum(np.sin(2 * np.pi * h * u) for h in r.uniform(600, 6000, 4)))
kitchen = one(one(k) + .35 * col(band * (np.maximum(f, 60) / 300) ** -1.))
fs = HfFileSystem(); P = pq.ParquetFile(fs.open(sorted(fs.glob('datasets/mythicinfinity/libritts/data/dev.other/*.parquet'))[1], block_size=2 ** 24)); V = {}
for g in range(0, P.num_row_groups):
    Q = P.read_row_group(g, columns=['speaker_id', 'audio']).to_pylist()
    for q in Q:
        if len(V) < 3 or q['speaker_id'] in V:
            L = V.setdefault(q['speaker_id'], [])
            if sum(map(len, L)) < N: x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); L.append(one(resample_poly(x, 2, 3)))
    if len(V) == 3 and all(sum(map(len, L)) > N / 4 for L in V.values()): break
three = one(sum(np.resize(np.concatenate(L), N) for L in V.values())); np.savez(sys.argv[1], car=car, rain=rain, kitchen=kitchen, three=three); print(list(V), [round(sum(map(len, L)) / 16000) for L in V.values()])
