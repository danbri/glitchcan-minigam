import json,sys,concurrent.futures as cf
from huggingface_hub import HfFileSystem
import pyarrow.parquet as pq
fs=HfFileSystem()
def one(f,cols):
    with fs.open(f,block_size=2**20,cache_type='readahead') as h:
        p=pq.ParquetFile(h); o=[]
        for g in range(p.num_row_groups):
            t=p.read_row_group(g,columns=cols).to_pylist(); o+=[[f,g,i,r] for i,r in enumerate(t)]
    return o
rep,pat,cols,out=sys.argv[1:]
F=sorted(fs.glob(f'datasets/{rep}/{pat}'))
print(len(F)); R=[]
with cf.ThreadPoolExecutor(8) as p:
    for o in p.map(lambda f:one(f,cols.split(',')),F): R+=o
json.dump(R,open(out,'w')); print(len(R),R[0],R[-1])
