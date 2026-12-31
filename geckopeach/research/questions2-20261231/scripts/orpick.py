"""The recordings of the chosen questions of ortext.py: read, turned into numbers (as collect.py) and thrown away.   python3 orpick.py <picked.json> <labels.pkl> <out.pkl>"""
import io, json, os, pickle, sys, time, pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; from collect2 import pitch, level; from sound import ends
P = json.load(open(sys.argv[1])); L = pickle.load(open(sys.argv[2], 'rb')); O = pickle.load(open(sys.argv[3], 'rb')) if os.path.exists(sys.argv[3]) else []; done = {o['id'] for o in O}; fs = HfFileSystem(); last = None
for q in sorted(P, key=lambda q: (q['file'], q['group'], q['row'])):
    if q['id'] in done : continue
    for n in range(8):
        try:
            if last != (q['file'], q['group']): A = pq.ParquetFile(fs.open(q['file'], block_size=2 ** 25)).read_row_group(q['group'], columns=['audio']).column('audio'); last = q['file'], q['group']
            break
        except Exception as e: print('again', repr(e)[:80], flush=True); time.sleep(20)
    x, sr = sf.read(io.BytesIO(A[q['row']].as_py()['bytes'])); y = pitch(x, sr)
    if y is None: continue
    import numpy as np; m = np.nanmedian(y[1].astype(float)); w, p = L.get(q['id'], ([], [])); O.append(dict(id=q['id'], reader=q['reader'], text=q['text'], words=[v for v in w if v[2]], phones=[v for v in p if v[2] not in ('', 'sil', 'sp', 'spn')], t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), end=ends(x, sr, m > 12 * np.log2(1.55)), sex='F' if m > 12 * np.log2(1.55) else 'M', dur=len(x) / sr))
    if len(O) % 10 == 0: print(len(O), flush=True); pickle.dump(O, open(sys.argv[3], 'wb'))
pickle.dump(O, open(sys.argv[3], 'wb')); print('all', len(O))
