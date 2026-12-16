# Vowel-frame LTAS (middle 60% of each vowel), dB re 0-8 kHz power, per dir. Also H1-ish band. usage: spec.py dir [dir...]
import json, sys, os, numpy as np
from scipy.io import wavfile
from scipy.signal import resample_poly
VOW = set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW AX'.split())
edges=[0,250,500,1000,1500,2000,2500,3000,3500,4000,5000,6000,8000]
def load(p):
    fs,x=wavfile.read(p); x=x.astype(float)
    if x.ndim>1: x=x[:,0]
    if fs!=16000:
        from math import gcd; g=gcd(fs,16000); x=resample_poly(x,16000//g,fs//g)
    return x/ (np.abs(x).max()+1e-9)
def run(d, stressed=None):
    P=np.zeros(257); n=0
    for r in json.load(open(os.path.join(d,'ann.json'))):
        x=load(os.path.join(d,r['wav']))
        for p in r['phones']:
            if p['p'] not in VOW: continue
            if stressed is not None and (p['stress']==1)!=stressed: continue
            a,b=p['t0'],p['t1']; m=(b-a)*0.2
            i0,i1=int((a+m)*16000),int((b-m)*16000)
            for k in range(i0,i1-512,160):
                f=x[k:k+512]*np.hanning(512); S=np.abs(np.fft.rfft(f))**2
                P+=S/ S.sum(); n+=1
    P/=n; fq=np.arange(257)*16000/512
    return np.array([10*np.log10(P[(fq>=lo)&(fq<hi)].sum()+1e-12) for lo,hi in zip(edges[:-1],edges[1:])]), n
if __name__=="__main__":
  for d in sys.argv[1:]:
    b,n=run(d)
    print('%-28s'%d[-28:], ' '.join('%6.1f'%v for v in b), n)
  print(' '*28, ' '.join('%6s'%e for e in edges[:-1]))
