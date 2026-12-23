"""pick.py <parquet dir> <out sentences.json>: 60 ARCTIC set A sentences of 6 to 13 words that all seven speakers have."""
import glob, json, os, random, sys
import pyarrow.parquet as pq
S = None; T = {}
for f in sorted(glob.glob(sys.argv[1] + '/*.parquet')):
    r = pq.read_table(f, columns=['file', 'text']).to_pylist(); ids = set()
    for x in r:
        i = os.path.basename(x['file']).rsplit('.', 1)[0].split('-')[-1]
        if i.startswith('a'): ids.add(i); T[i] = x['text']
    print(f, len(r), len(ids), r[0]['file']); S = ids if S is None else S & ids
c = sorted(i for i in S if 6 <= len(T[i].split()) <= 13); random.Random(20261222).shuffle(c)
json.dump([{'id': i, 'text': T[i]} for i in sorted(c[:60])], open(sys.argv[2], 'w'), indent=0)
