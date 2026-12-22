import io,json,os,sys,numpy as np,soundfile as sf,pyarrow.parquet as pq
S=json.load(open('ac.json'))
for c,f in dict(slt='../hist/arctic-slt.parquet',clb='pq/clb.parquet',lnh='pq/lnh.parquet',ljm='pq/ljm.parquet',bdl='../hist/arctic-bdl.parquet',rms='pq/rms.parquet',aew='pq/aew.parquet').items():
    R={r['file'][:-4].split('-')[-1]:r for r in pq.read_table(f).to_pylist()}; d='ac/'+c; os.makedirs(d,exist_ok=True)
    for it in S:
        x,fs=sf.read(io.BytesIO(R[it['id']]['audio']['bytes']),dtype='float64'); assert fs==16000; x=x-x.mean(); sf.write(f"{d}/{it['id']}.wav",x/np.abs(x).max()*.7,fs,subtype='PCM_16')
    json.dump(S,open(d+'/items.json','w')); print(c,flush=True)
