"""Readers of LibriTTS (CC BY 4.0, H. Zen and others 2019) -> numbers only: words, times of the sounds (labels.py), pitch and level each 10 ms. The sound is read, measured and thrown away.
  python3 collect.py <folder of labels.py> <out folder> <part, e.g. train.clean.100> <first file> <step>      -> <out>/<part>-<file>.pkl
Why again: the numbers of real-rhythm-20261230 were deleted, had only a part of the sentences of a reader, and so few whole paragraphs."""
import io, os, pickle, sys, time, pyarrow.parquet as pq, soundfile as sf
from huggingface_hub import HfFileSystem
from collect2 import pitch, level
lab, out, part, a, step = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
if __name__ == '__main__':
    fs = HfFileSystem(); F = sorted(fs.glob(f'datasets/mythicinfinity/libritts/data/{part}/*.parquet')); L = pickle.load(open(f'{lab}/{part.replace(".", "-")}.pkl', 'rb')); os.makedirs(out, exist_ok=True)
    for n in range(a, len(F), step):
        dst = f'{out}/{part}-{n:02d}.pkl'
        if os.path.exists(dst): continue
        t = time.time(); o = []; seen = none = 0; P = pq.ParquetFile(fs.open(F[n], block_size=2 ** 25))
        for g in range(P.num_row_groups):
            for k in range(5):
                try: Q = P.read_row_group(g, columns=['text_normalized', 'id', 'speaker_id', 'audio']).to_pylist(); break
                except Exception as e: print('again', repr(e)[:100], flush=True); time.sleep(5 * (k + 1)); P = pq.ParquetFile(fs.open(F[n], block_size=2 ** 25))
            for q in Q:
                seen += 1
                if q['id'] not in L: none += 1; continue
                x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); y = pitch(x, sr)
                if y is None: none += 1; continue
                w, p = L[q['id']]; o.append(dict(id=q['id'], reader=q['speaker_id'], text=q['text_normalized'], words=[v for v in w if v[2]], phones=[v for v in p if v[2] not in ('', 'sil', 'sp', 'spn')], t0=y[0], st=y[1], db=level(x, sr, y[0], len(y[1])), dur=len(x) / sr))
            del Q
        pickle.dump(o, open(dst + '.part', 'wb')); os.replace(dst + '.part', dst); print(part, n, 'seen', seen, 'kept', len(o), 'left out', none, '%.0f s' % (time.time() - t), flush=True)
