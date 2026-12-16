# fine vowel LTAS (stressed vowels, middle 60%), 16k, 1024-pt; print 1.5-6 kHz in 125 Hz steps, dB re 0-8k. usage: fine.py dir...
import json, sys, os, numpy as np
sys.path.insert(0, os.path.dirname(__file__))
from spec import load, VOW
def run(d):
    P=np.zeros(513); n=0
    for r in json.load(open(os.path.join(d,'ann.json'))):
        x=load(os.path.join(d,r['wav']))
        for p in r['phones']:
            if p['p'] not in VOW: continue
            a,b=p['t0'],p['t1']; m=(b-a)*0.2
            for k in range(int((a+m)*16000),int((b-m)*16000)-1024,160):
                S=np.abs(np.fft.rfft(x[k:k+1024]*np.hanning(1024)))**2; P+=S/S.sum(); n+=1
    return 10*np.log10(P/n+1e-15)
if __name__=='__main__':
  fq=np.arange(513)*16000/1024
  R=[run(d) for d in sys.argv[1:]]
  for lo in range(1500,7000,125):
    m=(fq>=lo)&(fq<lo+125)
    print(lo, ' '.join('%6.1f'%(10*np.log10((10**(r[m]/10)).mean())) for r in R))
