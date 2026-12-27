import os, sys, pickle, json, numpy as np
sys.path.insert(0,'/home/user/wt-seeds/geckopeach/research/natural-20261222/r3net')
from net3 import *
from ctrl import split
R=W+'seeds/run/'; D=pickle.load(open(W+'r3net/data-rel2.pkl','rb')); _,va,_=split(D,json.load(open(W+'ctrl/usable.json')),1); f=jax.jit(lambda n,a,b,c:net(n,a,b,c)[0]); NM=list(OUT)+[f'n{i}' for i in range(5)]+['m5','m6']; NM=NM[:29] if len(NM)>=29 else NM
def med(n):
    q=pickle.load(open(R+n+'/ema.pkl','rb'))['SH']; o=[]; V=[]
    for i in va[:12]:
        d=D[i]; j=np.minimum(np.arange(400),len(d['idx'])-1); nf=26 if 'vb' in q['g'] else 23; r=np.asarray(f(q['net'],d['idx'][j][None],d['flt'][j][None,:,:nf],d['pr'][j][None]))[0] if 0 else np.asarray(f(q['net'],d['idx'][j][None],d['flt'][j][None,:,:nf],d['pr'][j][None])); r=r.reshape(-1,29)[:len(d['idx'])]; v=np.zeros(len(r),bool)
        for a,t,_ in d['al']: v[int(t[0]*100):int(t[3]*100)]=a in VOICED
        o.append(r);V.append(v)
    o=np.concatenate(o);V=np.concatenate(V); return np.median(o[V],0), np.median(o[~V],0), q['g']
A={n:med(n) for n in sys.argv[1:]}; b=sys.argv[1]
print(OUT)
for n in sys.argv[2:]:
    for k,nm in ((0,'voiced'),(1,'other')): d=A[n][k]-A[b][k]; print(n,'-',b,nm,{(OUT[i] if i<len(OUT) else i):round(float(d[i]),1) for i in np.argsort(-abs(d))[:9]})
    print('   g',{k:round(float(np.abs(np.asarray(A[n][2][k])-np.asarray(A[b][2][k])).max()),2) for k in A[b][2] if k in A[n][2]})
