"""Controls of the likeness: recordings changed in one thing only (WORLD)."""
import sys, os, glob, numpy as np, soundfile as sf, pyworld as pw
from scipy.signal import resample_poly
from concurrent.futures import ProcessPoolExecutor
W='/tmp/claude-0/s/771556418488/scratchpad/identitychk/ctl/'
SRC={'michael':'/tmp/claude-0/s/771556418488/scratchpad/identity/dev/michael', **{s:'/home/user/wt-diff-dl/r3spk/real/'+s for s in 'aew ahw bdl jmk rms'.split()}}
MOD={'copy':{}, 'pitch-':dict(p=1/1.15),'pitch+':dict(p=1.15),'speed-':dict(s=1/1.15),'speed+':dict(s=1.15),'colour-':dict(t=-3),'colour+':dict(t=3),'quiet':dict(g=-10),'tube-long':dict(f=.857),'tube-short':dict(f=1.17)}
def one(a):
    s,p=a; x,fs=sf.read(p); x=x.astype(float)
    if fs!=16000: x=resample_poly(x,1,fs//16000); fs=16000
    for m,o in MOD.items():
        d=W+s+'-'+m; os.makedirs(d,exist_ok=True)
        if set(o)<= {'t','g'} and o:
            X=np.fft.rfft(x); f=np.fft.rfftfreq(len(x),1/fs); y=np.fft.irfft(X*10**((o.get('t',0)*np.log2(np.maximum(f,60)/500)+o.get('g',0))/20),len(x))
        else:
            f0,t=pw.harvest(x,fs,60,300); sp=pw.cheaptrick(x,f0,t,fs); ap=pw.d4c(x,f0,t,fs)
            if 'f' in o:
                n=sp.shape[1]; q=np.arange(n)/o['f']; sp=np.array([np.exp(np.interp(q,np.arange(n),np.log(r))) for r in sp]); ap=np.array([np.interp(q,np.arange(n),r) for r in ap])
            y=pw.synthesize(f0*o.get('p',1),sp,ap,fs,5./o.get('s',1))
        sf.write(d+'/'+os.path.basename(p),y/max(1,abs(y).max()),fs)
if __name__=='__main__':
    J=[(s,p) for s,d in SRC.items() for p in sorted(glob.glob(d+'/*.wav'))[:20]]; print(len(J))
    with ProcessPoolExecutor(2) as ex: list(ex.map(one,J))
