"""The recordings of the questions of a part of LibriTTS (CC BY 4.0), read, measured with sound.py and thrown away.   python3 recordings.py <table prefix> <part, e.g. dev.clean> <out.json>     -> { "id": [up, end, kind, sex, reader, text] }
Only a recording with one sentence, or its last sentence. Also as many statements of the same readers, by lot."""
import io, json, os, sys, time, numpy as np
H = os.path.dirname(os.path.abspath(__file__)); sys.path[:0] = [H, H + '/../../reader-melody-20261231/scripts']; from tables import Table; from kinds import kind; from sound import ends
T = Table(sys.argv[1], scale=False); L = {}
for j, q in enumerate(T.S): L[q['id']] = (q, T.g[j]) # the last sentence of a recording
Q = {i: v for i, v in L.items() if v[1] != '-'}; ask = [i for i, (q, g) in Q.items() if q['ends'][-1] == '?']; rest = [i for i, (q, g) in Q.items() if q['ends'][-1] == '.' and q['z'] == 0 and len(q['of']) >= 5]; need = set(ask) | {rest[k] for k in np.random.default_rng(5).permutation(len(rest))[:len(ask)]}; print(len(need), flush=True)
import pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; fs = HfFileSystem(); R = {}
for f in sorted(fs.glob(f'datasets/mythicinfinity/libritts/data/{sys.argv[2]}/*.parquet')):
    P = pq.ParquetFile(fs.open(f, block_size=2 ** 23)); ids = P.read(columns=['id']).column(0).to_pylist(); a = 0
    for g in range(P.num_row_groups):
        m = P.metadata.row_group(g).num_rows; k = [z for z in range(m) if ids[a + z] in need]; a += m
        if not k: continue
        for n in range(6):
            try: A = P.read_row_group(g, columns=['audio']).column('audio'); break
            except Exception as e: print('again', repr(e)[:80], flush=True); time.sleep(5 * (n + 1)); P = pq.ParquetFile(fs.open(f, block_size=2 ** 23))
        for z in k:
            i = ids[a - m + z]; x, sr = sf.read(io.BytesIO(A[z].as_py()['bytes'])); q, s = Q[i]; r = ends(x[int(max(0, q['from'] - .05) * sr):], sr, s == 'F')
            if r: R[i] = [round(float(r[0]), 2), round(float(r[1]), 2), kind(q['words'], q['ends']), s, q['reader'], ' '.join(u + v for u, v in zip(q['words'], q['ends']))]
        del A
    print(os.path.basename(f), len(R), flush=True)
json.dump(R, open(sys.argv[3], 'w'), indent=0)
