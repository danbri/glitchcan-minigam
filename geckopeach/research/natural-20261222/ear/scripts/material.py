"""material.py <work dir>: <work>/raw/* and the ARCTIC parquet files -> <work>/norm/<system>/<id>.wav, one level, band and noise floor (norm.py); faults and cheats too."""
import io, json, os, sys, zlib
import numpy as np, pyarrow.parquet as pq, soundfile as sf
H = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, H)
import faults as F
from norm import norm
W = sys.argv[1]; S = [s['id'] for s in json.load(open(H + '/../sentences.json'))]; SUB = S[1::5] + S[3::5]; SUB = sorted(SUB)[:24]
def put(n, i, x, fs):
    p = f'{W}/norm/{n}/{i}.wav'; os.makedirs(os.path.dirname(p), exist_ok=True); sf.write(p, norm(x, fs, zlib.crc32((n + i).encode())), 16000, 'PCM_16')
def rs(n, i): return np.random.default_rng(zlib.crc32((n + i).encode()))
def r16(x, fs): return norm(x, fs, 0, floor=False)
for s in 'bdl rms aew clb slt ljm lnh'.split():
    if os.path.exists(f'{W}/norm/real-{s}/{S[-1]}.wav') and (s not in ('bdl', 'rms', 'clb', 'slt') or os.path.exists(f'{W}/norm/real-{s}+slow/{SUB[-1]}.wav')): continue
    for r in pq.read_table(f'{W}/pq/{s}.parquet').to_pylist():
        i = r['file'][:-4].split('-')[-1]
        if i not in S or (os.path.exists(f'{W}/norm/real-{s}/{i}.wav') and (i not in SUB or s not in ('bdl', 'rms', 'clb', 'slt') or os.path.exists(f'{W}/norm/real-{s}+slow/{i}.wav'))): continue
        x, fs = sf.read(io.BytesIO(r['audio']['bytes'])); put('real-' + s, i, x, fs)
        if s in ('bdl', 'rms', 'clb', 'slt') and i in SUB:
            y = r16(x, fs)
            for f in F.FAULTS: put(f'real-{s}+{f}', i, getattr(F, f)(y.astype(np.float64), rs(f, i)), 16000)
    print(s, flush=True)
if len(sys.argv) > 2 and not os.path.exists(f'{W}/norm/real-libri/39.wav'):
    for k, r in enumerate(pq.read_table(sys.argv[2]).to_pylist()[:40]):
        x, fs = sf.read(io.BytesIO(r['audio']['bytes'])); put('real-libri', '%02d' % k, x[:fs * 5], fs)
for n in sorted(os.listdir(W + '/raw')):
    for i in S:
        p = f'{W}/raw/{n}/{i}.wav'
        if os.path.exists(f'{W}/norm/{n}/{i}.wav') or not os.path.exists(p): continue
        x, fs = sf.read(p); put(n, i, x, fs)
        if n in ('man-now', 'woman-now') and i in SUB:
            y = r16(x, fs)
            for f in F.CHEATS: put(f'{n}+{f}', i, getattr(F, f)(y.astype(np.float64), rs(f, i)), 16000)
    print(n, len(os.listdir(f'{W}/norm/{n}')) if os.path.isdir(f'{W}/norm/{n}') else 0, flush=True)
