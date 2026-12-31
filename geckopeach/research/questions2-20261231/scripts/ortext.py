"""All questions with "or" in the texts of parts of LibriTTS (only the text columns are read).   python3 ortext.py <out.json> <part>[:first file] ..."""
import json, re, sys, time, pyarrow.parquet as pq; from huggingface_hub import HfFileSystem
fs = HfFileSystem(); O = []
for part in sys.argv[2:]:
    part, _, first = part.partition(':')
    for f in sorted(fs.glob(f'datasets/mythicinfinity/libritts/data/{part}/*.parquet'))[int(first or 0):]:
        for n in range(8):
            try: P = pq.ParquetFile(fs.open(f, block_size=2 ** 20)); c = [P.read_row_group(g, columns=['id', 'speaker_id', 'text_normalized']).to_pydict() for g in range(P.num_row_groups)]; break
            except Exception as e: print('again', repr(e)[:80], flush=True); time.sleep(10)
        for g, q in enumerate(c):
            for k, (i, r, t) in enumerate(zip(q['id'], q['speaker_id'], q['text_normalized'])):
                u = t.strip().strip('"\' ')
                if u.endswith('?') and re.search(r'\bor\b', u, re.I) and not re.search(r'[.?!;:].', u[:-1]) and '"' not in u: O.append(dict(id=i, reader=str(r), text=u, file=f, group=g, row=k))
        print(f[-28:], len(O), flush=True); json.dump(O, open(sys.argv[1], 'w'), indent=0)
