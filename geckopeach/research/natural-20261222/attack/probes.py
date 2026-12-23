import sys,os,glob,numpy as np,soundfile as sf
sys.path.insert(0,'/home/user/wt-natural/geckopeach/research/natural-20261222/ear/scripts'); import faults as F
from scipy.signal import resample_poly,firwin,fftconvolve
def ring(x): return x*np.sin(2*np.pi*30*np.arange(len(x))/16000)
def flat(x): f,s,a=F.an(x); v=f>0; f[v]=np.median(f[v]); return F.syn(f,s,a)
def quiet(x): return x*.03
def lp4k(x): return fftconvolve(x,firwin(401,4000,fs=16000),'same')
def pause(x): n=len(x)//2; return np.concatenate([x[:n],np.zeros(8000),x[n:]])
def pad1s(x): return np.concatenate([np.zeros(16000),x,np.zeros(16000)])
L=dict(ring=ring,dalek=lambda x:ring(flat(x)),flat=flat,quiet=quiet,lp4k=lp4k,pause=pause,pad1s=pad1s)
for s,ks in (('real-bdl',L),('real-rxr',('ring','dalek','flat')),('live-man',('quiet','lp4k','pause','pad1s','ring'))):
    for p in sorted(glob.glob(f'j/{s}/*.wav')):
        x,fs=sf.read(p); x=x if fs==16000 else resample_poly(x,1,fs//16000)
        for k in ks: d=f'j/{s}+{k}'; os.makedirs(d,exist_ok=True); y=L[k](x); sf.write(d+'/'+os.path.basename(p),y/max(1,abs(y).max()/.9),16000)
