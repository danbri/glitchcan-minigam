"""Is the teacher right over 7.5 kHz? Real readers of HiFi-TTS (CC BY 4.0, 44.1 kHz) against Kokoro and our voices, without labels: sounds of the kind S are frames of 20 ms with 15 dB more power at 3.5-11 kHz than under 2.5 kHz, at most 25 dB under the loudest frame of the text;
S if the part over 4.5 kHz is over that at 2-4.5 kHz by 6 dB, SH if it is less by 0 or more. Vowel frames: the loudest 30 % under 4 kHz. Middle values, dB against the mean power of the vowel frames.
  python3 readers.py <out.json> <name>=<folder of wav> ... (the readers come from the local copy of the data set)"""
import glob, io, json, os, sys, numpy as np, soundfile as sf
import pyarrow.parquet as pq
B = [(3000, 5500), (5500, 7500), (7500, 9500), (9500, 11000), (12000, 20000)]
def frames(x, fs):
    n = int(.02 * fs); m = len(x) // (n // 2) - 1; w = np.hanning(n); p = np.abs(np.fft.rfft(np.stack([x[i * (n // 2):i * (n // 2) + n] * w for i in range(m)]), axis=1)) ** 2; h = np.fft.rfftfreq(n, 1 / fs); s = lambda a, b: p[:, (h >= a) & (h < b)].sum(1) + 1e-15
    low, high = s(60, 2500), s(3500, 11000); wide = s(60, 11000); vow = s(60, 4000); v = (vow >= np.quantile(vow, .7)) & (low > 10 * high); ref = wide[v].mean(); F = 10 * np.log10(np.stack([s(*b) for b in B], 1) / ref); hiss = (high > 31 * low) & (wide > wide.max() / 316); d = 10 * np.log10(s(4500, 11000) / s(2000, 4500)); return F[hiss & (d > 6)], F[hiss & (d < 0)], F[v]
def show(n, L):
    o = [np.concatenate(z) for z in zip(*L)]; r = [np.median(z, 0).round(1).tolist() if len(z) > 10 else None for z in o]; print('%-14s' % n, *['%s %s (%d)' % (k, ' '.join('%6.1f' % v for v in q) if q else '-', len(z)) for k, q, z in zip(('S', '| SH', '| vowels'), r, o)], flush=True); return dict(S=r[0], SH=r[1], vowels=r[2])
O = {}; R = {}; print(B)
for f in glob.glob(os.path.expanduser('~/.cache/huggingface/hub/datasets--MikhailT--hifi-tts/snapshots/*/data/*.parquet')):
    t = pq.read_table(f).to_pylist()
    for q in t: k = str(q.get('speaker') or q.get('speaker_id') or q.get('reader_id')); a = q['audio']; x, fs = sf.read(io.BytesIO(a['bytes'])); R.setdefault(k, []).append(frames(x, fs)) if len(R.get(k, [])) < 60 else 0
print({k: v for k, v in t[0].items() if k != 'audio'})
for k in sorted(R): O['reader ' + k] = show('reader ' + k, R[k])
for a in sys.argv[2:]: n, d = a.split('='); O[n] = show(n, [frames(*sf.read(f)) for f in sorted(glob.glob(d + '/*.wav'))])
json.dump(O, open(sys.argv[1], 'w'), indent=0)
