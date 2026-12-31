"""Real readers of LibriTTS (CC BY 4.0) -> depth.py arrays. The sound is read into memory, measured and thrown away.
  python3 readers.py <men.npz> <women.npz> <part of the corpus, e.g. dev.clean> <number of its files> [readers to leave out, a,b,c]
SAVE=<folder>: also keeps the sound there for the other measures; delete it after.
At most 24 sentences of 3 to 14 s for each reader. Sex by the middle pitch (under 160 Hz: with the numbers for men). Names: t-<reader>."""
import io, os, sys, collections, numpy as np, soundfile as sf, parselmouth, pyarrow.parquet as pq
from multiprocessing import Pool; from scipy.signal import resample_poly; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__))); import depth
import subprocess
class Web(io.RawIOBase): # a file of the web in pieces of 32 MB
    def __init__(s, u): s.u = u; s.at = 0; s.have = {}; h = subprocess.run(['curl', '-sIL', u], capture_output=True, text=True).stdout.lower(); s.n = int([l for l in h.splitlines() if l.startswith('content-length')][-1].split(':')[1])
    def readable(s): return True
    def seekable(s): return True
    def seek(s, o, w=0): s.at = o + (0, s.at, s.n)[w]; return s.at
    def tell(s): return s.at
    def size(s): return s.n
    def read(s, k=-1):
        k = s.n - s.at if k is None or k < 0 else min(k, s.n - s.at); o = b''; B = 1 << 25
        while k > 0:
            b = s.at // B
            if b not in s.have:
                if len(s.have) > 3: s.have.pop(next(iter(s.have)))
                s.have[b] = subprocess.run(['curl', '-sfL', '--retry', '6', '--retry-delay', '20', '-r', f'{b * B}-{min(s.n, (b + 1) * B) - 1}', s.u], capture_output=True, check=True).stdout
            d = s.have[b][s.at - b * B:s.at - b * B + k]; o += d; s.at += len(d); k -= len(d)
        return o
    def readinto(s, b): d = s.read(len(b)); b[:len(d)] = d; return len(d)
def read(raw): x, fs = sf.read(io.BytesIO(raw)); x = x if x.ndim == 1 else x[:, 0]; g = np.gcd(16000, fs); return resample_poly(x, 16000 // g, fs // g)
if __name__ == '__main__':
    m, w, part, n, *no = sys.argv[1:]; F = dict(m=m, w=w); O = {k: dict(np.load(f)) if os.path.exists(f) else {} for k, f in F.items()}; no = set(no[0].split(',')) if no else set(); pool = Pool(2); done = set(k[2:] for o in O.values() for k in o if k[:2] == 't-')
    for j in range(int(n)):
        q = pq.ParquetFile(Web(f'https://huggingface.co/datasets/mythicinfinity/libritts/resolve/main/data/{part}/{part}-{j:05d}-of-{int(n):05d}.parquet'))
        for g in range(q.num_row_groups):
            who = q.read_row_group(g, columns=['speaker_id']).column(0).to_pylist(); c = collections.Counter(s for s in who if s not in done and s not in no); new = [s for s, k in c.items() if k >= 25]
            if not new: continue
            A = q.read_row_group(g, columns=['audio']).column('audio')
            for s in new:
                X = []
                for k in np.flatnonzero(np.array(who) == s):
                    x = read(A[int(k)].as_py()['bytes'])
                    if 48000 <= len(x) <= 224000: X.append(x)
                    if len(X) == 24: break
                if len(X) < 8: continue
                if os.environ.get('SAVE'): p = os.environ['SAVE'] + '/' + s; os.makedirs(p, exist_ok=True); [sf.write(f'{p}/{k:02d}.flac', x / max(1, np.abs(x).max()), 16000, subtype='PCM_16') for k, x in enumerate(X)]
                f = np.concatenate([(lambda v: v[v > 0])(parselmouth.Sound(x, 16000).to_pitch_ac(time_step=.02, pitch_floor=65, pitch_ceiling=420).selected_array['frequency']) for x in X[:8]]); sex = 'm' if np.median(f) < 160 else 'w'; R = depth.many(X, sex == 'm', pool); d = depth.D(R)[R[:, depth.COL.index('loud')] > -10]; O[sex]['t-' + s] = R; done.add(s); print(sex, s, len(X), 'pitch %.0f' % np.median(R[:, 12]), *('%.1f' % v for v in np.median(d, 0)), flush=True)
        for k, f in F.items(): np.savez_compressed(f, **O[k])
