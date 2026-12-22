import sys,importlib.util
sp=importlib.util.spec_from_file_location('s','/tmp/claude-0/s/771556418488/scratchpad/swap/swap_run3.py'); m=importlib.util.module_from_spec(sp); sp.loader.exec_module(m)
import numpy as np, argparse, json
S='/tmp/claude-0/s/771556418488/scratchpad/swap'
cs=[(0,500),(500,1000),(1000,2500),(2500,5000),(5000,8001)]
sm=lambda X,w:np.apply_along_axis(lambda v:np.convolve(np.pad(v,len(w)//2,mode='edge'),w/w.sum(),'valid'),1,X)
wide=np.hanning(81)
A={}
def add(c,ls,k,mk):
    X=ls*4.343; D=X-sm(X,wide)
    for b in cs:
        fb=(m.FREQ>=b[0])&(m.FREQ<b[1]); A.setdefault((k,b[0],c),[]).append(np.sqrt((D[mk][:,fb]**2).mean(1)))
        V=X[mk][:,fb]; A.setdefault((k+'-time',b[0],c),[]).append(np.sqrt((np.diff(X[:,fb],axis=0)**2).mean(1))[mk[1:]&mk[:-1]])
per=[]
for it in m.load(argparse.Namespace(dir=S+'/d',donor=S+'/rms',ids='')):
    M=it.masks()
    h=np.hanning(2*int(200/m.FREQ[1])+1)
    for k in ('vow','lrwy','nas'):
        for c in 'RBD': add(c,it.S[c].ls,k,M[k])
        add('R200',sm(it.S['R'].ls,h),k,M[k])
out={}
for k in sorted({q[:2] for q in A}):
    r={c:round(float(np.mean(np.concatenate(A[k+(c,)]))),2) for c in ('R','D','B','R200')}; print(k,r); out['%s %d'%k]=r
json.dump(out,open('/home/user/wt-swap/geckopeach/research/swap-20261221/contrast.json','w'),indent=0)
