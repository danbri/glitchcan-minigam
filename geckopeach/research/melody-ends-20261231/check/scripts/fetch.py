"""Clips for test H from the new readers: chosen by the rule of the author's pick3.py, brought from the blocks of readers.py.   SEED=912 python3 fetch.py <table prefix> <folder of readers.py> <out folder>      (recordings are only measured, never published)"""
import io, json, os, sys, time; import pick3
t, d, out = sys.argv[1:4]; need = pick3.main(t, '', out, [24, 0, 0, 0, 24]); need = {i for i in need if not os.path.exists(f'{out}/{i}.wav')}
import pyarrow.parquet as pq, soundfile as sf; from huggingface_hub import HfFileSystem; fs = HfFileSystem(); B = [b for b in json.load(open(d + '/ids.json')) if any(v['id'] in need for v in b['rows'])]; print(len(B), 'blocks', len(need), 'recordings')
for b in B:
    P = pq.ParquetFile(fs.open(b['file'], block_size=2 ** 25)); 
    for q in P.read_row_group(b['group'], columns=['id', 'audio']).to_pylist():
        if q['id'] in need: x, sr = sf.read(io.BytesIO(q['audio']['bytes'])); sf.write(f'{out}/{q["id"]}.wav', x, sr, subtype='PCM_16'); need.discard(q['id'])
    print(len(need), flush=True); time.sleep(4)
