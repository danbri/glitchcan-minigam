# how much of the 40-band picture of Kokoro depends on tiny changes of pitch / energy / speed of the render, i.e. what a text network can never hit exactly
import sys,os,json,pickle,numpy as np
S='/tmp/claude-0/s/771556418488/scratchpad/'; sys.argv=['x','kokoro','1','96']; sys.path.insert(0,S); K0='/home/user/wt-kokoro/geckopeach/research/natural-20261222/kokoro'; sys.path.insert(0,K0); os.chdir(K0)
from stu import pic,lev; from kok import *; import scipy.signal as ss
T=json.load(open(S+'texts.json')); T={k:T[k] for k in list(T)[:5]}; K=Kokoro(threads=2); P=phrases(T); R={}
for i,p in P.items():
    u=K.units(p); d,f,n=K.front(u); f=np.asarray(f); n=np.asarray(n); y0=K.sound(u,d,f,n); N=len(y0)//240-1; g=lambda y:pic(lev(ss.resample_poly(y,2,3).astype(float)),N); a=g(y0); ok=a.max(1)>a.max()-45; fl=a.max()-55; a=np.maximum(a,fl)
    sm=lambda v,k:ss.lfilter(np.ones(k)/k,1,np.pad(v,((0,k-1),(0,0))),axis=0)[k-1:]
    for name,(f1,n1) in {'same again':(f,n),'pitch x1.01':(f*1.01,n),'pitch x1.03':(f*1.03,n),'energy +0.1 (0.9 dB)':(f,n+.1*(n>-1)),'pitch x0.8':(f*.8,n)}.items():
        b=np.maximum(g(K.sound(u,d,f1,n1)),fl); e=(a-b)[ok]; e3=(sm(a,3)-sm(b,3))[ok]; R.setdefault(name,[]).append([np.sqrt((e**2).mean()),np.sqrt((e[:,:12]**2).mean()),np.sqrt((e[:,20:]**2).mean()),np.sqrt((e3**2).mean()),(e**2).sum()/((a[ok]-a[ok].mean(0))**2).sum()])
for k,v in R.items(): print('%-22s rms %.2f dB  bands 1-12 %.2f  bands 21-40 %.2f  mean of 3 frames %.2f  share of the spread %.3f'%(k,*np.mean(v,0)))
