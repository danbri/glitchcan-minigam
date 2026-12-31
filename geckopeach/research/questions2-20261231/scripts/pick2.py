"""Chooses the recordings of the test: plain questions (at most 5 of a reader) and questions with a question word (at most 3), one sentence, 4 to 25 words, by lot; brings them (never published).   python3 pick2.py <out folder> <table prefix>=<part> ..."""
import collections, io, json, os, sys, time, numpy as np; from tables import Table; from kinds import kind
out = sys.argv[1]; os.makedirs(out, exist_ok=True); C = {}; need = {}; rng = np.random.default_rng(12)
for a in sys.argv[2:]:
    p, part = a.split('='); T = Table(p); U = collections.Counter(q['id'] for q in T.S); n = collections.Counter(); w = collections.Counter(T.reader)
    for j in rng.permutation(len(T.S)):
        q = T.S[j]; r = q['reader']; k = {'plain': 'yn', 'wh': 'wh'}.get(kind(q['words'], q['ends'])); o = T.o[T.first[j]:T.first[j + 1]]
        if not k or T.g[j] == '-' or U[q['id']] > 1 or not 4 <= len(q['words']) <= 25 or w[r] < 25 or q['to'] - q['from'] > 12 or o[-1].sum() < 2 or n[r, k] >= dict(yn=5, wh=3)[k]: continue
        n[r, k] += 1; C[f'{k}-{q["id"]}'] = dict(reader=r, id=q['id'], sex=T.g[j], kind=k, table=p, row=int(j), text=' '.join(u + v for u, v in zip(q['words'], q['ends']))); need.setdefault(part, set()).add(q['id'])
json.dump(C, open(out + '/clips.json', 'w'), indent=0); print(collections.Counter((c['kind'], c['sex'], c['table'][-5:]) for c in C.values()), len({c['reader'] for c in C.values()}), 'readers', flush=True)
import pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; fs = HfFileSystem()
def again(f):
    for n in range(12):
        try: return f()
        except Exception as e: print('again', repr(e)[:80], flush=True); time.sleep(20)
for part, N in need.items():
    N = {i for i in N if not os.path.exists(f'{out}/{i}.wav')}
    for f in sorted(again(lambda: fs.glob(f'datasets/mythicinfinity/libritts/data/{part}/*.parquet'))):
        if not N: break
        op = lambda: pq.ParquetFile(fs.open(f, block_size=2 ** 25)); P = again(op); a = 0; ids = again(lambda: P.read(columns=['id']).column(0).to_pylist())
        for g in range(P.num_row_groups):
            m = P.metadata.row_group(g).num_rows; k = [z for z in range(m) if ids[a + z] in N]; a += m
            if not k: continue
            A = again(lambda: op().read_row_group(g, columns=['audio'])).column('audio')
            for z in k: x, sr = sf.read(io.BytesIO(A[z].as_py()['bytes'])); sf.write(f'{out}/{ids[a - m + z]}.wav', x, sr, subtype='PCM_16'); N.discard(ids[a - m + z])
            del A
        print(os.path.basename(f), 'still', len(N), flush=True)
