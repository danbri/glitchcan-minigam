"""Plain questions and statements of OTHER readers (LibriTTS, CC BY 4.0, H. Zen and others, 2019), measured and thrown away.   python3 others.py <part, e.g. dev.other> <out.json> [most files]
Only recordings of one sentence. My own rule for the kind: starts with a helping verb, no "or", no short part after a comma."""
import io, json, re, sys, numpy as np, pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; from pitch import ends
HELP = set('is are was were am do does did have has had can could will would shall should may might must'.split()) | {w + "n't" for w in 'is are was were do does did have has had ca could wo would should must'.split()}; LEAD = {'and', 'but', 'so', 'then', 'well', 'oh', 'now'}
def kind(t):
    t = t.strip().strip('"\'').strip()
    if re.search(r'[.?!;:].', t[:-1]) or t[-1:] not in '.?' or '"' in t: return None
    w = [x.strip(',').lower() for x in t[:-1].split()]
    while len(w) > 1 and w[0] in LEAD: w = w[1:]
    if t[-1] == '.': return 'statement' if 4 <= len(w) <= 25 else None
    if not w or w[0] not in HELP or 'or' in w: return None
    parts = t[:-1].split(','); return None if len(parts) > 1 and len(parts[-1].split()) <= 4 else 'plain'
fs = HfFileSystem(); R = {}
def again(work):
    import time
    for n in range(12):
        try: return work()
        except Exception as e: print('again', repr(e)[:60], flush=True); time.sleep(30)
def sexof(x, sr): # from the middle pitch of this recording: over 155 Hz = F, as in the melody work
    import pyworld as pw; from scipy.signal import resample_poly; x = resample_poly(np.asarray(x, float), 8000, sr) if sr != 8000 else x; f, _ = pw.dio(x, 8000, f0_floor=60, f0_ceil=500); return 'F' if (f > 0).any() and np.median(f[f > 0]) > 155 else 'M'
for f in sorted(again(lambda: fs.glob(f'datasets/mythicinfinity/libritts/data/{sys.argv[1]}/*.parquet')))[:int((sys.argv + ['99'])[3])]:
    op = lambda: pq.ParquetFile(fs.open(f, block_size=2 ** 24)); P = again(op); c = again(lambda: P.read(columns=['id', 'speaker_id', 'text_normalized'])).to_pydict(); K = [kind(t) for t in c['text_normalized']]; Q = [i for i, k in enumerate(K) if k == 'plain']; S = [i for i, k in enumerate(K) if k == 'statement']
    need = set(Q); a = 0; rng = np.random.default_rng(1)
    for g in range(P.num_row_groups):
        m = P.metadata.row_group(g).num_rows; z = [i for i in Q if a <= i < a + m]
        if z:
            A = again(lambda: op().read_row_group(g, columns=['audio'])).column('audio'); st = [i for i in S if a <= i < a + m]; st = list(rng.permutation(st)[:2 * len(z)])
            for i in z + st:
                x, sr = sf.read(io.BytesIO(A[int(i - a)].as_py()['bytes'])); s = sexof(x, sr); r = ends(x, sr, s == 'F')
                if r: R[c['id'][i]] = dict(r, kind=K[i], sex=s, reader=c['speaker_id'][i], text=c['text_normalized'][i])
            del A
        a += m
    print(f[-30:], len(R), flush=True); json.dump(R, open(sys.argv[2], 'w'))
