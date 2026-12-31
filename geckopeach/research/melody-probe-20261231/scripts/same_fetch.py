"""The pitch of the recordings of same_text.py (LibriTTS, CC BY 4.0). The sound is read, measured and thrown away.   python3 -I same_fetch.py <foot.json> <same.json> <out.pkl>
Like ../../reader-melody-20261231/scripts/collect.py, but only the blocks that have these recordings."""
import collections, io, json, os, pickle, sys, time; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/../../reader-melody-20261231/scripts')
import pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; from collect2 import pitch, level
foot, same, out = sys.argv[1:]; ids = {i: p for v in json.load(open(same)).values() for p, i in v}; G = collections.defaultdict(list); fs = HfFileSystem(); O = []; left = dict(ids); size = 0
for f, g, n, a, b, z in json.load(open(foot)):
    p = f.split('/')[-2].replace('.', '-')
    if any(q == p and a <= i <= b for i, q in ids.items()): G[f].append((g, a, b))
print(len(G), 'files', sum(map(len, G.values())), 'blocks', flush=True); t0 = time.time()
def again(f):
    for k in range(9):
        try: return f()
        except Exception as e: print('again', repr(e)[:90], flush=True); time.sleep(20 * (k + 1))
for f, L in G.items():
    p = f.split('/')[-2].replace('.', '-'); P = again(lambda: pq.ParquetFile(fs.open(f, block_size=2 ** 16, cache_type='readahead')))
    for g, a, b in L:
        if not any(q == p and a <= i <= b for i, q in left.items()): continue
        I = again(lambda: P.read_row_group(g, columns=['id']).column('id').to_pylist()); k = [z for z, i in enumerate(I) if i in left]
        if not k: continue
        Q = again(lambda: P.read_row_group(g, columns=['text_normalized', 'speaker_id', 'audio'])); size += Q.nbytes
        for z in k:
            q = Q.slice(z, 1).to_pylist()[0]; x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); y = pitch(x, sr); left.pop(I[z])
            if y is not None: O.append(dict(id=I[z], reader=str(q['speaker_id']), text=q['text_normalized'], t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr))
        del Q
    pickle.dump(O, open(out + '.part', 'wb')); os.replace(out + '.part', out); print(os.path.basename(f), len(O), 'left', len(left), '%.1f GB %.0f s' % (size / 1e9, time.time() - t0), flush=True)
