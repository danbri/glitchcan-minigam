import json,glob,numpy as np,soundfile as sf
from scipy.signal import resample_poly
B=[(1000,2000),(2000,3000),(3000,4000),(4000,5500),(5500,7500),(7500,9500),(9500,11800)]
V=set('AA AE AH AO AW AY EH ER EY IH IY OW OY UH UW'.split())
for p in('S','SH'):
    print(p,B)
    for n in 'heart body repaired mouth away'.split():
        A=[]
        for d in('w','w60'):
            for f in glob.glob(f'{d}/{n}/*.wav'):
                x,fs=sf.read(f);x=resample_poly(x,1,2);fs=24000;late=0 if n=='heart' else .011;S=json.load(open(f[:-3]+'json'));c=lambda q:x[int((q['t0']+late)*fs):int((q['t1']+late)*fs)]
                v=np.concatenate([c(q) for q in S if q['p'] in V]);r=(v**2).mean()
                for q in S:
                    y=c(q)
                    if q['p']==p and len(y)>500:P=abs(np.fft.rfft(y*np.hanning(len(y)),4096))**2/(np.hanning(len(y))**2).sum()/4096*2;h=np.fft.rfftfreq(4096,1/fs);A.append([10*np.log10(P[(h>=a)&(h<b)].sum()/r+1e-9) for a,b in B])
        print('%-9s'%n,np.median(A,0).round(1),len(A))
