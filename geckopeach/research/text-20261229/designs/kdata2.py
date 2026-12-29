# Kokoro am_michael says the ARCTIC sentences; keep phone times, pitch, sound (16k picture later)
import sys,json,os,time,pickle,numpy as np
K0='/home/user/wt-kokoro/geckopeach/research/natural-20261222/kokoro'
sys.path.insert(0,K0); os.chdir(K0)
from kok import *; from labels import label
import scipy.signal as ss
S='/tmp/claude-0/s/771556418488/scratchpad/'
T=json.load(open(S+'texts2.json')); K=Kokoro(threads=3); P=phrases(T); O={}; t=time.time(); sec=0
for q,(i,p) in enumerate(P.items()):
    u=K.units(p); d,f,n=K.front(u); L=label(u,p,d,f,n); y=K.sound(u,d,f,n); sec+=len(y)/24000
    L['f0']=f.astype(np.float32); L['x']=ss.resample_poly(y,2,3).astype(np.float32); O[i]=L
    if q%10==0: print(q,round(sec),round(time.time()-t),flush=True); pickle.dump(O,open(S+'k2.pkl.t','wb')); os.replace(S+'k2.pkl.t',S+'k2.pkl')
pickle.dump(O,open(S+'k2.pkl','wb')); print('end',sec,time.time()-t)
