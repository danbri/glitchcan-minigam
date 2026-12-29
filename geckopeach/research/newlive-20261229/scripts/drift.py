import sys,glob,os; sys.path.insert(0,'/home/user/wt-newlive/geckopeach/research/natural-20261222/plansound')
import numpy as np, soundfile as sf
from scipy.signal import butter,sosfiltfilt
W='/tmp/claude-0/s/771556418488/scratchpad/nl/range/wav/'
# third-octave-like envelope: 20 bands 200-7000 Hz, 30 ms; compare with pitch 1 of the same voice (same times)
def E(x):
    n=480; w=np.hanning(n); F=np.abs(np.stack([np.fft.rfft(x[a:a+n]*w) for a in range(0,len(x)-n,160)]))**2; f=np.fft.rfftfreq(n,1/16000); ed=np.geomspace(250,7000,15); return 10*np.log10(np.stack([F[:,(f>=a)&(f<b)].mean(1) for a,b in zip(ed,ed[1:])],1)+1e-9)
ids=sorted({f.split('-')[-1][:-4] for f in os.listdir(W)}); 
for v,base in (('newp','newr1'),('newBp','newr1'),('todayp','todayr1')):
    for x in ('0.6','0.7','0.8','0.9','1.1','1.2','1.3','1.45','1.6'):
        d=[]; off=[]
        for i in ids:
            if not os.path.exists(W+f'{v}{x}-{i}.wav'): break
            a=E(sf.read(W+f'{base}-{i}.wav')[0]); b=E(sf.read(W+f'{v}{x}-{i}.wav')[0]); n=min(len(a),len(b)); a,b=a[:n],b[:n]; m=a>a.max()-40; d.append(np.abs((b-a)[m]).mean()); off.append((b-a)[m].mean())
        if d: print(v,x,'mean |dB| %.2f  mean dB %.2f'%(np.mean(d),np.mean(off)))
