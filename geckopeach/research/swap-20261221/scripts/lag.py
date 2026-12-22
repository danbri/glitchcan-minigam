import sys,os,importlib.util
HERE=os.path.dirname(os.path.abspath(__file__))  # usage: python3 -I <this> <work dir with d/ (bdl) and rms/ (donor)>
sp=importlib.util.spec_from_file_location('s',os.path.join(HERE,'../../../tools/swap.py')); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
import numpy as np, argparse, json
from collections import defaultdict
S=sys.argv[1]
K=lambda p:next((k for k,v in m.CLASSES.items() if p in v))
L=defaultdict(list); A=[]; dist={'B':[], 'dtw':[]}
for it in m.load(argparse.Namespace(dir=S+'/d',donor=S+'/rms',ids='')):
    u=it.dtw(it.S['B'],it.S['R']); lag=(u-np.arange(it.n))*5; A.append(lag)
    d=it.dtw(it.S['D'],it.S['R']); lagD=(d-np.arange(it.n))*5
    ph=it.ph
    for i in range(len(ph)+1):
        t=ph[i]['t0'] if i<len(ph) else ph[-1]['t1']
        a='#' if i==0 else K(ph[i-1]['p']); b='#' if i==len(ph) else K(ph[i]['p'])
        f=min(it.n-1,int(t/.005)); L[a+'>'+b].append((lag[f],lagD[f]))
A=np.concatenate(A); print('engine frame that matches the recording frame, ms later: mean %.1f sd %.1f |lag| %.1f'%(A.mean(),A.std(),abs(A).mean()))
al=np.array(sum(L.values(),[])); print('at boundaries engine mean/sd',al[:,0].mean().round(1),al[:,0].std().round(1),'human donor',al[:,1].mean().round(1),al[:,1].std().round(1))
out={}
for k,v in sorted(L.items(),key=lambda q:-len(q[1])):
    v=np.array(v)
    if len(v)>=15: print(k,len(v),'engine %.0f sd %.0f | donor %.0f sd %.0f'%(v[:,0].mean(),v[:,0].std(),v[:,1].mean(),v[:,1].std())); out[k]=[len(v)]+[round(float(x),1) for x in (v[:,0].mean(),v[:,0].std(),v[:,1].mean(),v[:,1].std())]
json.dump(out,open(os.path.join(HERE,'../lags.json'),'w'),indent=0)
