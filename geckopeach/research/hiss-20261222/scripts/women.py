"""WAVs of real women for the level table: the SAME 100 CMU ARCTIC prompts as the men of research/men-20261222.
  python3 -I women.py <items.json> <out> code=<parquet> ...     Hub MikhailT/cmu-arctic; then `prep.py align <out>/<code>` of the men's work"""
import io, json, os, sys
import numpy as np, pyarrow.parquet as pq, soundfile as sf
items = json.load(open(sys.argv[1])); out = sys.argv[2]
for s in sys.argv[3:]:
    c, f = s.split('='); R = {r['file'][:-4].split('-')[-1]: r for r in pq.read_table(f).slice(0, 300).to_pylist()}; d = f'{out}/{c}'; os.makedirs(d, exist_ok=True); keep = []
    for it in items:
        r = R.get(it['id'])
        if not r or r['text'] != it['text']: continue
        x, fs = sf.read(io.BytesIO(r['audio']['bytes']), dtype='float64'); assert fs == 16000; x = x - x.mean()
        sf.write(f"{d}/{it['id']}.wav", x / np.abs(x).max() * .7, fs, subtype='PCM_16'); keep.append(it)
    json.dump(keep, open(d + '/items.json', 'w')); print(c, len(keep))
