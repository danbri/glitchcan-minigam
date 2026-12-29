"""python3 made-weak.py     Does weak()/regular read a period change in a weak voice that has none, only noise? made vowels whose loudness goes from 0 to -22 dB, with steady room noise"""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))+'/../scripts')
import numpy as np, scipy.signal as ss
from multiprocessing import Pool
import regular as R, weak as W
def mk(a):
    kw,floor,seed=a; y,_=R.made(**kw,seed=seed); n=len(y); t=np.arange(n)/16000
    env=10**(-(11-11*np.cos(2*np.pi*t/3))/20)   # 0..-22 dB
    y=y*env; r=np.random.default_rng(seed+50)
    if floor is not None:
        z=ss.lfilter([1],[1,-.9],r.normal(size=n)); b=ss.butter(4,(80,1500),'band',fs=16000,output='sos'); z*=np.sqrt(np.mean(ss.sosfilt(b,y[:4000])**2)/np.mean(ss.sosfilt(b,z)**2))*10**(floor/20); y=y+z
    return y
if __name__=='__main__':
    p=Pool(3)
    for n,kw,fl in (('clean',{},None),('noise-14 breath',dict(noise=-14),None),('noise-8 breath',dict(noise=-8),None),('noise-4 breath',dict(noise=-4),None),('floor-30',{},-30),('floor-24',{},-24),('jit1',dict(jit=.01),None),('jit3',dict(jit=.03),None),('jit3 floor-24',dict(jit=.03),-24)):
        w=W.weak(p.map(mk,[(kw,fl,s) for s in range(4)]),p); print('%-16s'%n,'per% by loudness bin',[round(float(v[6]),2) for v in w.values()],'irr low',[round(float(v[1]),1) for v in w.values()],'beat hi',[round(float(v[5]),2) for v in w.values()],flush=True)
