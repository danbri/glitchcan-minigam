"""Near frame of WavLM (lower = nearer to real readers).   python3 near.py <name>=<folder of apply.py> ...   (needs REF, see part-of-the-engine-20261230/scripts/judges.py)"""
import sys,os,json; sys.path[:0]=[os.path.dirname(os.path.abspath(__file__)) + '/../../part-of-the-engine-20261230/scripts']
import numpy as np, soundfile as sf; from judges import Near; from norm import norm
N=Near(); out={}
for a in sys.argv[1:]:
    n,d=a.split('='); v=[]
    for f in sorted(os.listdir(d+'/1')):
        if f.endswith('.wav'): x=norm(*sf.read(f'{d}/1/{f}'),1); r=N(x[None],x); v.append(float(np.ravel(r)[0]))
    out[n]=v; print(n,round(np.mean(v),1),round(np.std(v,ddof=1)/len(v)**.5,1),flush=True)
json.dump(out,open('near.json','w'))
